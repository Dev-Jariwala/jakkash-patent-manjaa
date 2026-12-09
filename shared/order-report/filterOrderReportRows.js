function isReadyForPickup(order) {
  return Boolean(order?.ready_for_pickup_at);
}

function isDelivered(order) {
  return Boolean(order?.delivered_at);
}

/**
 * Which Orders from an already-fetched span belong on the Order report PDF
 * for the given checkbox state. Does not fetch or reorder the span.
 */
export function filterOrderReportPdfRows(
  orders,
  { showReadyForPickup = false, showDelivered = false } = {}
) {
  if (!orders?.length) {
    return [];
  }

  return orders.filter((order) => {
    const ready = isReadyForPickup(order);
    const delivered = isDelivered(order);

    if (!ready && !delivered) {
      return true;
    }
    if (delivered && showDelivered) {
      return true;
    }
    if (ready && !delivered && showReadyForPickup) {
      return true;
    }
    return false;
  });
}