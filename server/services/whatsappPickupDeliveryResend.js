import { query } from "../utils/query.js";
import { assertWhatsAppServiceEnabled } from "./whatsappServiceSetting.js";
import {
  BillNotFoundError,
  parseWhatsAppMetadata,
} from "./whatsappBillDeliveryErrors.js";
import {
  createInitialWhatsAppMetadata,
  evaluateWhatsAppResendEligibility,
  orderHasPickupWhatsAppAttempt,
} from "./whatsappBillMetadata.js";
import { enqueuePickupWhatsAppDelivery } from "./whatsappPickupDeliveryEnqueue.js";

export { BillNotFoundError };

/**
 * Pickup send-again is only for orders still marked ready. Cleared shelf step
 * keeps the last pickup status visible but sends go through mark-ready again.
 */
export function evaluatePickupResendReadyState(readyForPickupAt) {
  if (!readyForPickupAt) {
    return {
      allowed: false,
      reason: "not_ready_for_pickup",
      message:
        "This order is not ready for pickup. Mark it ready for pickup to send the Pickup message.",
    };
  }

  return { allowed: true };
}

export class WhatsAppPickupResendNotAllowedError extends Error {
  constructor({ message, reason, status }) {
    super(message);
    this.name = "WhatsAppPickupResendNotAllowedError";
    this.code = "WHATSAPP_PICKUP_RESEND_NOT_ALLOWED";
    this.statusCode = 409;
    this.reason = reason;
    this.deliveryStatus = status;
  }
}

/**
 * Resend only the Pickup message (template jakkash_order_ready_for_pickup + order PDF).
 * Create-time WhatsApp Metadata is not read or written.
 */
export async function resendPickupWhatsAppDelivery({ billId, collectionId }) {
  await assertWhatsAppServiceEnabled();

  const [bill] = await query(
    "SELECT * FROM orders WHERE order_id = $1 AND collection_id = $2",
    [billId, collectionId]
  );

  if (!bill) {
    throw new BillNotFoundError();
  }

  const readyState = evaluatePickupResendReadyState(bill.ready_for_pickup_at);
  if (!readyState.allowed) {
    throw new WhatsAppPickupResendNotAllowedError(readyState);
  }

  const metadata =
    parseWhatsAppMetadata(bill.pickup_whatsapp_metadata) ||
    createInitialWhatsAppMetadata();

  if (!orderHasPickupWhatsAppAttempt(bill.pickup_whatsapp_metadata)) {
    throw new WhatsAppPickupResendNotAllowedError({
      status: metadata.status,
      reason: "no_pickup_attempt",
      message:
        "This order has no Pickup WhatsApp attempt yet. Mark it ready for pickup first.",
    });
  }

  const eligibility = evaluateWhatsAppResendEligibility(metadata);
  if (!eligibility.allowed) {
    throw new WhatsAppPickupResendNotAllowedError(eligibility);
  }

  const { bill: billWithProcessingState } = await enqueuePickupWhatsAppDelivery({
    billId,
    collectionId,
    pickupWhatsappMetadata: metadata,
  });

  return billWithProcessingState;
}