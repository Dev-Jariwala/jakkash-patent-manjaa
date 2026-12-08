import { fetchBillForDelivery } from "../services/billForDelivery.js";
import { buildBillPdfFilename, generateBillPdfBuffer } from "../services/billPdfGeneration.js";
import {
  buildCanceledWhatsAppMetadata,
  buildFailedWhatsAppMetadata,
  buildProviderAcceptedWhatsAppMetadata,
  buildSuccessWhatsAppMetadata,
  evaluateWhatsAppDeliveryJobState,
  WHATSAPP_DELIVERY_STATUS,
} from "../services/whatsappBillMetadata.js";
import {
  persistWhatsAppDeliveryCancellation,
  persistWhatsAppDeliveryOutcome,
  WORKER_CANCEL_OVERWRITABLE_STATUSES,
} from "../services/whatsappBillDeliveryPersistence.js";
import {
  persistPickupWhatsAppDeliveryCancellation,
  persistPickupWhatsAppDeliveryOutcome,
} from "../services/whatsappPickupDeliveryPersistence.js";
import { parseWhatsAppMetadata } from "../services/whatsappBillDeliveryErrors.js";
import {
  normalizeDeliveryError,
  sendBillDocumentOnWhatsApp,
  sendPickupBillDocumentOnWhatsApp,
} from "../services/whatsappProvider.js";

export const WHATSAPP_BILL_DELIVERY_JOB_KIND = {
  PICKUP: "pickup",
};

export class WhatsAppDeliveryPersistenceAfterSendError extends Error {
  constructor(providerMessageId, originalError) {
    super(
      `WhatsApp provider accepted send (${providerMessageId}) but local metadata persistence failed`
    );
    this.name = "WhatsAppDeliveryPersistenceAfterSendError";
    this.code = "WHATSAPP_DELIVERY_PERSISTENCE_FAILED_AFTER_SEND";
    this.providerMessageId = providerMessageId;
    this.cause = originalError;
  }
}

/**
 * Everything this job reaches outside itself, in one place.
 *
 * The delivery orchestration — when to re-check cancel state, which write wins,
 * what a lost race returns — is the behaviour the PRD calls the highest test
 * seam, and it is untestable while the DB and the provider are baked in.
 * Production always uses these defaults; tests substitute them.
 */
export const defaultDeliveryDependencies = {
  fetchBillForDelivery,
  generateBillPdfBuffer,
  buildBillPdfFilename,
  sendBillDocumentOnWhatsApp,
  sendPickupBillDocumentOnWhatsApp,
  persistWhatsAppDeliveryOutcome,
  persistWhatsAppDeliveryCancellation,
  persistPickupWhatsAppDeliveryOutcome,
  persistPickupWhatsAppDeliveryCancellation,
  logger: console,
};

function resolveDeliveryChannel(jobData) {
  return jobData?.kind === WHATSAPP_BILL_DELIVERY_JOB_KIND.PICKUP ? "pickup" : "order";
}

function createChannelBindings(deps, channel) {
  if (channel === "pickup") {
    return {
      channel,
      readMetadata(bill) {
        return parseWhatsAppMetadata(bill.pickup_whatsapp_metadata);
      },
      metadataOnBill(bill) {
        return bill?.pickup_whatsapp_metadata;
      },
      persistOutcome: deps.persistPickupWhatsAppDeliveryOutcome,
      persistCancellation: deps.persistPickupWhatsAppDeliveryCancellation,
      sendDocument: deps.sendPickupBillDocumentOnWhatsApp,
    };
  }

  return {
    channel,
    readMetadata(bill) {
      return parseWhatsAppMetadata(bill.whatsapp_metadata);
    },
    metadataOnBill(bill) {
      return bill?.whatsapp_metadata;
    },
    persistOutcome: deps.persistWhatsAppDeliveryOutcome,
    persistCancellation: deps.persistWhatsAppDeliveryCancellation,
    sendDocument: deps.sendBillDocumentOnWhatsApp,
  };
}

async function loadDeliveryContext({ billId, collectionId }, deps, channelBindings) {
  const bill = await deps.fetchBillForDelivery({ billId, collectionId });
  const metadata = channelBindings.readMetadata(bill);
  return { bill, metadata };
}

async function persistDeliveryFailure(
  { billId, collectionId, existingMetadata, error, jobId },
  channelBindings
) {
  const failedMetadata = buildFailedWhatsAppMetadata(existingMetadata, error);
  return channelBindings.persistOutcome({
    billId,
    collectionId,
    metadata: failedMetadata,
    jobId,
  });
}

/**
 * Confirms the cancel this job is stopping for. Guarded on the job id so a
 * resend issued right after the cancel is not overwritten by this job's
 * finalization, which would strand the new attempt as a stale job.
 */
