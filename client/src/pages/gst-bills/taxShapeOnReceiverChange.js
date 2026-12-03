import {
  TAX_SHAPE_INTERSTATE,
  TAX_SHAPE_WITHIN_STATE,
} from "@/pages/gst-bills/billTaxShape";

/** Shop state: Gujarat state row on file (comparison by state id). */
export const SHOP_STATE_ID = "dbb4c54e-900a-40f2-9ab2-99826727c316";

/** Whether the receiver-change rule may set tax shape (new Bill or saved Bill with a stored shape). */
export function canChangeTaxShapeOnReceiverChange({ isNewBill, taxShape }) {
  if (isNewBill) {
    return true;
  }
  return Boolean(taxShape);
}

/**
 * Tax shape when the receiver changes on a Bill whose switch can change.
 * Returns null when the shape should stay as it is.
 */
export function taxShapeAfterReceiverChange({
  canChangeTaxShape,
  previousReceiverMobile,
  nextReceiverMobile,
  clientStateId,
}) {
  if (!canChangeTaxShape) {
    return null;
  }

  const previous = String(previousReceiverMobile ?? "").trim();
  const next = String(nextReceiverMobile ?? "").trim();

  if (next === previous) {
    return null;
  }

  if (!next) {
    return TAX_SHAPE_WITHIN_STATE;
  }

  const stateId = String(clientStateId ?? "").trim();
  if (!stateId || stateId === SHOP_STATE_ID) {
    return TAX_SHAPE_WITHIN_STATE;
  }

  return TAX_SHAPE_INTERSTATE;
}