const PICKUP_STATUS = {
  NO: "no",
  PROCESSING: "processing",
  SUCCESS: "success",
  FAILED: "failed",
  CANCELED: "canceled",
};

export const ORDER_REPORT_MARK_OUTCOME_KIND = {
  SENDING: "sending",
  SENT: "sent",
  ALREADY_SENDING: "already_sending",
  NOT_SENT: "not_sent",
};

export const ORDER_REPORT_MARK_NOT_SENT_REASON = {
  DELIVERED: "delivered",
  WHATSAPP_OFF: "whatsapp_off",
  SEND_FAILED: "send_failed",
};

export const ORDER_REPORT_PICKUP_PLAN = {
  NOOP: "noop",
  MARK_READY_QUEUE: "mark_ready_queue",
  MARK_READY_RECORD_NOT_SENT: "mark_ready_record_not_sent",
  MARK_READY_FAIL_TEMPLATE: "mark_ready_fail_template",
  QUEUE_PICKUP_AGAIN: "queue_pickup_again",
  FAIL_PICKUP_KEEP_READY: "fail_pickup_keep_ready",
  RECORD_NOT_SENT_KEEP_READY: "record_not_sent_keep_ready",
};

function readPickupStatus(order) {
  return order?.pickup_whatsapp_status || PICKUP_STATUS.NO;
}

function readHasPickupAttempt(order) {
  if (typeof order?.pickup_whatsapp_has_attempt === "boolean") {
    return order.pickup_whatsapp_has_attempt;
  }
  const status = readPickupStatus(order);
  return status !== PICKUP_STATUS.NO;
}

function isReadyForPickup(order) {
  return Boolean(order?.ready_for_pickup_at);
}

function isDelivered(order) {
  return Boolean(order?.delivered_at);
}

function pickupCanBeQueuedAgain(order) {
  const status = readPickupStatus(order);
  if (status === PICKUP_STATUS.FAILED || status === PICKUP_STATUS.CANCELED) {
    return true;
  }
  if (status === PICKUP_STATUS.NO && !readHasPickupAttempt(order)) {
    return true;
  }
  return false;
}

function outcomeSending(plan) {
  return {
    outcome: { kind: ORDER_REPORT_MARK_OUTCOME_KIND.SENDING },
    plan,
  };
}

function outcomeSent() {
  return {
    outcome: { kind: ORDER_REPORT_MARK_OUTCOME_KIND.SENT },
    plan: { type: ORDER_REPORT_PICKUP_PLAN.NOOP },
  };
}

function outcomeAlreadySending() {
  return {
    outcome: {
      kind: ORDER_REPORT_MARK_OUTCOME_KIND.ALREADY_SENDING,
    },
    plan: { type: ORDER_REPORT_PICKUP_PLAN.NOOP },
  };
}

function outcomeNotSent(reason, plan = { type: ORDER_REPORT_PICKUP_PLAN.NOOP }) {
  return {
    outcome: {
      kind: ORDER_REPORT_MARK_OUTCOME_KIND.NOT_SENT,
      reason,
    },
    plan,
  };
}

function planForNewlyReady({ whatsappServiceEnabled, pickupTemplateConfigured }) {
  if (!whatsappServiceEnabled) {
    return {
      ...outcomeNotSent(ORDER_REPORT_MARK_NOT_SENT_REASON.WHATSAPP_OFF, {
        type: ORDER_REPORT_PICKUP_PLAN.MARK_READY_RECORD_NOT_SENT,
      }),
    };
  }
  if (!pickupTemplateConfigured) {
    return {
      ...outcomeNotSent(ORDER_REPORT_MARK_NOT_SENT_REASON.SEND_FAILED, {
        type: ORDER_REPORT_PICKUP_PLAN.MARK_READY_FAIL_TEMPLATE,
      }),
    };
  }
  return outcomeSending({ type: ORDER_REPORT_PICKUP_PLAN.MARK_READY_QUEUE });
}

function planForQueueAgain({ whatsappServiceEnabled, pickupTemplateConfigured }) {
  if (!whatsappServiceEnabled) {
    return outcomeNotSent(ORDER_REPORT_MARK_NOT_SENT_REASON.WHATSAPP_OFF, {
      type: ORDER_REPORT_PICKUP_PLAN.NOOP,
    });
  }
  if (!pickupTemplateConfigured) {
    return outcomeNotSent(ORDER_REPORT_MARK_NOT_SENT_REASON.SEND_FAILED, {
      type: ORDER_REPORT_PICKUP_PLAN.FAIL_PICKUP_KEEP_READY,
    });
  }
  return outcomeSending({ type: ORDER_REPORT_PICKUP_PLAN.QUEUE_PICKUP_AGAIN });
}

