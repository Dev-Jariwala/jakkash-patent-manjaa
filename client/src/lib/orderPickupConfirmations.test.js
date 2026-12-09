import { describe, expect, it } from "vitest";

import { getMarkDeliveredConfirmation } from "./orderPickupConfirmations";

describe("getMarkDeliveredConfirmation", () => {
  it("says Delivered will also set Ready for pickup with no Pickup message when the Order is not ready", () => {
    const copy = getMarkDeliveredConfirmation({ readyForPickupAt: null });

    expect(copy.title).toMatch(/delivered and ready for pickup/i);
    expect(copy.description).toMatch(/no Pickup message is sent/i);
  });

  it("keeps today's deliver confirmation when the Order is already Ready for pickup", () => {
    const copy = getMarkDeliveredConfirmation({
      readyForPickupAt: "2026-01-02T09:00:00.000Z",
    });

    expect(copy.title).toBe("Mark this order as delivered?");
    expect(copy.description).toBe("This will mark this order as delivered.");
    expect(copy.description).not.toMatch(/ready for pickup/i);
  });
});