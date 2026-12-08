import { query } from "../utils/query.js";
import {
  buildFailedWhatsAppMetadata,
  buildPickupMarkedWithoutSendMetadata,
  createInitialWhatsAppMetadata,
} from "./whatsappBillMetadata.js";
import {
  decideMarkOrdersReadyForPickup,
  MARK_READY_SKIP_REASON,
  PICKUP_MESSAGE_ACTION,
} from "./markOrderReadyForPickup.js";
import { getWhatsAppServiceEnabled } from "./whatsappServiceSetting.js";
import { isWhatsAppPickupTemplateConfigured } from "./whatsappProvider.js";
import { enqueuePickupWhatsAppDelivery } from "./whatsappPickupDeliveryEnqueue.js";
import { persistPickupWhatsAppMetadata } from "./whatsappPickupDeliveryPersistence.js";

export class MarkOrderReadyForPickupError extends Error {
  constructor({ message, statusCode = 400, code, reason }) {
    super(message);
    this.name = "MarkOrderReadyForPickupError";
    this.statusCode = statusCode;
    this.code = code;
    this.reason = reason;
  }
}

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

async function applyPickupPlan({ markedOrder, plan, billId, collectionId }) {
  let orderForResponse = markedOrder;
  let pickupDelivery = { queued: false, action: plan.action, order_id: billId };

  if (plan.action === PICKUP_MESSAGE_ACTION.FAIL_MISSING_TEMPLATE) {
    orderForResponse = await failPickupForMissingTemplate({ billId, collectionId });
    pickupDelivery = {
      ...pickupDelivery,
      status: orderForResponse.pickup_whatsapp_metadata?.status || "failed",
    };
  } else if (plan.action === PICKUP_MESSAGE_ACTION.QUEUE) {
    try {
      const { bill: updatedOrder } = await enqueuePickupWhatsAppDelivery({
        billId,
        collectionId,
        pickupWhatsappMetadata: markedOrder.pickup_whatsapp_metadata,
      });
      orderForResponse = { ...markedOrder, ...updatedOrder };
      pickupDelivery = {
        ...pickupDelivery,
        queued: true,
        status: updatedOrder?.pickup_whatsapp_metadata?.status || "processing",
      };
    } catch (enqueueError) {
      if (enqueueError.bill) {
        orderForResponse = { ...markedOrder, ...enqueueError.bill };
      }
      pickupDelivery = {
        ...pickupDelivery,
        status: orderForResponse.pickup_whatsapp_metadata?.status || "failed",
        warning: enqueueError.message,
      };
    }
  } else if (plan.action === PICKUP_MESSAGE_ACTION.NONE) {
    const notSentAttempt = buildPickupMarkedWithoutSendMetadata();
    orderForResponse = await persistPickupWhatsAppMetadata({
      billId,
      collectionId,
      metadata: notSentAttempt,
    });
    pickupDelivery = {
      ...pickupDelivery,
      status: orderForResponse.pickup_whatsapp_metadata?.status || "no",
    };
  }

  return { order: orderForResponse, pickup_delivery: pickupDelivery };
}

/**
 * Marks one or more Orders ready for pickup in the open collection and optionally
 * queues Pickup messages. Create-time WhatsApp Metadata is not written.
 */
export async function markOrdersReadyForPickup({ collectionId, orderIds }) {
  const uniqueOrderIds = [...new Set(orderIds || [])];
  if (uniqueOrderIds.length === 0) {
    return {
      orders: [],
      mark_ready: { marked_count: 0, marked_order_ids: [] },
      skipped: [],
      pickup_deliveries: [],
    };
  }

  const rows = await query(
    `SELECT order_id, collection_id, delivered_at, ready_for_pickup_at, pickup_whatsapp_metadata, whatsapp_metadata
     FROM orders WHERE collection_id = $1 AND order_id = ANY($2::uuid[])`,
    [collectionId, uniqueOrderIds]
  );

  const ordersById = new Map(rows.map((order) => [order.order_id, order]));
  const whatsappServiceEnabled = await getWhatsAppServiceEnabled();
  const pickupTemplateConfigured = isWhatsAppPickupTemplateConfigured();

  const decision = decideMarkOrdersReadyForPickup({
    collectionId,
    ordersById,
    orderIds: uniqueOrderIds,
    whatsappServiceEnabled,
    pickupTemplateConfigured,
  });

  const plansByOrderId = new Map(
    decision.pickupMessages.map((plan) => [plan.orderId, plan])
  );

  const markedOrders = [];
  const skipped = [...decision.skipped];
  const pickupDeliveries = [];

  for (const { orderId } of decision.marked) {
    const [markedOrder] = await query(
      `UPDATE orders
       SET ready_for_pickup_at = NOW()
       WHERE order_id = $1 AND collection_id = $2
         AND delivered_at IS NULL
         AND ready_for_pickup_at IS NULL
       RETURNING *`,
      [orderId, collectionId]
    );

    if (!markedOrder) {
      skipped.push({ orderId, reason: MARK_READY_SKIP_REASON.ALREADY_READY });
      continue;
    }

    const plan = plansByOrderId.get(orderId);
    const result = await applyPickupPlan({
      markedOrder,
      plan,
      billId: orderId,
      collectionId,
    });
    markedOrders.push(result.order);
    pickupDeliveries.push(result.pickup_delivery);
  }

  return {
    orders: markedOrders,
    mark_ready: {
      marked_count: markedOrders.length,
      marked_order_ids: markedOrders.map((order) => order.order_id),
    },
    skipped,
    pickup_deliveries: pickupDeliveries,
  };
}

/**
 * Marks one Order ready for pickup in the open collection and optionally queues
 * a Pickup message. Create-time WhatsApp Metadata is not written.
 */
export async function markOrderReadyForPickup({ billId, collectionId }) {
  const batch = await markOrdersReadyForPickup({
    collectionId,
    orderIds: [billId],
  });

  if (batch.mark_ready.marked_count === 0) {
    const skip =
      batch.skipped.find((entry) => entry.orderId === billId) || batch.skipped[0];
    const messages = {
      [MARK_READY_SKIP_REASON.ALREADY_DELIVERED]:
        "A delivered order cannot be marked ready for pickup",
      [MARK_READY_SKIP_REASON.ALREADY_READY]:
        "This order is already marked ready for pickup",
    };
    throw new MarkOrderReadyForPickupError({
      message: messages[skip?.reason] || "This order cannot be marked ready for pickup",
      code: "MARK_READY_NOT_ALLOWED",
      reason: skip?.reason,
    });
  }

  const order = batch.orders[0];
  const pickupDelivery = batch.pickup_deliveries[0] || {
    queued: false,
    action: PICKUP_MESSAGE_ACTION.NONE,
  };

  return {
    order,
    mark_ready: { marked: true },
    pickup_delivery: pickupDelivery,
  };
}