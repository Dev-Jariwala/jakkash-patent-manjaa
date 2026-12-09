import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildSuccessWhatsAppMetadata,
  createInitialWhatsAppMetadata,
  buildProcessingWhatsAppMetadata,
  WHATSAPP_DELIVERY_STATUS,
} from "../services/whatsappBillMetadata.js";
import {
  decideClearOrdersReadyForPickup,
  decideMarkOrdersReadyForPickup,
  decideOrderDeliveryUpdate,
  fulfillPickupDeliveryPlans,
  CLEAR_READY_SKIP_REASON,
  MARK_READY_SKIP_REASON,
  ORDER_DELIVERY_UPDATE_OUTCOME,
  PICKUP_MESSAGE_ACTION,
} from "../services/markOrderReadyForPickup.js";

const COLLECTION = "22222222-2222-2222-2222-222222222222";
const ORDER_ID = "11111111-1111-1111-1111-111111111111";
const OTHER_COLLECTION = "33333333-3333-3333-3333-333333333333";

function baseOrder(overrides = {}) {
  return {
    order_id: ORDER_ID,
    collection_id: COLLECTION,
    delivered_at: null,
    ready_for_pickup_at: null,
    whatsapp_metadata: createInitialWhatsAppMetadata({ deliveryRequested: true }),
    pickup_whatsapp_metadata: createInitialWhatsAppMetadata(),
    ...overrides,
  };
}

describe("deliver decision for one order", () => {
  it("sets Ready for pickup and queues no Pickup message when marking Delivered on a not-ready Order", () => {
    const order = baseOrder({ advance: 100, total_due: 50 });

    const result = decideOrderDeliveryUpdate({ order, markDelivered: true });

    assert.equal(result.outcome, ORDER_DELIVERY_UPDATE_OUTCOME.APPLY);
    assert.equal(result.markDelivered, true);
    assert.equal(result.setReadyForPickup, true);
    assert.equal(result.preserveReadyForPickupAt, null);
    assert.equal(result.nextAdvance, 150);
    assert.equal(result.nextTotalDue, 0);
    assert.deepEqual(result.pickupMessage, {
      action: PICKUP_MESSAGE_ACTION.NONE,
      queued: false,
    });
  });

  it("keeps the Ready time and queues nothing when marking Delivered on an already-ready Order", () => {
    const readyAt = "2026-01-02T09:00:00.000Z";
    const order = baseOrder({
      ready_for_pickup_at: readyAt,
      advance: 80,
      total_due: 20,
    });

    const result = decideOrderDeliveryUpdate({ order, markDelivered: true });

    assert.equal(result.outcome, ORDER_DELIVERY_UPDATE_OUTCOME.APPLY);
    assert.equal(result.setReadyForPickup, false);
    assert.equal(result.preserveReadyForPickupAt, readyAt);
    assert.equal(result.nextAdvance, 100);
    assert.deepEqual(result.pickupMessage, {
      action: PICKUP_MESSAGE_ACTION.NONE,
      queued: false,
    });
  });

  it("clears only Delivered and leaves Ready for pickup when marking not Delivered", () => {
    const readyAt = "2026-01-02T09:00:00.000Z";
    const order = baseOrder({
      delivered_at: "2026-01-03T12:00:00.000Z",
      ready_for_pickup_at: readyAt,
      advance: 200,
      total_due: 0,
    });

    const result = decideOrderDeliveryUpdate({ order, markDelivered: false });

    assert.equal(result.outcome, ORDER_DELIVERY_UPDATE_OUTCOME.APPLY);
    assert.equal(result.markDelivered, false);
    assert.equal(result.setReadyForPickup, false);
    assert.equal(result.preserveReadyForPickupAt, readyAt);
    assert.equal(result.nextAdvance, 200);
    assert.equal(result.nextTotalDue, 0);
    assert.equal(result.pickupMessage, null);
  });

  it("refuses Delivered while create-time WhatsApp Order Delivery is Processing", () => {
    const processingCreateTime = buildProcessingWhatsAppMetadata(
      createInitialWhatsAppMetadata({ deliveryRequested: true }),
      { queueJobId: "create-job" }
    );
    const order = baseOrder({ whatsapp_metadata: processingCreateTime });

    const result = decideOrderDeliveryUpdate({ order, markDelivered: true });

    assert.equal(result.outcome, ORDER_DELIVERY_UPDATE_OUTCOME.BLOCKED_PROCESSING);
  });

  it("refuses Delivered while a Pickup message is Processing", () => {
    const order = baseOrder({
      ready_for_pickup_at: "2026-01-02T09:00:00.000Z",
      pickup_whatsapp_metadata: buildProcessingWhatsAppMetadata(
        createInitialWhatsAppMetadata({ deliveryRequested: true }),
        { queueJobId: "pickup-job" }
      ),
    });

    const result = decideOrderDeliveryUpdate({ order, markDelivered: true });

    assert.equal(result.outcome, ORDER_DELIVERY_UPDATE_OUTCOME.BLOCKED_PROCESSING);
  });

  it("returns no_change when deliver state already matches", () => {
    const delivered = baseOrder({ delivered_at: "2026-01-03T12:00:00.000Z" });
    assert.equal(
      decideOrderDeliveryUpdate({ order: delivered, markDelivered: true }).outcome,
      ORDER_DELIVERY_UPDATE_OUTCOME.NO_CHANGE
    );
    assert.equal(
      decideOrderDeliveryUpdate({ order: baseOrder(), markDelivered: false }).outcome,
      ORDER_DELIVERY_UPDATE_OUTCOME.NO_CHANGE
    );
  });
});

