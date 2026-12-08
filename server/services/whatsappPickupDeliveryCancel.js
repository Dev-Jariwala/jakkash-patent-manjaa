import { query } from "../utils/query.js";
import { removeWhatsAppBillDeliveryJob } from "../queues/whatsappBillDeliveryQueue.js";
import {
  BillNotFoundError,
  parseWhatsAppMetadata,
} from "./whatsappBillDeliveryErrors.js";
import {
  buildCanceledWhatsAppMetadata,
  createInitialWhatsAppMetadata,
  evaluateWhatsAppCancelEligibility,
  orderHasPickupWhatsAppAttempt,
  WHATSAPP_DELIVERY_STATUS,
} from "./whatsappBillMetadata.js";
import { OPERATOR_CANCEL_OVERWRITABLE_STATUSES } from "./whatsappBillDeliveryPersistence.js";
import { persistPickupWhatsAppDeliveryCancellation } from "./whatsappPickupDeliveryPersistence.js";

export class WhatsAppPickupCancelNotAllowedError extends Error {
  constructor({ message, reason, status }) {
    super(message);
    this.name = "WhatsAppPickupCancelNotAllowedError";
    this.code = "WHATSAPP_PICKUP_CANCEL_NOT_ALLOWED";
    this.statusCode = 409;
    this.reason = reason;
    this.deliveryStatus = status;
  }
}

async function buildLostPickupCancelRaceError({ billId, collectionId }) {
  const [bill] = await query(
    "SELECT pickup_whatsapp_metadata FROM orders WHERE order_id = $1 AND collection_id = $2",
    [billId, collectionId]
  );

  if (!bill) {
    return new BillNotFoundError();
  }

  const settledMetadata =
    parseWhatsAppMetadata(bill.pickup_whatsapp_metadata) || createInitialWhatsAppMetadata();
  const settledEligibility = evaluateWhatsAppCancelEligibility(settledMetadata);

  if (!settledEligibility.allowed) {
    return new WhatsAppPickupCancelNotAllowedError(settledEligibility);
  }

  return new WhatsAppPickupCancelNotAllowedError({
    status: settledEligibility.status,
    reason: "delivery_changed",
    message:
      "This order's Pickup WhatsApp delivery changed while the cancel was being applied. Refresh and try again.",
  });
}

/**
 * Force cancel an in-flight Pickup message only. Not gated on the service toggle.
 */
export async function forceCancelPickupWhatsAppDelivery({ billId, collectionId }) {
  const [bill] = await query(
    "SELECT * FROM orders WHERE order_id = $1 AND collection_id = $2",
    [billId, collectionId]
  );

  if (!bill) {
    throw new BillNotFoundError();
  }

  if (!orderHasPickupWhatsAppAttempt(bill.pickup_whatsapp_metadata)) {
    throw new WhatsAppPickupCancelNotAllowedError({
      status: WHATSAPP_DELIVERY_STATUS.NO,
      reason: "no_pickup_attempt",
      message: "This order has no Pickup WhatsApp delivery in progress.",
    });
  }

  const metadata =
    parseWhatsAppMetadata(bill.pickup_whatsapp_metadata) || createInitialWhatsAppMetadata();

  const eligibility = evaluateWhatsAppCancelEligibility(metadata);
  if (!eligibility.allowed) {
    throw new WhatsAppPickupCancelNotAllowedError(eligibility);
  }

  const cancelWrite = await persistPickupWhatsAppDeliveryCancellation({
    billId,
    collectionId,
    metadata: buildCanceledWhatsAppMetadata(metadata),
    jobId: metadata.queue_job_id,
    allowedStatuses: OPERATOR_CANCEL_OVERWRITABLE_STATUSES,
  });

  if (!cancelWrite.persisted) {
    throw await buildLostPickupCancelRaceError({ billId, collectionId });
  }

  const canceledBill = cancelWrite.bill;

  const jobRemoval = await removeWhatsAppBillDeliveryJob(metadata.queue_job_id);

  if (jobRemoval.error) {
    console.error(
      `[whatsapp-pickup-cancel] Order ${billId} canceled but queue job ${metadata.queue_job_id} could not be inspected:`,
      jobRemoval.error
    );
  }

  const workerAbortPending = jobRemoval.found && !jobRemoval.removed;

  console.warn(
    `[whatsapp-pickup-cancel] Order ${billId} Pickup force-canceled (job ${metadata.queue_job_id || "none"}, state "${jobRemoval.state || "unknown"}", removed: ${jobRemoval.removed})`
  );

  return {
    bill: canceledBill,
    jobRemoved: jobRemoval.removed,
    jobState: jobRemoval.state,
    workerAbortPending,
  };
}