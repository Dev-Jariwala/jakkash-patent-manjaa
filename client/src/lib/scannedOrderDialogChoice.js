import {
  getMarkDeliveredConfirmation,
  MARK_AS_PAID_CONFIRMATION,
  MARK_AS_PAID_PAYMENT_ONLY_CONFIRMATION,
} from "./orderPickupConfirmations";

export const SCANNED_ORDER_DIALOG_BUTTON = {
  CLOSE: "Close",
  MARK_AS_PAID: "Mark as paid",
  MARK_AS_DELIVERED: "Mark as delivered",
};

export const SCANNED_ORDER_CONTINUE_ACTION = {
  DELIVERED_HANDOVER: "delivered_handover",
  PAYMENT_ONLY: "payment_only",
  NONE: "none",
};

const PAID_NOT_DELIVERED_DESCRIPTION =
  "this order is already paid. You can mark it as delivered from here.";

const DELIVERED_PAID_DESCRIPTION =
  "This order is already delivered and settled. You can close this dialog and continue scanning.";

const DELIVERED_WITH_BALANCE_DESCRIPTION =
  "This order is already delivered. You can mark it as paid from here.";

const BALANCE_NOT_DELIVERED_DESCRIPTION =
  "This marks the order as paid and delivered.";

/**
 * Chooses scanned-order dialog copy and actions from Paid and Delivered.
 * Paid means nothing remaining due.
 */
export function getScannedOrderDialogChoice({
  isPaid,
  isDelivered,
  readyForPickupAt = null,
} = {}) {
  const deliverConfirmation = getMarkDeliveredConfirmation({ readyForPickupAt });

  if (isDelivered) {
    if (isPaid) {
      return {
        title: "Order already delivered",
        description: DELIVERED_PAID_DESCRIPTION,
        buttons: [SCANNED_ORDER_DIALOG_BUTTON.CLOSE],
        showMarkReadyForPickup: false,
        markAsPaidOpensDeliverConfirmation: false,
        markAsDeliveredOpensDeliverConfirmation: false,
        continueAction: SCANNED_ORDER_CONTINUE_ACTION.NONE,
        deliverConfirmation: null,
        markAsPaidConfirmation: null,
      };
    }

    return {
      title: "Order already delivered",
      description: DELIVERED_WITH_BALANCE_DESCRIPTION,
      buttons: [
        SCANNED_ORDER_DIALOG_BUTTON.CLOSE,
        SCANNED_ORDER_DIALOG_BUTTON.MARK_AS_PAID,
      ],
      showMarkReadyForPickup: false,
      markAsPaidOpensDeliverConfirmation: true,
      markAsDeliveredOpensDeliverConfirmation: false,
      continueAction: SCANNED_ORDER_CONTINUE_ACTION.PAYMENT_ONLY,
      deliverConfirmation: null,
      markAsPaidConfirmation: MARK_AS_PAID_PAYMENT_ONLY_CONFIRMATION,
    };
  }

  if (isPaid) {
    return {
      title: "Order paid, waiting for delivery",
      description: PAID_NOT_DELIVERED_DESCRIPTION,
      buttons: [
        SCANNED_ORDER_DIALOG_BUTTON.CLOSE,
        SCANNED_ORDER_DIALOG_BUTTON.MARK_AS_DELIVERED,
      ],
      showMarkReadyForPickup: false,
      markAsPaidOpensDeliverConfirmation: false,
      markAsDeliveredOpensDeliverConfirmation: true,
      continueAction: SCANNED_ORDER_CONTINUE_ACTION.DELIVERED_HANDOVER,
      deliverConfirmation,
      markAsPaidConfirmation: null,
    };
  }

  return {
    title: "Update scanned order status",
    description: BALANCE_NOT_DELIVERED_DESCRIPTION,
    buttons: [
      SCANNED_ORDER_DIALOG_BUTTON.CLOSE,
      SCANNED_ORDER_DIALOG_BUTTON.MARK_AS_PAID,
    ],
    showMarkReadyForPickup: false,
    markAsPaidOpensDeliverConfirmation: true,
    markAsDeliveredOpensDeliverConfirmation: false,
    continueAction: SCANNED_ORDER_CONTINUE_ACTION.DELIVERED_HANDOVER,
    deliverConfirmation: null,
    markAsPaidConfirmation: MARK_AS_PAID_CONFIRMATION,
  };
}