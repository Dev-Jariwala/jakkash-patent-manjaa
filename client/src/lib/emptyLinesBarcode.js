export const EMPTY_LINES_BARCODE = "EMPTYLIN";
export const EMPTY_LINES_LABEL = "Empty lines";

export function isEmptyLinesBarcode(value) {
  return String(value ?? "").trim().toUpperCase() === EMPTY_LINES_BARCODE;
}