import { enqueueWhatsAppBillDelivery } from "../queues/whatsappBillDeliveryQueue.js";
import {
  buildBillDeliveryJobId,
  buildEnqueueFailedWhatsAppMetadata,
  buildProcessingWhatsAppMetadata,
  createInitialWhatsAppMetadata,
} from "./whatsappBillMetadata.js";
import { persistPickupWhatsAppMetadata } from "./whatsappPickupDeliveryPersistence.js";

/** Test-only stand-in for BullMQ `queue.add` on pickup jobs. */
let deliverPickupJobAddForTests = null;

export function __setWhatsAppPickupDeliveryJobAddForTests(override) {
  deliverPickupJobAddForTests = override;
}

export class EnqueueWhatsAppPickupDeliveryError extends Error {
  constructor(originalError, bill) {
    super(originalError?.message || "Failed to enqueue WhatsApp pickup delivery");
    this.name = "EnqueueWhatsAppPickupDeliveryError";
    this.cause = originalError;
    this.bill = bill;
  }
}

export async function enqueuePickupWhatsAppDelivery({
  billId,
  collectionId,
  pickupWhatsappMetadata,
}) {
  const queueJobId = buildBillDeliveryJobId(billId);
  const baseMetadata =
    pickupWhatsappMetadata || createInitialWhatsAppMetadata({ deliveryRequested: true });
  const processingMetadata = buildProcessingWhatsAppMetadata(baseMetadata, {
    queueJobId,
    resetRequestedAt: true,
  });

  let billWithProcessingState;
  try {
    billWithProcessingState = await persistPickupWhatsAppMetadata({
      billId,
      collectionId,
      metadata: processingMetadata,
    });
  } catch (persistError) {
    const failedMetadata = buildEnqueueFailedWhatsAppMetadata(baseMetadata, persistError);
    const failedBill = await persistPickupWhatsAppMetadata({
      billId,
      collectionId,
      metadata: failedMetadata,
    }).catch(() => null);
    throw new EnqueueWhatsAppPickupDeliveryError(persistError, failedBill);
  }

  try {
    const job = deliverPickupJobAddForTests
      ? await deliverPickupJobAddForTests({ billId, collectionId, jobId: queueJobId })
      : await enqueueWhatsAppBillDelivery({
          billId,
          collectionId,
          jobId: queueJobId,
          kind: "pickup",
        });
    return { job, bill: billWithProcessingState };
  } catch (enqueueError) {
    const failedMetadata = buildEnqueueFailedWhatsAppMetadata(
      billWithProcessingState.pickup_whatsapp_metadata,
      enqueueError
    );
    const failedBill = await persistPickupWhatsAppMetadata({
      billId,
      collectionId,
      metadata: failedMetadata,
    }).catch(() => billWithProcessingState);
    throw new EnqueueWhatsAppPickupDeliveryError(enqueueError, failedBill);
  }
}