async function persistDeliveryCanceled(
  { billId, collectionId, existingMetadata, jobId },
  channelBindings
) {
  const canceledMetadata = buildCanceledWhatsAppMetadata(existingMetadata);
  return channelBindings.persistCancellation({
    billId,
    collectionId,
    metadata: canceledMetadata,
    jobId,
    allowedStatuses: WORKER_CANCEL_OVERWRITABLE_STATUSES,
  });
}

/**
 * The cancellation checkpoint the worker runs between every major step
 * (PRD 41, ADR 0006). Re-reads the bill rather than trusting the copy this job
 * started with, because the operator's cancel lands in the database, not here.
 */
async function resolveDeliveryJobState({ billId, collectionId, jobId }, deps, channelBindings) {
  const { bill, metadata } = await loadDeliveryContext(
    { billId, collectionId },
    deps,
    channelBindings
  );
  const evaluation = evaluateWhatsAppDeliveryJobState(metadata, jobId);

  if (evaluation.action === "abort") {
    const error = new Error("Bill is missing WhatsApp delivery metadata");
    error.code = "WHATSAPP_METADATA_MISSING";
    throw error;
  }

  if (evaluation.action === "skip") {
    deps.logger.warn(
      `[whatsapp-delivery-worker] Skipping job ${jobId} for bill ${billId}: ${evaluation.reason} (status "${evaluation.status}")`
    );
    return {
      outcome: "skipped",
      bill,
      metadata,
      status: evaluation.status,
    };
  }

  if (evaluation.action === "canceled") {
    const cancelWrite = await persistDeliveryCanceled(
      { billId, collectionId, existingMetadata: metadata, jobId },
      channelBindings
    );
    deps.logger.warn(
      `[whatsapp-delivery-worker] Cancel detected for bill ${billId}; delivery stopped`
    );
    return {
      outcome: "canceled",
      bill,
      metadata: channelBindings.metadataOnBill(cancelWrite.bill) || metadata,
      status: WHATSAPP_DELIVERY_STATUS.CANCELED,
    };
  }

  return {
    outcome: "continue",
    bill,
    metadata,
  };
}

/**
 * Turns a checkpoint that did not say "continue" into the job's return value,
 * or `null` to carry on. Keeps the four checkpoints in the send path reading as
 * checkpoints instead of four copies of the same branch.
 */
function stopResultFor(state, { billId, collectionId, channel }) {
  if (state.outcome === "skipped") {
    return { billId, collectionId, skipped: true, status: state.status, kind: channel };
  }

  if (state.outcome === "canceled") {
    return { billId, collectionId, canceled: true, status: state.status, kind: channel };
  }

  return null;
}

