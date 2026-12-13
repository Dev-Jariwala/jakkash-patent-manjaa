import { describe, expect, it } from "vitest";

import {
  getScannedOrderDialogChoice,
  SCANNED_ORDER_CONTINUE_ACTION,
  SCANNED_ORDER_DIALOG_BUTTON,
} from "./scannedOrderDialogChoice";

describe("getScannedOrderDialogChoice", () => {
  it("offers Mark as paid and Close with settlement copy when a balance remains and the Order is not Delivered", () => {
    const notReady = getScannedOrderDialogChoice({
      isPaid: false,
      isDelivered: false,
      readyForPickupAt: null,
    });
    const alreadyReady = getScannedOrderDialogChoice({
      isPaid: false,
      isDelivered: false,
      readyForPickupAt: "2026-01-02T09:00:00.000Z",
    });

    for (const choice of [notReady, alreadyReady]) {
      expect(choice.title).toBe("Update scanned order status");
      expect(choice.description).toBe("This marks the order as paid and delivered.");
      expect(choice.description).not.toMatch(/ready for pickup/i);
      expect(choice.description).not.toMatch(/Pickup message/i);
      expect(choice.buttons).toEqual([
        SCANNED_ORDER_DIALOG_BUTTON.CLOSE,
        SCANNED_ORDER_DIALOG_BUTTON.MARK_AS_PAID,
      ]);
      expect(choice.showMarkReadyForPickup).toBe(false);
      expect(choice.buttons).not.toContain(SCANNED_ORDER_DIALOG_BUTTON.MARK_AS_DELIVERED);
      expect(choice.markAsPaidOpensDeliverConfirmation).toBe(true);
      expect(choice.markAsDeliveredOpensDeliverConfirmation).toBe(false);
      expect(choice.continueAction).toBe(SCANNED_ORDER_CONTINUE_ACTION.DELIVERED_HANDOVER);
      expect(choice.deliverConfirmation).toBeNull();
      expect(choice.markAsPaidConfirmation).toEqual({
        title: "Mark this order as paid?",
        description: "This will mark the order as paid and delivered.",
      });
      expect(choice.markAsPaidConfirmation.description).not.toMatch(/ready for pickup/i);
      expect(choice.markAsPaidConfirmation.description).not.toMatch(/Pickup message/i);
    }
  });

  it("offers Mark as delivered and Close when the Order is Paid and not Delivered", () => {
    const notReady = getScannedOrderDialogChoice({
      isPaid: true,
      isDelivered: false,
      readyForPickupAt: null,
    });
    const alreadyReady = getScannedOrderDialogChoice({
      isPaid: true,
      isDelivered: false,
      readyForPickupAt: "2026-01-02T09:00:00.000Z",
    });

    for (const choice of [notReady, alreadyReady]) {
      expect(choice.title).toBe("Order paid, waiting for delivery");
      expect(choice.description).toBe(
        "this order is already paid. You can mark it as delivered from here."
      );
      expect(choice.buttons).toEqual([
        SCANNED_ORDER_DIALOG_BUTTON.CLOSE,
        SCANNED_ORDER_DIALOG_BUTTON.MARK_AS_DELIVERED,
      ]);
      expect(choice.showMarkReadyForPickup).toBe(false);
      expect(choice.buttons).not.toContain(SCANNED_ORDER_DIALOG_BUTTON.MARK_AS_PAID);
      expect(choice.markAsPaidOpensDeliverConfirmation).toBe(false);
      expect(choice.markAsDeliveredOpensDeliverConfirmation).toBe(true);
      expect(choice.continueAction).toBe(SCANNED_ORDER_CONTINUE_ACTION.DELIVERED_HANDOVER);
    }

    expect(notReady.deliverConfirmation.title).toMatch(/delivered and ready for pickup/i);
    expect(alreadyReady.deliverConfirmation.title).toBe("Mark this order as delivered?");
  });

  it("offers Mark as paid and Close when the Order is Delivered and still has a balance", () => {
    const choice = getScannedOrderDialogChoice({
      isPaid: false,
      isDelivered: true,
      readyForPickupAt: null,
    });

    expect(choice.title).toBe("Order already delivered");
    expect(choice.description).toBe(
      "This order is already delivered. You can mark it as paid from here."
    );
    expect(choice.description).not.toMatch(/settled/i);
    expect(choice.buttons).toEqual([
      SCANNED_ORDER_DIALOG_BUTTON.CLOSE,
      SCANNED_ORDER_DIALOG_BUTTON.MARK_AS_PAID,
    ]);
    expect(choice.showMarkReadyForPickup).toBe(false);
    expect(choice.buttons).not.toContain(SCANNED_ORDER_DIALOG_BUTTON.MARK_AS_DELIVERED);
    expect(choice.markAsPaidOpensDeliverConfirmation).toBe(true);
    expect(choice.markAsDeliveredOpensDeliverConfirmation).toBe(false);
    expect(choice.continueAction).toBe(SCANNED_ORDER_CONTINUE_ACTION.PAYMENT_ONLY);
    expect(choice.deliverConfirmation).toBeNull();
    expect(choice.markAsPaidConfirmation).toEqual({
      title: "Mark this order as paid?",
      description: "This will mark the order as paid.",
    });
    expect(choice.markAsPaidConfirmation.description).not.toMatch(/ready for pickup/i);
    expect(choice.markAsPaidConfirmation.description).not.toMatch(/delivered/i);
  });

  it("offers only Close when the Order is Delivered and Paid", () => {
    const choice = getScannedOrderDialogChoice({
      isPaid: true,
      isDelivered: true,
      readyForPickupAt: null,
    });

    expect(choice.title).toBe("Order already delivered");
    expect(choice.description).toMatch(/already delivered and settled/i);
    expect(choice.buttons).toEqual([SCANNED_ORDER_DIALOG_BUTTON.CLOSE]);
    expect(choice.showMarkReadyForPickup).toBe(false);
    expect(choice.markAsPaidOpensDeliverConfirmation).toBe(false);
    expect(choice.markAsDeliveredOpensDeliverConfirmation).toBe(false);
    expect(choice.continueAction).toBe(SCANNED_ORDER_CONTINUE_ACTION.NONE);
    expect(choice.deliverConfirmation).toBeNull();
  });
});