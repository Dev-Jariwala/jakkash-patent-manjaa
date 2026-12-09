import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { filterOrderReportPdfRows } from "../services/orderReport.js";

function order(overrides = {}) {
  return {
    order_id: "o1",
    order_no: 1,
    name: "Client",
    total_firki: 2,
    ready_for_pickup_at: null,
    delivered_at: null,
    ...overrides,
  };
}

function orderNos(rows) {
  return rows.map((row) => row.order_no);
}

describe("Order report PDF filter", () => {
  const pending = order({ order_no: 1 });
  const readyNotDelivered = order({
    order_no: 2,
    ready_for_pickup_at: "2026-01-01T00:00:00.000Z",
  });
  const deliveredNotReady = order({
    order_no: 3,
    delivered_at: "2026-01-02T00:00:00.000Z",
  });
  const readyAndDelivered = order({
    order_no: 4,
    ready_for_pickup_at: "2026-01-01T00:00:00.000Z",
    delivered_at: "2026-01-02T00:00:00.000Z",
  });
  const span = [pending, readyNotDelivered, deliveredNotReady, readyAndDelivered];

  it("shows only not-ready, not-Delivered Orders when both boxes are unchecked", () => {
    const rows = filterOrderReportPdfRows(span, {
      showReadyForPickup: false,
      showDelivered: false,
    });
    assert.deepEqual(orderNos(rows), [1]);
  });

  it("adds Ready Orders that are not Delivered with Show ready for pickup", () => {
    const rows = filterOrderReportPdfRows(span, {
      showReadyForPickup: true,
      showDelivered: false,
    });
    assert.deepEqual(orderNos(rows), [1, 2]);
  });

  it("does not add Delivered Orders with Show ready for pickup alone", () => {
    const rows = filterOrderReportPdfRows(span, {
      showReadyForPickup: true,
      showDelivered: false,
    });
    assert.equal(rows.some((row) => row.order_no === 3), false);
    assert.equal(rows.some((row) => row.order_no === 4), false);
  });

  it("adds every Delivered Order with Show Delivered alone", () => {
    const rows = filterOrderReportPdfRows(span, {
      showReadyForPickup: false,
      showDelivered: true,
    });
    assert.deepEqual(orderNos(rows), [1, 3, 4]);
  });

  it("leaves out Ready, not-Delivered Orders when only Show Delivered is checked", () => {
    const rows = filterOrderReportPdfRows(span, {
      showReadyForPickup: false,
      showDelivered: true,
    });
    assert.equal(rows.some((row) => row.order_no === 2), false);
  });

  it("includes a Delivered Order that is still not Ready", () => {
    const rows = filterOrderReportPdfRows(span, {
      showReadyForPickup: false,
      showDelivered: true,
    });
    assert.deepEqual(
      rows.find((row) => row.order_no === 3),
      deliveredNotReady
    );
  });

  it("shows the whole span when both boxes are checked", () => {
    const rows = filterOrderReportPdfRows(span, {
      showReadyForPickup: true,
      showDelivered: true,
    });
    assert.deepEqual(orderNos(rows), [1, 2, 3, 4]);
  });

  it("keeps span order and returns no rows when the filter matches nothing", () => {
    const onlyReady = [
      order({
        order_no: 10,
        ready_for_pickup_at: "2026-01-01T00:00:00.000Z",
      }),
    ];
    const rows = filterOrderReportPdfRows(onlyReady, {
      showReadyForPickup: false,
      showDelivered: false,
    });
    assert.deepEqual(rows, []);
  });

  it("returns an empty list for an empty span", () => {
    assert.deepEqual(
      filterOrderReportPdfRows([], { showReadyForPickup: true, showDelivered: true }),
      []
    );
  });
});