/**
 * Pure Order report mark-ready decision. Acts on reloaded Orders for one
 * collection and order type, in PDF list order. Persistence and HTTP stay outside.
 */
export function decideOrderReportMarkReadyForPickup({
  collectionId,
  orderType,
  orderIds,
  ordersById,
  whatsappServiceEnabled,
  pickupTemplateConfigured,
}) {
  const results = [];

  for (const orderId of orderIds || []) {
    const order = ordersById?.get?.(orderId) ?? null;
    if (!order) {
      results.push({
        orderId,
        orderNo: null,
        name: null,
        ...outcomeNotSent(ORDER_REPORT_MARK_NOT_SENT_REASON.SEND_FAILED),
      });
      continue;
    }

    const base = {
      orderId,
      orderNo: order.order_no ?? null,
      name: order.name ?? null,
    };

    if (order.collection_id !== collectionId || order.order_type !== orderType) {
      results.push({
        ...base,
        ...outcomeNotSent(ORDER_REPORT_MARK_NOT_SENT_REASON.SEND_FAILED),
      });
      continue;
    }

    if (isDelivered(order)) {
      results.push({
        ...base,
        ...outcomeNotSent(ORDER_REPORT_MARK_NOT_SENT_REASON.DELIVERED),
      });
      continue;
    }

    const pickupStatus = readPickupStatus(order);

    if (isReadyForPickup(order)) {
      if (pickupStatus === PICKUP_STATUS.SUCCESS) {
        results.push({ ...base, ...outcomeSent() });
        continue;
      }
      if (pickupStatus === PICKUP_STATUS.PROCESSING) {
        results.push({ ...base, ...outcomeAlreadySending() });
        continue;
      }

      if (!pickupCanBeQueuedAgain(order)) {
        results.push({
          ...base,
          ...outcomeNotSent(ORDER_REPORT_MARK_NOT_SENT_REASON.SEND_FAILED),
        });
        continue;
      }

      if (!whatsappServiceEnabled) {
        if (pickupStatus === PICKUP_STATUS.FAILED || pickupStatus === PICKUP_STATUS.CANCELED) {
          results.push({
            ...base,
            ...outcomeNotSent(ORDER_REPORT_MARK_NOT_SENT_REASON.WHATSAPP_OFF),
          });
        } else {
          results.push({
            ...base,
            ...outcomeNotSent(ORDER_REPORT_MARK_NOT_SENT_REASON.WHATSAPP_OFF, {
              type: ORDER_REPORT_PICKUP_PLAN.RECORD_NOT_SENT_KEEP_READY,
            }),
          });
        }
        continue;
      }

      const again = planForQueueAgain({
        whatsappServiceEnabled,
        pickupTemplateConfigured,
      });
      results.push({ ...base, ...again });
      continue;
    }

    const fresh = planForNewlyReady({
      whatsappServiceEnabled,
      pickupTemplateConfigured,
    });
    results.push({ ...base, ...fresh });
  }

  return { results };
}

export function formatOrderReportMarkOutcome(outcome) {
  if (!outcome?.kind) {
    return "";
  }
  switch (outcome.kind) {
    case ORDER_REPORT_MARK_OUTCOME_KIND.SENDING:
      return "Sending";
    case ORDER_REPORT_MARK_OUTCOME_KIND.SENT:
      return "Sent";
    case ORDER_REPORT_MARK_OUTCOME_KIND.ALREADY_SENDING:
      return "Already sending";
    case ORDER_REPORT_MARK_OUTCOME_KIND.NOT_SENT:
      if (outcome.reason === ORDER_REPORT_MARK_NOT_SENT_REASON.DELIVERED) {
        return "Not sent, because the Order is Delivered";
      }
      if (outcome.reason === ORDER_REPORT_MARK_NOT_SENT_REASON.WHATSAPP_OFF) {
        return "Not sent, because WhatsApp is off";
      }
      if (outcome.reason === ORDER_REPORT_MARK_NOT_SENT_REASON.SEND_FAILED) {
        return "Not sent, because the send failed";
      }
      return "Not sent";
    default:
      return "";
  }
}