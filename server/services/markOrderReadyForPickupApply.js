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

/**
 * Marks one Order ready for pickup in the open collection and optionally queues
 * a Pickup message. Create-time WhatsApp Metadata is not written.
 */
export async function markOrderReadyForPickup({ billId, collectionId }) {
  const [order] = await query(
    `SELECT order_id, collection_id, delivered_at, ready_for_pickup_at, pickup_whatsapp_metadata, whatsapp_metadata
     FROM orders WHERE order_id = $1 AND collection_id = $2`,
    [billId, collectionId]
  );

  if (!order) {
    throw new MarkOrderReadyForPickupError({
      message: "Order not found",
      statusCode: 404,
      code: "ORDER_NOT_FOUND",
      reason: MARK_READY_SKIP_REASON.NOT_FOUND,
    });
  }

  const whatsappServiceEnabled = await getWhatsAppServiceEnabled();
  const pickupTemplateConfigured = isWhatsAppPickupTemplateConfigured();

  const decision = decideMarkOrdersReadyForPickup({
    collectionId,
    ordersById: new Map([[billId, order]]),
    orderIds: [billId],
    whatsappServiceEnabled,
    pickupTemplateConfigured,
  });

  if (decision.marked.length === 0) {
    const skip = decision.skipped[0];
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

  const [markedOrder] = await query(
    `UPDATE orders
     SET ready_for_pickup_at = NOW()
     WHERE order_id = $1 AND collection_id = $2
       AND delivered_at IS NULL
       AND ready_for_pickup_at IS NULL
     RETURNING *`,
    [billId, collectionId]
  );

  if (!markedOrder) {
    throw new MarkOrderReadyForPickupError({
      message: "This order cannot be marked ready for pickup",
      code: "MARK_READY_RACE",
      reason: MARK_READY_SKIP_REASON.ALREADY_READY,
    });
  }

  const pickupPlan = decision.pickupMessages[0];
  let orderForResponse = markedOrder;
  let pickupDelivery = { queued: false, action: pickupPlan.action };

  if (pickupPlan.action === PICKUP_MESSAGE_ACTION.FAIL_MISSING_TEMPLATE) {
    orderForResponse = await failPickupForMissingTemplate({ billId, collectionId });
    pickupDelivery = {
      queued: false,
      action: pickupPlan.action,
      status: orderForResponse.pickup_whatsapp_metadata?.status || "failed",
    };
  } else if (pickupPlan.action === PICKUP_MESSAGE_ACTION.QUEUE) {
    try {
      const { bill: updatedOrder } = await enqueuePickupWhatsAppDelivery({
        billId,
        collectionId,
        pickupWhatsappMetadata: markedOrder.pickup_whatsapp_metadata,
      });
      orderForResponse = { ...markedOrder, ...updatedOrder };
      pickupDelivery = {
        queued: true,
        action: pickupPlan.action,
        status: updatedOrder?.pickup_whatsapp_metadata?.status || "processing",
      };
    } catch (enqueueError) {
      if (enqueueError.bill) {
        orderForResponse = { ...markedOrder, ...enqueueError.bill };
      }
      pickupDelivery = {
        queued: false,
        action: pickupPlan.action,
        status: orderForResponse.pickup_whatsapp_metadata?.status || "failed",
        warning: enqueueError.message,
      };
    }
  } else if (pickupPlan.action === PICKUP_MESSAGE_ACTION.NONE) {
    const notSentAttempt = buildPickupMarkedWithoutSendMetadata();
    orderForResponse = await persistPickupWhatsAppMetadata({
      billId,
      collectionId,
      metadata: notSentAttempt,
    });
    pickupDelivery = {
      queued: false,
      action: pickupPlan.action,
      status: orderForResponse.pickup_whatsapp_metadata?.status || "no",
    };
  }

  return {
    order: orderForResponse,
    mark_ready: { marked: true },
    pickup_delivery: pickupDelivery,
  };
}