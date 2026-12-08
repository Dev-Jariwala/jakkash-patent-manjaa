import { query } from "../utils/query.js";
import {
  decideClearOrdersReadyForPickup,
  CLEAR_READY_SKIP_REASON,
} from "./markOrderReadyForPickup.js";

export class ClearOrderReadyForPickupError extends Error {
  constructor({ message, statusCode = 400, code, reason }) {
    super(message);
    this.name = "ClearOrderReadyForPickupError";
    this.statusCode = statusCode;
    this.code = code;
    this.reason = reason;
  }
}

export async function clearOrderReadyForPickup({ billId, collectionId }) {
  const [order] = await query(
    `SELECT order_id, collection_id, delivered_at, ready_for_pickup_at, pickup_whatsapp_metadata, whatsapp_metadata
     FROM orders WHERE order_id = $1 AND collection_id = $2`,
    [billId, collectionId]
  );

  if (!order) {
    throw new ClearOrderReadyForPickupError({
      message: "Order not found",
      statusCode: 404,
      code: "ORDER_NOT_FOUND",
      reason: CLEAR_READY_SKIP_REASON.NOT_FOUND,
    });
  }

  const decision = decideClearOrdersReadyForPickup({
    collectionId,
    ordersById: new Map([[billId, order]]),
    orderIds: [billId],
  });

  if (decision.cleared.length === 0) {
    const skip = decision.skipped[0];
    const messages = {
      [CLEAR_READY_SKIP_REASON.NOT_READY]: "This order is not marked ready for pickup",
      [CLEAR_READY_SKIP_REASON.DELIVERED]:
        "Ready for pickup cannot be cleared after the order is delivered",
      [CLEAR_READY_SKIP_REASON.PICKUP_PROCESSING]:
        "Ready for pickup cannot be cleared while the Pickup message is processing",
    };
    throw new ClearOrderReadyForPickupError({
      message: messages[skip?.reason] || "Ready for pickup cannot be cleared",
      code: "CLEAR_READY_NOT_ALLOWED",
      reason: skip?.reason,
    });
  }

  const [clearedOrder] = await query(
    `UPDATE orders
     SET ready_for_pickup_at = NULL
     WHERE order_id = $1
       AND collection_id = $2
       AND delivered_at IS NULL
       AND ready_for_pickup_at IS NOT NULL
       AND COALESCE(pickup_whatsapp_metadata->>'status', 'no') <> 'processing'
     RETURNING *`,
    [billId, collectionId]
  );

  if (!clearedOrder) {
    throw new ClearOrderReadyForPickupError({
      message: "Ready for pickup cannot be cleared",
      code: "CLEAR_READY_RACE",
      reason: CLEAR_READY_SKIP_REASON.PICKUP_PROCESSING,
    });
  }

  return {
    order: clearedOrder,
    clear_ready: { cleared: true },
  };
}