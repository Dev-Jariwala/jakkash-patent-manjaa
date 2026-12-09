import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { filterOrderReportPdfRows } from "../../shared/order-report/filterOrderReportRows.js";
import {
  decideOrderReportMarkReadyForPickup,
  formatOrderReportMarkOutcome,
  ORDER_REPORT_MARK_NOT_SENT_REASON,
  ORDER_REPORT_MARK_OUTCOME_KIND,
  ORDER_REPORT_PICKUP_PLAN,
} from "../../shared/order-report/decideOrderReportMarkReadyForPickup.js";

const COLLECTION = "22222222-2222-2222-2222-222222222222";
const OTHER_COLLECTION = "33333333-3333-3333-3333-333333333333";
const ORDER_A = "11111111-1111-1111-1111-111111111111";
const ORDER_B = "22222222-2222-2222-2222-222222222222";
const ORDER_C = "33333333-3333-3333-3333-333333333333";
const ORDER_D = "44444444-4444-4444-4444-444444444444";
const ORDER_E = "55555555-5555-5555-5555-555555555555";
const ORDER_OTHER = "66666666-6666-6666-6666-666666666666";

function reportOrder(overrides = {}) {
  return {
    order_id: ORDER_A,
    order_no: 101,
    name: "Client A",
    total_firki: 3,
    collection_id: COLLECTION,
    order_type: "retail",
    ready_for_pickup_at: null,
    delivered_at: null,
    pickup_whatsapp_status: "no",
    pickup_whatsapp_has_attempt: false,
    ...overrides,
  };
}

function decide(overrides = {}) {
  const orders = overrides.orders || [reportOrder()];
  const ordersById = new Map(orders.map((order) => [order.order_id, order]));
  return decideOrderReportMarkReadyForPickup({
    collectionId: COLLECTION,
    orderType: "retail",
    orderIds: overrides.orderIds || orders.map((order) => order.order_id),
    ordersById,
    whatsappServiceEnabled: overrides.whatsappServiceEnabled ?? true,
    pickupTemplateConfigured: overrides.pickupTemplateConfigured ?? true,
  });
}

function outcomeFor(result, orderId = ORDER_A) {
  return result.results.find((row) => row.orderId === orderId)?.outcome;
}

function planFor(result, orderId = ORDER_A) {
  return result.results.find((row) => row.orderId === orderId)?.plan;
}

