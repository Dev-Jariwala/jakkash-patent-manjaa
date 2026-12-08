import { parseWhatsAppMetadata } from "./whatsappBillDeliveryErrors.js";
import { WHATSAPP_DELIVERY_STATUS } from "./whatsappBillMetadata.js";

export const MARK_READY_SKIP_REASON = {
  NOT_FOUND: "not_found",
  WRONG_COLLECTION: "wrong_collection",
  ALREADY_DELIVERED: "already_delivered",
  ALREADY_READY: "already_ready",
};

export const PICKUP_MESSAGE_ACTION = {
  NONE: "none",
  QUEUE: "queue",
  FAIL_MISSING_TEMPLATE: "fail_missing_template",
};

export const CLEAR_READY_SKIP_REASON = {
  NOT_FOUND: "not_found",
  WRONG_COLLECTION: "wrong_collection",
  NOT_READY: "not_ready",
  DELIVERED: "delivered",
  PICKUP_PROCESSING: "pickup_processing",
};

function pickupStatusIsProcessing(order) {
  const metadata = parseWhatsAppMetadata(order?.pickup_whatsapp_metadata) || null;
  return (metadata?.status || WHATSAPP_DELIVERY_STATUS.NO) === WHATSAPP_DELIVERY_STATUS.PROCESSING;
}

/**
 * Pure mark-ready decision for one or more Orders on a page (PRD testing seam).
 * Does not touch WhatsApp Metadata, the edit lock, or persistence.
 */
export function decideMarkOrdersReadyForPickup({
  collectionId,
  ordersById,
  orderIds,
  whatsappServiceEnabled,
  pickupTemplateConfigured,
}) {
  const marked = [];
  const skipped = [];
  const pickupMessages = [];

  for (const orderId of orderIds) {
    const order = ordersById.get(orderId);
    if (!order) {
      skipped.push({ orderId, reason: MARK_READY_SKIP_REASON.NOT_FOUND });
      continue;
    }
    if (order.collection_id !== collectionId) {
      skipped.push({ orderId, reason: MARK_READY_SKIP_REASON.WRONG_COLLECTION });
      continue;
    }
    if (order.delivered_at) {
      skipped.push({ orderId, reason: MARK_READY_SKIP_REASON.ALREADY_DELIVERED });
      continue;
    }
    if (order.ready_for_pickup_at) {
      skipped.push({ orderId, reason: MARK_READY_SKIP_REASON.ALREADY_READY });
      continue;
    }

    marked.push({ orderId });

    if (!whatsappServiceEnabled) {
      pickupMessages.push({ orderId, action: PICKUP_MESSAGE_ACTION.NONE, queued: false });
    } else if (!pickupTemplateConfigured) {
      pickupMessages.push({
        orderId,
        action: PICKUP_MESSAGE_ACTION.FAIL_MISSING_TEMPLATE,
        queued: false,
      });
    } else {
      pickupMessages.push({ orderId, action: PICKUP_MESSAGE_ACTION.QUEUE, queued: true });
    }
  }

  return { marked, skipped, pickupMessages };
}

/**
 * Runs pickup follow-up for each planned message independently. One failure does
 * not stop the rest (PRD page mark).
 */
export async function fulfillPickupDeliveryPlans({ pickupMessages, fulfill }) {
  const outcomes = [];
  for (const plan of pickupMessages) {
    try {
      outcomes.push({
        orderId: plan.orderId,
        result: await fulfill(plan),
      });
    } catch (error) {
      outcomes.push({
        orderId: plan.orderId,
        error,
      });
    }
  }
  return outcomes;
}

/**
 * Pure clear-ready decision. Clearing only nulls `ready_for_pickup_at`; pickup
 * and create-time WhatsApp Metadata are not written.
 */
export function decideClearOrdersReadyForPickup({ collectionId, ordersById, orderIds }) {
  const cleared = [];
  const skipped = [];

  for (const orderId of orderIds) {
    const order = ordersById.get(orderId);
    if (!order) {
      skipped.push({ orderId, reason: CLEAR_READY_SKIP_REASON.NOT_FOUND });
      continue;
    }
    if (order.collection_id !== collectionId) {
      skipped.push({ orderId, reason: CLEAR_READY_SKIP_REASON.WRONG_COLLECTION });
      continue;
    }
    if (!order.ready_for_pickup_at) {
      skipped.push({ orderId, reason: CLEAR_READY_SKIP_REASON.NOT_READY });
      continue;
    }
    if (order.delivered_at) {
      skipped.push({ orderId, reason: CLEAR_READY_SKIP_REASON.DELIVERED });
      continue;
    }
    if (pickupStatusIsProcessing(order)) {
      skipped.push({ orderId, reason: CLEAR_READY_SKIP_REASON.PICKUP_PROCESSING });
      continue;
    }

    cleared.push({ orderId });
  }

  return { cleared, skipped };
}