export async function processWhatsAppBillDeliveryJob(job, dependencies) {
  // BullMQ calls the processor as `(job, token)` with a string token, so only a
  // real dependency object is allowed to override the defaults.
  const overrides =
    dependencies && typeof dependencies === "object" ? dependencies : {};
  const deps = { ...defaultDeliveryDependencies, ...overrides };
  const { billId, collectionId } = job.data;
  const jobId = job.id;
  const channel = resolveDeliveryChannel(job.data);
  const channelBindings = createChannelBindings(deps, channel);

  deps.logger.log(
    `[whatsapp-delivery-worker] Processing queue job ${jobId} for bill ${billId} (collection ${collectionId}, ${channel})`
  );

  const checkpoint = () =>
    resolveDeliveryJobState({ billId, collectionId, jobId }, deps, channelBindings);

  let initialState;
  try {
    initialState = await checkpoint();
  } catch (error) {
    deps.logger.error(
      `[whatsapp-delivery-worker] Failed to load bill ${billId} for delivery:`,
      error
    );
    throw error;
  }

  const initialStop = stopResultFor(initialState, { billId, collectionId, channel });
  if (initialStop) {
    return initialStop;
  }

  let bill = initialState.bill;
  let currentMetadata = initialState.metadata;
  let pdfBuffer = null;
  let providerMessageId = null;

  try {
    pdfBuffer = await deps.generateBillPdfBuffer(bill);

    const afterPdfState = await checkpoint();
    const afterPdfStop = stopResultFor(afterPdfState, { billId, collectionId, channel });
    if (afterPdfStop) {
      return afterPdfStop;
    }
    bill = afterPdfState.bill;
    currentMetadata = afterPdfState.metadata;

    const filename = deps.buildBillPdfFilename(bill);
    ({ providerMessageId } = await channelBindings.sendDocument({
      pdfBuffer,
      filename,
      bill,
    }));

    const beforePersistState = await checkpoint();
    const beforePersistStop = stopResultFor(beforePersistState, { billId, collectionId, channel });
    if (beforePersistStop) {
      return beforePersistStop;
    }
    currentMetadata = beforePersistState.metadata;

    const providerAcceptedMetadata = buildProviderAcceptedWhatsAppMetadata(currentMetadata, {
      providerMessageId,
    });
    const providerAcceptance = await channelBindings.persistOutcome({
      billId,
      collectionId,
      metadata: providerAcceptedMetadata,
      jobId,
    });

    if (!providerAcceptance.persisted) {
      deps.logger.warn(
        `[whatsapp-delivery-worker] Bill ${billId} was canceled after the provider accepted message ${providerMessageId}; keeping canceled state`
      );
      return {
        billId,
        collectionId,
        canceled: true,
        status: WHATSAPP_DELIVERY_STATUS.CANCELED,
        providerMessageId,
        kind: channel,
      };
    }

    currentMetadata = channelBindings.metadataOnBill(providerAcceptance.bill) || providerAcceptedMetadata;

    const beforeSuccessState = await checkpoint();
    const beforeSuccessStop = stopResultFor(beforeSuccessState, { billId, collectionId, channel });
    if (beforeSuccessStop) {
      return beforeSuccessStop;
    }
    currentMetadata = beforeSuccessState.metadata;

    const successMetadata = buildSuccessWhatsAppMetadata(currentMetadata, {
      providerMessageId,
    });
    const successWrite = await channelBindings.persistOutcome({
      billId,
      collectionId,
      metadata: successMetadata,
      jobId,
    });

    if (!successWrite.persisted) {
      deps.logger.warn(
        `[whatsapp-delivery-worker] Bill ${billId} was canceled before success could be recorded (provider message ${providerMessageId}); keeping canceled state`
      );
      return {
        billId,
        collectionId,
        canceled: true,
        status: WHATSAPP_DELIVERY_STATUS.CANCELED,
        providerMessageId,
        kind: channel,
      };
    }

    deps.logger.log(
      `[whatsapp-delivery-worker] Bill ${billId} delivered successfully (provider message ${providerMessageId})`
    );

    return {
      billId,
      collectionId,
      status: channelBindings.metadataOnBill(successWrite.bill)?.status || WHATSAPP_DELIVERY_STATUS.SUCCESS,
      providerMessageId,
      kind: channel,
    };
  } catch (error) {
    if (providerMessageId) {
      deps.logger.error(
        `[whatsapp-delivery-worker] Provider accepted send for bill ${billId} (message ${providerMessageId}) but local persistence failed:`,
        error
      );
      throw new WhatsAppDeliveryPersistenceAfterSendError(providerMessageId, error);
    }

    const deliveryError = normalizeDeliveryError(error);
    deps.logger.error(
      `[whatsapp-delivery-worker] Delivery failed for bill ${billId}:`,
      deliveryError.message
    );

    try {
      const latestState = await loadDeliveryContext(
        { billId, collectionId },
        deps,
        channelBindings
      );
      const latestEvaluation = evaluateWhatsAppDeliveryJobState(latestState.metadata, jobId);

      if (latestEvaluation.action === "canceled") {
        await persistDeliveryCanceled(
          { billId, collectionId, existingMetadata: latestState.metadata, jobId },
          channelBindings
        );
        deps.logger.warn(
          `[whatsapp-delivery-worker] Delivery failed for bill ${billId} but cancel was requested; persisted canceled`
        );
        return {
          billId,
          collectionId,
          canceled: true,
          status: WHATSAPP_DELIVERY_STATUS.CANCELED,
          kind: channel,
        };
      }

      if (latestEvaluation.action === "skip") {
        deps.logger.warn(
          `[whatsapp-delivery-worker] Delivery failed for bill ${billId} but job is no longer active; skipping failure write`
        );
        return {
          billId,
          collectionId,
          skipped: true,
          status: latestEvaluation.status,
          kind: channel,
        };
      }

      const failureWrite = await persistDeliveryFailure(
        {
          billId,
          collectionId,
          existingMetadata: latestState.metadata,
          error: deliveryError,
          jobId,
        },
        channelBindings
      );

      if (failureWrite.persisted) {
        deps.logger.error(
          `[whatsapp-delivery-worker] Delivery failed for bill ${billId}; failure metadata persisted`
        );
      } else {
        deps.logger.warn(
          `[whatsapp-delivery-worker] Delivery failed for bill ${billId} but a cancel or newer attempt won the write; failure not recorded`
        );
      }
    } catch (persistError) {
      deps.logger.error(
        `[whatsapp-delivery-worker] Delivery failed for bill ${billId} and failure metadata could not be persisted:`,
        deliveryError.message,
        persistError
      );
      throw persistError;
    }

    throw deliveryError;
  } finally {
    // Intentionally discard generated PDF bytes; they must not be persisted.
    pdfBuffer = null;
  }
}