describe("Order report mark ready for pickup decision", () => {
  it("marks a not-ready, not-Delivered Order and queues when WhatsApp is on and the template is configured", () => {
    const result = decide();

    assert.equal(outcomeFor(result).kind, ORDER_REPORT_MARK_OUTCOME_KIND.SENDING);
    assert.equal(planFor(result).type, ORDER_REPORT_PICKUP_PLAN.MARK_READY_QUEUE);
  });

  it("marks a not-ready Order and records not sent when WhatsApp is off", () => {
    const result = decide({ whatsappServiceEnabled: false });

    assert.equal(outcomeFor(result).kind, ORDER_REPORT_MARK_OUTCOME_KIND.NOT_SENT);
    assert.equal(outcomeFor(result).reason, ORDER_REPORT_MARK_NOT_SENT_REASON.WHATSAPP_OFF);
    assert.equal(planFor(result).type, ORDER_REPORT_PICKUP_PLAN.MARK_READY_RECORD_NOT_SENT);
  });

  it("marks a not-ready Order and fails the pickup attempt when the template is missing", () => {
    const result = decide({ pickupTemplateConfigured: false });

    assert.equal(outcomeFor(result).kind, ORDER_REPORT_MARK_OUTCOME_KIND.NOT_SENT);
    assert.equal(outcomeFor(result).reason, ORDER_REPORT_MARK_NOT_SENT_REASON.SEND_FAILED);
    assert.equal(planFor(result).type, ORDER_REPORT_PICKUP_PLAN.MARK_READY_FAIL_TEMPLATE);
  });

  it("queues again for an already-Ready Order whose pickup failed without changing the Ready time", () => {
    const order = reportOrder({
      ready_for_pickup_at: "2026-01-01T09:00:00.000Z",
      pickup_whatsapp_status: "failed",
      pickup_whatsapp_has_attempt: true,
    });
    const result = decide({ orders: [order] });

    assert.equal(outcomeFor(result).kind, ORDER_REPORT_MARK_OUTCOME_KIND.SENDING);
    assert.equal(planFor(result).type, ORDER_REPORT_PICKUP_PLAN.QUEUE_PICKUP_AGAIN);
  });

  it("queues again for an Order Ready only from Delivered after the handover was undone", () => {
    const order = reportOrder({
      ready_for_pickup_at: "2026-01-01T09:00:00.000Z",
      pickup_whatsapp_status: "no",
      pickup_whatsapp_has_attempt: false,
    });
    const result = decide({ orders: [order] });

    assert.equal(outcomeFor(result).kind, ORDER_REPORT_MARK_OUTCOME_KIND.SENDING);
    assert.equal(planFor(result).type, ORDER_REPORT_PICKUP_PLAN.QUEUE_PICKUP_AGAIN);
  });

  it("leaves success as Sent and Processing as Already sending", () => {
    const sent = reportOrder({
      order_id: ORDER_B,
      order_no: 102,
      ready_for_pickup_at: "2026-01-01T09:00:00.000Z",
      pickup_whatsapp_status: "success",
      pickup_whatsapp_has_attempt: true,
    });
    const processing = reportOrder({
      order_id: ORDER_C,
      order_no: 103,
      ready_for_pickup_at: "2026-01-01T09:00:00.000Z",
      pickup_whatsapp_status: "processing",
      pickup_whatsapp_has_attempt: true,
    });
    const result = decide({
      orders: [sent, processing],
      orderIds: [ORDER_B, ORDER_C],
    });

    assert.equal(outcomeFor(result, ORDER_B).kind, ORDER_REPORT_MARK_OUTCOME_KIND.SENT);
    assert.equal(
      outcomeFor(result, ORDER_C).kind,
      ORDER_REPORT_MARK_OUTCOME_KIND.ALREADY_SENDING
    );
  });

  it("leaves a Delivered Order alone, including one that is still not Ready", () => {
    const deliveredReady = reportOrder({
      order_id: ORDER_B,
      delivered_at: "2026-01-02T10:00:00.000Z",
      ready_for_pickup_at: "2026-01-01T09:00:00.000Z",
    });
    const deliveredNotReady = reportOrder({
      order_id: ORDER_C,
      order_no: 103,
      delivered_at: "2026-01-02T10:00:00.000Z",
      ready_for_pickup_at: null,
    });
    const result = decide({
      orders: [deliveredReady, deliveredNotReady],
      orderIds: [ORDER_B, ORDER_C],
    });

    for (const orderId of [ORDER_B, ORDER_C]) {
      assert.equal(outcomeFor(result, orderId).kind, ORDER_REPORT_MARK_OUTCOME_KIND.NOT_SENT);
      assert.equal(
        outcomeFor(result, orderId).reason,
        ORDER_REPORT_MARK_NOT_SENT_REASON.DELIVERED
      );
    }
  });

  it("with WhatsApp off, leaves a failed already-Ready attempt unchanged and records not sent when there is no attempt", () => {
    const failed = reportOrder({
      order_id: ORDER_B,
      ready_for_pickup_at: "2026-01-01T09:00:00.000Z",
      pickup_whatsapp_status: "failed",
      pickup_whatsapp_has_attempt: true,
    });
    const neverSent = reportOrder({
      order_id: ORDER_C,
      order_no: 103,
      ready_for_pickup_at: "2026-01-01T09:00:00.000Z",
      pickup_whatsapp_status: "no",
      pickup_whatsapp_has_attempt: false,
    });
    const result = decide({
      whatsappServiceEnabled: false,
      orders: [failed, neverSent],
      orderIds: [ORDER_B, ORDER_C],
    });

    assert.equal(outcomeFor(result, ORDER_B).reason, ORDER_REPORT_MARK_NOT_SENT_REASON.WHATSAPP_OFF);
    assert.equal(planFor(result, ORDER_B).type, ORDER_REPORT_PICKUP_PLAN.NOOP);
    assert.equal(outcomeFor(result, ORDER_C).reason, ORDER_REPORT_MARK_NOT_SENT_REASON.WHATSAPP_OFF);
    assert.equal(
      planFor(result, ORDER_C).type,
      ORDER_REPORT_PICKUP_PLAN.RECORD_NOT_SENT_KEEP_READY
    );
  });

  it("keeps PDF list order in the modal results and ignores an Order outside the collection or order type", () => {
    const inScope = reportOrder({ order_id: ORDER_A, order_no: 101 });
    const wrongType = reportOrder({
      order_id: ORDER_B,
      order_no: 102,
      order_type: "wholesale",
    });
    const wrongCollection = reportOrder({
      order_id: ORDER_C,
      order_no: 103,
      collection_id: OTHER_COLLECTION,
    });
    const result = decide({
      orders: [inScope, wrongType, wrongCollection],
      orderIds: [ORDER_A, ORDER_B, ORDER_C],
    });

    assert.deepEqual(
      result.results.map((row) => row.orderId),
      [ORDER_A, ORDER_B, ORDER_C]
    );
    assert.equal(outcomeFor(result, ORDER_A).kind, ORDER_REPORT_MARK_OUTCOME_KIND.SENDING);
    assert.equal(
      outcomeFor(result, ORDER_B).kind,
      ORDER_REPORT_MARK_OUTCOME_KIND.NOT_SENT
    );
    assert.equal(
      outcomeFor(result, ORDER_C).kind,
      ORDER_REPORT_MARK_OUTCOME_KIND.NOT_SENT
    );
  });

  it("does not drop an eligible Order because another Order in the same request is skipped", () => {
    const eligible = reportOrder({ order_id: ORDER_A, order_no: 101 });
    const delivered = reportOrder({
      order_id: ORDER_B,
      order_no: 102,
      delivered_at: "2026-01-02T10:00:00.000Z",
    });
    const result = decide({
      orders: [eligible, delivered],
      orderIds: [ORDER_A, ORDER_B],
    });

    assert.equal(outcomeFor(result, ORDER_A).kind, ORDER_REPORT_MARK_OUTCOME_KIND.SENDING);
    assert.equal(
      outcomeFor(result, ORDER_B).reason,
      ORDER_REPORT_MARK_NOT_SENT_REASON.DELIVERED
    );
  });

  it("filters the PDF span for the checkbox matrix independently of the mark decision", () => {
    const span = [
      reportOrder({ order_id: ORDER_A, order_no: 1, ready_for_pickup_at: null }),
      reportOrder({
        order_id: ORDER_B,
        order_no: 2,
        ready_for_pickup_at: "2026-01-01T09:00:00.000Z",
      }),
      reportOrder({
        order_id: ORDER_C,
        order_no: 3,
        delivered_at: "2026-01-02T10:00:00.000Z",
        ready_for_pickup_at: null,
      }),
      reportOrder({
        order_id: ORDER_D,
        order_no: 4,
        delivered_at: "2026-01-02T10:00:00.000Z",
        ready_for_pickup_at: "2026-01-01T09:00:00.000Z",
      }),
    ];

    const defaultPdf = filterOrderReportPdfRows(span);
    assert.deepEqual(
      defaultPdf.map((order) => order.order_id),
      [ORDER_A]
    );

    const deliveredOnly = filterOrderReportPdfRows(span, { showDelivered: true });
    assert.deepEqual(
      deliveredOnly.map((order) => order.order_id),
      [ORDER_A, ORDER_C, ORDER_D]
    );

    const all = filterOrderReportPdfRows(span, {
      showReadyForPickup: true,
      showDelivered: true,
    });
    assert.deepEqual(
      all.map((order) => order.order_id),
      [ORDER_A, ORDER_B, ORDER_C, ORDER_D]
    );

    const pdfIds = defaultPdf.map((order) => order.order_id);
    const mark = decide({
      orders: span,
      orderIds: pdfIds,
    });
    assert.equal(mark.results.length, 1);
    assert.equal(mark.results[0].orderId, ORDER_A);
  });

  it("labels modal outcomes for operators", () => {
    assert.equal(
      formatOrderReportMarkOutcome({ kind: ORDER_REPORT_MARK_OUTCOME_KIND.SENDING }),
      "Sending"
    );
    assert.equal(
      formatOrderReportMarkOutcome({
        kind: ORDER_REPORT_MARK_OUTCOME_KIND.NOT_SENT,
        reason: ORDER_REPORT_MARK_NOT_SENT_REASON.DELIVERED,
      }),
      "Not sent, because the Order is Delivered"
    );
  });

  it("treats canceled and missing ids as retryable or skipped without blocking siblings", () => {
    const canceled = reportOrder({
      order_id: ORDER_B,
      order_no: 102,
      ready_for_pickup_at: "2026-01-01T09:00:00.000Z",
      pickup_whatsapp_status: "canceled",
      pickup_whatsapp_has_attempt: true,
    });
    const result = decide({
      orders: [reportOrder(), canceled],
      orderIds: [ORDER_A, ORDER_B, ORDER_OTHER],
    });

    assert.equal(outcomeFor(result, ORDER_A).kind, ORDER_REPORT_MARK_OUTCOME_KIND.SENDING);
    assert.equal(outcomeFor(result, ORDER_B).kind, ORDER_REPORT_MARK_OUTCOME_KIND.SENDING);
    assert.equal(
      outcomeFor(result, ORDER_OTHER).kind,
      ORDER_REPORT_MARK_OUTCOME_KIND.NOT_SENT
    );
  });
});