import { query } from "../utils/query.js";
import {
  decideOrderReportMarkReadyForPickup,
  ORDER_REPORT_MARK_NOT_SENT_REASON,
  ORDER_REPORT_MARK_OUTCOME_KIND,
  ORDER_REPORT_PICKUP_PLAN,
} from "../../shared/order-report/decideOrderReportMarkReadyForPickup.js";
import { shapeOrderReportRows } from "./orderReport.js";
import { parseWhatsAppMetadata } from "./whatsappBillDeliveryErrors.js";
import {
  buildFailedWhatsAppMetadata,
  buildPickupMarkedWithoutSendMetadata,
  createInitialWhatsAppMetadata,
  WHATSAPP_DELIVERY_STATUS,
} from "./whatsappBillMetadata.js";
import { getWhatsAppServiceEnabled } from "./whatsappServiceSetting.js";
import { isWhatsAppPickupTemplateConfigured } from "./whatsappProvider.js";
import { enqueuePickupWhatsAppDelivery } from "./whatsappPickupDeliveryEnqueue.js";
import { persistPickupWhatsAppMetadata } from "./whatsappPickupDeliveryPersistence.js";
import { PICKUP_MESSAGE_ACTION } from "./markOrderReadyForPickup.js";

async function failPickupForMissingTemplate({ billId, collectionId }) {
  const failedMetadata = buildFailedWhatsAppMetadata(
    createInitialWhatsAppMetadata(),
    new Error("Pickup WhatsApp template is not configured")
  );
  return persistPickupWhatsAppMetadata({
    billId,
    collectionId,
    metadata: failedMetadata,
  });
}

async function recordPickupNotSent({ billId, collectionId }) {
  const metadata = buildPickupMarkedWithoutSendMetadata();
  return persistPickupWhatsAppMetadata({
    billId,
    collectionId,
    metadata,
  });
}

function mapPlanToPickupAction(planType) {
  switch (planType) {
    case ORDER_REPORT_PICKUP_PLAN.MARK_READY_QUEUE:
    case ORDER_REPORT_PICKUP_PLAN.QUEUE_PICKUP_AGAIN:
      return PICKUP_MESSAGE_ACTION.QUEUE;
    case ORDER_REPORT_PICKUP_PLAN.MARK_READY_FAIL_TEMPLATE:
    case ORDER_REPORT_PICKUP_PLAN.FAIL_PICKUP_KEEP_READY:
      return PICKUP_MESSAGE_ACTION.FAIL_MISSING_TEMPLATE;
    case ORDER_REPORT_PICKUP_PLAN.MARK_READY_RECORD_NOT_SENT:
    case ORDER_REPORT_PICKUP_PLAN.RECORD_NOT_SENT_KEEP_READY:
      return PICKUP_MESSAGE_ACTION.NONE;
    default:
      return null;
  }
}

function outcomeAfterPickupAttempt(decisionOutcome, enqueueSucceeded) {
  if (decisionOutcome.kind !== ORDER_REPORT_MARK_OUTCOME_KIND.SENDING) {
    return decisionOutcome;
  }
  if (enqueueSucceeded) {
    return decisionOutcome;
  }
  return {
    kind: ORDER_REPORT_MARK_OUTCOME_KIND.NOT_SENT,
    reason: ORDER_REPORT_MARK_NOT_SENT_REASON.SEND_FAILED,
  };
}

function pickupStatusFromOrder(order) {
  const metadata =
    parseWhatsAppMetadata(order?.pickup_whatsapp_metadata) ||
    createInitialWhatsAppMetadata();
  return metadata.status || WHATSAPP_DELIVERY_STATUS.NO;
}

async function applyPickupForPlan({ order, planType, billId, collectionId }) {
  const action = mapPlanToPickupAction(planType);
  if (!action) {
    return { order, enqueueSucceeded: true };
  }

  if (action === PICKUP_MESSAGE_ACTION.FAIL_MISSING_TEMPLATE) {
    const updated = await failPickupForMissingTemplate({ billId, collectionId });
    return { order: updated || order, enqueueSucceeded: false };
  }

  if (action === PICKUP_MESSAGE_ACTION.NONE) {
    const updated = await recordPickupNotSent({ billId, collectionId });
    return { order: updated || order, enqueueSucceeded: true };
  }

  try {
    const { bill: updatedOrder } = await enqueuePickupWhatsAppDelivery({
      billId,
      collectionId,
      pickupWhatsappMetadata: order.pickup_whatsapp_metadata,
    });
    const merged = { ...order, ...updatedOrder };
    const status = pickupStatusFromOrder(merged);
    return {
      order: merged,
      enqueueSucceeded: status !== WHATSAPP_DELIVERY_STATUS.FAILED,
    };
  } catch (enqueueError) {
    const failedOrder = enqueueError.bill
      ? { ...order, ...enqueueError.bill }
      : order;
    return { order: failedOrder, enqueueSucceeded: false };
  }
}