describe("mark-ready decision for one order", () => {
  it("marks an eligible order and queues no Pickup message when the service is off", () => {
    const order = baseOrder();
    const result = decideMarkOrdersReadyForPickup({
      collectionId: COLLECTION,
      ordersById: new Map([[ORDER_ID, order]]),
      orderIds: [ORDER_ID],
      whatsappServiceEnabled: false,
      pickupTemplateConfigured: true,
    });

    assert.deepEqual(result.marked, [{ orderId: ORDER_ID }]);
    assert.equal(result.skipped.length, 0);
    assert.deepEqual(result.pickupMessages, [
      { orderId: ORDER_ID, action: PICKUP_MESSAGE_ACTION.NONE, queued: false },
    ]);
    assert.equal(order.whatsapp_metadata.status, WHATSAPP_DELIVERY_STATUS.NO);
  });

  it("queues one Pickup message per order marked when the service is on", () => {
    const processingCreateTime = buildProcessingWhatsAppMetadata(
      createInitialWhatsAppMetadata({ deliveryRequested: true }),
      { queueJobId: "create-job" }
    );
    const order = baseOrder({ whatsapp_metadata: processingCreateTime });

    const result = decideMarkOrdersReadyForPickup({
      collectionId: COLLECTION,
      ordersById: new Map([[ORDER_ID, order]]),
      orderIds: [ORDER_ID],
      whatsappServiceEnabled: true,
      pickupTemplateConfigured: true,
    });

    assert.deepEqual(result.marked, [{ orderId: ORDER_ID }]);
    assert.deepEqual(result.pickupMessages, [
      { orderId: ORDER_ID, action: PICKUP_MESSAGE_ACTION.QUEUE, queued: true },
    ]);
    assert.equal(order.whatsapp_metadata.status, WHATSAPP_DELIVERY_STATUS.PROCESSING);
    assert.equal(order.whatsapp_metadata.queue_job_id, "create-job");
  });

  it("skips delivered and already-ready orders while marking another on the same page", () => {
    const eligibleId = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
    const deliveredId = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
    const readyId = "cccccccc-cccc-cccc-cccc-cccccccccccc";

    const ordersById = new Map([
      [eligibleId, baseOrder({ order_id: eligibleId })],
      [
        deliveredId,
        baseOrder({
          order_id: deliveredId,
          delivered_at: "2026-01-01T10:00:00.000Z",
        }),
      ],
      [
        readyId,
        baseOrder({
          order_id: readyId,
          ready_for_pickup_at: "2026-01-02T09:00:00.000Z",
        }),
      ],
    ]);

    const result = decideMarkOrdersReadyForPickup({
      collectionId: COLLECTION,
      ordersById,
      orderIds: [deliveredId, readyId, eligibleId],
      whatsappServiceEnabled: true,
      pickupTemplateConfigured: true,
    });

    assert.deepEqual(result.marked, [{ orderId: eligibleId }]);
    assert.deepEqual(
      result.skipped.map((s) => s.reason),
      [MARK_READY_SKIP_REASON.ALREADY_DELIVERED, MARK_READY_SKIP_REASON.ALREADY_READY]
    );
    assert.equal(result.pickupMessages.length, 1);
    assert.equal(result.pickupMessages[0].orderId, eligibleId);
  });

  it("skips an order outside the open collection", () => {
    const result = decideMarkOrdersReadyForPickup({
      collectionId: COLLECTION,
      ordersById: new Map([
        [ORDER_ID, baseOrder({ collection_id: OTHER_COLLECTION })],
      ]),
      orderIds: [ORDER_ID],
      whatsappServiceEnabled: true,
      pickupTemplateConfigured: true,
    });

    assert.equal(result.marked.length, 0);
    assert.deepEqual(result.skipped, [
      { orderId: ORDER_ID, reason: MARK_READY_SKIP_REASON.WRONG_COLLECTION },
    ]);
    assert.equal(result.pickupMessages.length, 0);
  });

  it("clears ready on an eligible order and does not plan a pickup write", () => {
    const order = baseOrder({
      ready_for_pickup_at: "2026-01-03T12:00:00.000Z",
      pickup_whatsapp_metadata: buildSuccessWhatsAppMetadata(
        createInitialWhatsAppMetadata({ deliveryRequested: true }),
        { providerMessageId: "wamid.pickup" }
      ),
    });

    const result = decideClearOrdersReadyForPickup({
      collectionId: COLLECTION,
      ordersById: new Map([[ORDER_ID, order]]),
      orderIds: [ORDER_ID],
    });

    assert.deepEqual(result.cleared, [{ orderId: ORDER_ID }]);
    assert.equal(result.skipped.length, 0);
    assert.equal(order.pickup_whatsapp_metadata.status, WHATSAPP_DELIVERY_STATUS.SUCCESS);
  });

  it("refuses clear while the Pickup message is processing or after delivery", () => {
    const processingOrder = baseOrder({
      ready_for_pickup_at: "2026-01-03T12:00:00.000Z",
      pickup_whatsapp_metadata: buildProcessingWhatsAppMetadata(
        createInitialWhatsAppMetadata({ deliveryRequested: true }),
        { queueJobId: "pickup-job" }
      ),
    });
    const deliveredOrder = baseOrder({
      ready_for_pickup_at: "2026-01-03T12:00:00.000Z",
      delivered_at: "2026-01-04T12:00:00.000Z",
    });

    const processingResult = decideClearOrdersReadyForPickup({
      collectionId: COLLECTION,
      ordersById: new Map([[ORDER_ID, processingOrder]]),
      orderIds: [ORDER_ID],
    });
    assert.deepEqual(processingResult.skipped, [
      { orderId: ORDER_ID, reason: CLEAR_READY_SKIP_REASON.PICKUP_PROCESSING },
    ]);

    const deliveredResult = decideClearOrdersReadyForPickup({
      collectionId: COLLECTION,
      ordersById: new Map([[deliveredOrder.order_id, deliveredOrder]]),
      orderIds: [deliveredOrder.order_id],
    });
    assert.deepEqual(deliveredResult.skipped, [
      { orderId: deliveredOrder.order_id, reason: CLEAR_READY_SKIP_REASON.DELIVERED },
    ]);
  });

  it("still marks the order when the pickup template name is missing", () => {
    const result = decideMarkOrdersReadyForPickup({
      collectionId: COLLECTION,
      ordersById: new Map([[ORDER_ID, baseOrder()]]),
      orderIds: [ORDER_ID],
      whatsappServiceEnabled: true,
      pickupTemplateConfigured: false,
    });

    assert.deepEqual(result.marked, [{ orderId: ORDER_ID }]);
    assert.deepEqual(result.pickupMessages, [
      {
        orderId: ORDER_ID,
        action: PICKUP_MESSAGE_ACTION.FAIL_MISSING_TEMPLATE,
        queued: false,
      },
    ]);
  });
});

