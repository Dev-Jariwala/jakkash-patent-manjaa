export const MARK_READY_FOR_PICKUP_CONFIRMATION = {
  title: "Mark this order ready for pickup?",
  description: "The client can collect this order. They may get a WhatsApp with the order PDF.",
};

export const MARK_NOT_DELIVERED_CONFIRMATION = {
  title: "Mark this order as not delivered?",
  description: "This will mark this order as not delivered.",
};

export function getMarkDeliveredConfirmation({ readyForPickupAt } = {}) {
  if (readyForPickupAt) {
    return {
      title: "Mark this order as delivered?",
      description: "This will mark this order as delivered.",
    };
  }

  return {
    title: "This order was not marked ready for pickup. Deliver anyway?",
    description:
      "Delivering does not mark the order ready for pickup and does not send the Pickup message.",
  };
}