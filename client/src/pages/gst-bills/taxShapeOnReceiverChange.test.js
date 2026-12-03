import { describe, expect, it } from "vitest";

import {
  TAX_SHAPE_INTERSTATE,
  TAX_SHAPE_WITHIN_STATE,
} from "@/pages/gst-bills/billTaxShape";
import {
  canChangeTaxShapeOnReceiverChange,
  SHOP_STATE_ID,
  taxShapeAfterReceiverChange,
} from "@/pages/gst-bills/taxShapeOnReceiverChange";

const MAHARASHTRA_STATE_ID = "bb4751e1-bfd0-5e21-99c5-b7ee8f5e2d6f";
const UNION_TERRITORY_STATE_ID = "b84462e6-b776-58f0-b0b9-a7427e1d266f";

function decide(overrides = {}) {
  return taxShapeAfterReceiverChange({
    canChangeTaxShape: true,
    previousReceiverMobile: "",
    nextReceiverMobile: "9000000001",
    clientStateId: SHOP_STATE_ID,
    ...overrides,
  });
}

describe("taxShapeAfterReceiverChange", () => {
  it("sets within state for a Gujarat receiver", () => {
    expect(
      decide({
        clientStateId: SHOP_STATE_ID,
      })
    ).toBe(TAX_SHAPE_WITHIN_STATE);
  });

  it("sets interstate for another State", () => {
    expect(
      decide({
        clientStateId: MAHARASHTRA_STATE_ID,
      })
    ).toBe(TAX_SHAPE_INTERSTATE);
  });

  it("treats a union territory as interstate", () => {
    expect(
      decide({
        clientStateId: UNION_TERRITORY_STATE_ID,
      })
    ).toBe(TAX_SHAPE_INTERSTATE);
  });

  it("sets within state when the client has no State", () => {
    expect(
      decide({
        clientStateId: null,
      })
    ).toBe(TAX_SHAPE_WITHIN_STATE);
  });

  it("returns within state when the receiver is cleared", () => {
    expect(
      decide({
        previousReceiverMobile: "9000000001",
        nextReceiverMobile: "",
        clientStateId: MAHARASHTRA_STATE_ID,
      })
    ).toBe(TAX_SHAPE_WITHIN_STATE);
  });

  it("leaves the shape alone when the same receiver is chosen again after a flip", () => {
    expect(
      decide({
        previousReceiverMobile: "9000000001",
        nextReceiverMobile: "9000000001",
        clientStateId: MAHARASHTRA_STATE_ID,
      })
    ).toBeNull();
  });

  it("replaces a flip when a different receiver is chosen", () => {
    expect(
      decide({
        previousReceiverMobile: "9000000001",
        nextReceiverMobile: "9000000002",
        clientStateId: MAHARASHTRA_STATE_ID,
      })
    ).toBe(TAX_SHAPE_INTERSTATE);
  });

  it("leaves a missing shape alone when the switch cannot change", () => {
    expect(
      decide({
        canChangeTaxShape: false,
        clientStateId: MAHARASHTRA_STATE_ID,
      })
    ).toBeNull();
  });

  it("sets shape from the new client when a saved Bill with a tax shape gets a different receiver", () => {
    expect(
      decide({
        previousReceiverMobile: "9000000001",
        nextReceiverMobile: "9000000002",
        clientStateId: SHOP_STATE_ID,
      })
    ).toBe(TAX_SHAPE_WITHIN_STATE);
  });

  it("does not set a shape when an older Bill with no tax shape gets a different receiver", () => {
    expect(
      decide({
        canChangeTaxShape: false,
        previousReceiverMobile: "9000000001",
        nextReceiverMobile: "9000000002",
        clientStateId: MAHARASHTRA_STATE_ID,
      })
    ).toBeNull();
  });
});

describe("canChangeTaxShapeOnReceiverChange", () => {
  it("allows a new Bill to change shape on receiver change", () => {
    expect(canChangeTaxShapeOnReceiverChange({ isNewBill: true, taxShape: null })).toBe(true);
  });

  it("allows a saved Bill that already has a tax shape", () => {
    expect(
      canChangeTaxShapeOnReceiverChange({
        isNewBill: false,
        taxShape: TAX_SHAPE_WITHIN_STATE,
      })
    ).toBe(true);
  });

  it("refuses an older Bill with no tax shape", () => {
    expect(canChangeTaxShapeOnReceiverChange({ isNewBill: false, taxShape: null })).toBe(false);
  });
});