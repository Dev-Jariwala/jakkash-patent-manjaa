import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildCanceledWhatsAppMetadata,
  buildPickupMarkedWithoutSendMetadata,
  buildProcessingWhatsAppMetadata,
  buildSuccessWhatsAppMetadata,
  evaluateWhatsAppCancelEligibility,
  evaluateWhatsAppResendEligibility,
  WHATSAPP_DELIVERY_STATUS,
} from "../services/whatsappBillMetadata.js";
import { evaluatePickupResendReadyState } from "../services/whatsappPickupDeliveryResend.js";
import { processingMetadata } from "./helpers/fixtures.mjs";

describe("pickup send-again and force cancel eligibility", () => {
  it("refuses pickup resend when the order is no longer marked ready for pickup", () => {
    const blocked = evaluatePickupResendReadyState(null);
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.reason, "not_ready_for_pickup");
    assert.match(blocked.message, /mark it ready for pickup/i);

    assert.equal(evaluatePickupResendReadyState("2026-01-01T00:00:00.000Z").allowed, true);
  });
  it("allows pickup resend from every settled pickup status but not while sending", () => {
    const markedNoSend = buildPickupMarkedWithoutSendMetadata();
    assert.equal(evaluateWhatsAppResendEligibility(markedNoSend).allowed, true);

    const success = buildSuccessWhatsAppMetadata(markedNoSend, {
      providerMessageId: "wamid.pickup",
    });
    assert.equal(evaluateWhatsAppResendEligibility(success).allowed, true);

    const canceled = buildCanceledWhatsAppMetadata(
      buildProcessingWhatsAppMetadata(markedNoSend, { queueJobId: "pickup-job" })
    );
    assert.equal(evaluateWhatsAppResendEligibility(canceled).allowed, true);

    const processing = buildProcessingWhatsAppMetadata(markedNoSend, {
      queueJobId: "pickup-job",
    });
    const blocked = evaluateWhatsAppResendEligibility(processing);
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.reason, "delivery_in_progress");
  });

  it("allows pickup force cancel only while the Pickup message is processing", () => {
    const processing = buildProcessingWhatsAppMetadata(processingMetadata(), {
      queueJobId: "pickup-job",
    });
    assert.equal(evaluateWhatsAppCancelEligibility(processing).allowed, true);

    const settled = buildSuccessWhatsAppMetadata(processing, {
      providerMessageId: "wamid.pickup",
    });
    assert.equal(evaluateWhatsAppCancelEligibility(settled).allowed, false);
    assert.equal(
      evaluateWhatsAppCancelEligibility(
        buildCanceledWhatsAppMetadata(processing)
      ).reason,
      "already_canceled"
    );
    assert.equal(
      evaluateWhatsAppCancelEligibility(buildPickupMarkedWithoutSendMetadata()).allowed,
      false
    );
    assert.equal(
      evaluateWhatsAppCancelEligibility(buildPickupMarkedWithoutSendMetadata()).status,
      WHATSAPP_DELIVERY_STATUS.NO
    );
  });
});