function decisionOrdersById(rows) {
  const shaped = shapeOrderReportRows(rows);
  return new Map(
    shaped.map((order, index) => [
      order.order_id,
      {
        ...order,
        collection_id: rows[index].collection_id,
        order_type: rows[index].order_type,
      },
    ])
  );
}

function resolveRaceOutcome(current) {
  if (current?.delivered_at) {
    return {
      kind: ORDER_REPORT_MARK_OUTCOME_KIND.NOT_SENT,
      reason: ORDER_REPORT_MARK_NOT_SENT_REASON.DELIVERED,
    };
  }
  const status = pickupStatusFromOrder(current);
  if (status === WHATSAPP_DELIVERY_STATUS.SUCCESS) {
    return { kind: ORDER_REPORT_MARK_OUTCOME_KIND.SENT };
  }
  if (status === WHATSAPP_DELIVERY_STATUS.PROCESSING) {
    return { kind: ORDER_REPORT_MARK_OUTCOME_KIND.ALREADY_SENDING };
  }
  return {
    kind: ORDER_REPORT_MARK_OUTCOME_KIND.NOT_SENT,
    reason: ORDER_REPORT_MARK_NOT_SENT_REASON.SEND_FAILED,
  };
}

/**
 * Marks ready / retries pickup for Orders on the Order report PDF. Reloads each
 * id for the open collection and order type; does not trust PDF pickup status.
 */
export async function markOrderReportReadyForPickup({
  collectionId,
  orderType,
  orderIds,
}) {
  const uniqueOrderIds = [...new Set(orderIds || [])];
  if (uniqueOrderIds.length === 0) {
    return { results: [], orders: [] };
  }

  const rows = await query(
    `SELECT *
     FROM orders
     WHERE collection_id = $1
       AND order_type = $2
       AND order_id = ANY($3::uuid[])`,
    [collectionId, orderType, uniqueOrderIds]
  );

  const whatsappServiceEnabled = await getWhatsAppServiceEnabled();
  const pickupTemplateConfigured = isWhatsAppPickupTemplateConfigured();

  const decision = decideOrderReportMarkReadyForPickup({
    collectionId,
    orderType,
    orderIds: uniqueOrderIds,
    ordersById: decisionOrdersById(rows),
    whatsappServiceEnabled,
    pickupTemplateConfigured,
  });

  const updatedById = new Map();
  const results = [];

  for (const entry of decision.results) {
    let outcome = entry.outcome;
    const planType = entry.plan?.type;

    if (planType === ORDER_REPORT_PICKUP_PLAN.NOOP) {
      results.push({
        order_id: entry.orderId,
        order_no: entry.orderNo,
        name: entry.name,
        outcome,
      });
      continue;
    }

    const sourceOrder = rows.find((row) => row.order_id === entry.orderId);
    if (!sourceOrder) {
      results.push({
        order_id: entry.orderId,
        order_no: entry.orderNo,
        name: entry.name,
        outcome,
      });
      continue;
    }

    let workingOrder = sourceOrder;

    if (
      planType === ORDER_REPORT_PICKUP_PLAN.MARK_READY_QUEUE ||
      planType === ORDER_REPORT_PICKUP_PLAN.MARK_READY_RECORD_NOT_SENT ||
      planType === ORDER_REPORT_PICKUP_PLAN.MARK_READY_FAIL_TEMPLATE
    ) {
      const [marked] = await query(
        `UPDATE orders
         SET ready_for_pickup_at = NOW()
         WHERE order_id = $1
           AND collection_id = $2
           AND delivered_at IS NULL
           AND ready_for_pickup_at IS NULL
         RETURNING *`,
        [entry.orderId, collectionId]
      );

      if (!marked) {
        const [current] = await query(
          `SELECT * FROM orders WHERE order_id = $1 AND collection_id = $2`,
          [entry.orderId, collectionId]
        );
        outcome = resolveRaceOutcome(current);
        if (current) {
          updatedById.set(entry.orderId, current);
        }
        results.push({
          order_id: entry.orderId,
          order_no: current?.order_no ?? entry.orderNo,
          name: current?.name ?? entry.name,
          outcome,
        });
        continue;
      }
      workingOrder = marked;
    }

    const pickupResult = await applyPickupForPlan({
      order: workingOrder,
      planType,
      billId: entry.orderId,
      collectionId,
    });
    workingOrder = pickupResult.order;
    outcome = outcomeAfterPickupAttempt(outcome, pickupResult.enqueueSucceeded);

    updatedById.set(entry.orderId, workingOrder);
    results.push({
      order_id: entry.orderId,
      order_no: workingOrder.order_no ?? entry.orderNo,
      name: workingOrder.name ?? entry.name,
      outcome,
    });
  }

  const orders = shapeOrderReportRows([...updatedById.values()]);

  return { results, orders };
}