describe("mark-ready decision for a page in one request", () => {
  it("marks every eligible order and queues a Pickup message for each when the service is on", () => {
    const firstId = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
    const secondId = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
    const ordersById = new Map([
      [firstId, baseOrder({ order_id: firstId })],
      [secondId, baseOrder({ order_id: secondId })],
    ]);

    const result = decideMarkOrdersReadyForPickup({
      collectionId: COLLECTION,
      ordersById,
      orderIds: [firstId, secondId],
      whatsappServiceEnabled: true,
      pickupTemplateConfigured: true,
    });

    assert.deepEqual(result.marked, [{ orderId: firstId }, { orderId: secondId }]);
    assert.equal(result.skipped.length, 0);
    assert.deepEqual(result.pickupMessages, [
      { orderId: firstId, action: PICKUP_MESSAGE_ACTION.QUEUE, queued: true },
      { orderId: secondId, action: PICKUP_MESSAGE_ACTION.QUEUE, queued: true },
    ]);
  });

  it("marks every eligible order and queues nothing when the service is off", () => {
    const firstId = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
    const secondId = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
    const ordersById = new Map([
      [firstId, baseOrder({ order_id: firstId })],
      [secondId, baseOrder({ order_id: secondId })],
    ]);

    const result = decideMarkOrdersReadyForPickup({
      collectionId: COLLECTION,
      ordersById,
      orderIds: [firstId, secondId],
      whatsappServiceEnabled: false,
      pickupTemplateConfigured: true,
    });

    assert.deepEqual(result.marked, [{ orderId: firstId }, { orderId: secondId }]);
    assert.deepEqual(
      result.pickupMessages.map((entry) => entry.action),
      [PICKUP_MESSAGE_ACTION.NONE, PICKUP_MESSAGE_ACTION.NONE]
    );
  });

  it("does not stop other pickup queues when one fulfillment fails", async () => {
    const failId = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
    const okId = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
    const plans = [
      { orderId: failId, action: PICKUP_MESSAGE_ACTION.QUEUE, queued: true },
      { orderId: okId, action: PICKUP_MESSAGE_ACTION.QUEUE, queued: true },
    ];

    const outcomes = await fulfillPickupDeliveryPlans({
      pickupMessages: plans,
      fulfill: async (plan) => {
        if (plan.orderId === failId) {
          throw new Error("enqueue failed");
        }
        return { queued: true };
      },
    });

    assert.equal(outcomes.length, 2);
    assert.ok(outcomes[0].error);
    assert.equal(outcomes[0].orderId, failId);
    assert.deepEqual(outcomes[1].result, { queued: true });
    assert.equal(outcomes[1].orderId, okId);
  });
});