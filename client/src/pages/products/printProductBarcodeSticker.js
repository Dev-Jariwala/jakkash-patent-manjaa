import JsBarcode from "jsbarcode";

const LABEL_WIDTH_MM = 50;
const RECEIPT_58MM_STICKER_WIDTH_MM = 46;
const LABEL_GAP_MM = 2;
const PAIR_WIDTH_MM = 102;
const PRINTER_DPI = 203;
const MM_PER_INCH = 25.4;
const MAX_PRINTABLE_WIDTH_MM = 72;
const SAFE_PRINTABLE_CONTENT_MM = 68;
const DIE_CUT_BLOCK_GAP_MM = 1;

export const DEFAULT_PRINTER_PROFILE = "receipt-80mm";
export const DEFAULT_STICKER_HEIGHT_MM = 25;
export const MIN_STICKER_HEIGHT_MM = 15;
export const MAX_STICKER_HEIGHT_MM = 150;

export const DEFAULT_DIE_CUT_STICKER_WIDTH_MM = 75;
export const MIN_DIE_CUT_STICKER_WIDTH_MM = 20;
export const MAX_DIE_CUT_STICKER_WIDTH_MM = 80;
export const DEFAULT_DIE_CUT_STICKER_HEIGHT_MM = 49;
export const DEFAULT_DIE_CUT_GAP_MM = 3;
export const MIN_DIE_CUT_GAP_MM = 0;
export const MAX_DIE_CUT_GAP_MM = 30;
export const DEFAULT_DIE_CUT_TOP_OFFSET_MM = 0;
export const MIN_DIE_CUT_TOP_OFFSET_MM = -20;
export const MAX_DIE_CUT_TOP_OFFSET_MM = 20;
export const DEFAULT_DIE_CUT_BARCODES_PER_STICKER = 2;

export const PRINTER_PROFILES = {
  "receipt-80mm": {
    id: "receipt-80mm",
    label: "80 mm Receipt Roll",
    pageWidthMm: 80,
    stickerWidthMm: LABEL_WIDTH_MM,
    supportsTwoUp: false,
    isReceiptRoll: true,
    isDieCutStickerRoll: false,
  },
  "sticker-80mm": {
    id: "sticker-80mm",
    label: "80 mm Sticker Roll (die-cut)",
    pageWidthMm: 80,
    stickerWidthMm: DEFAULT_DIE_CUT_STICKER_WIDTH_MM,
    supportsTwoUp: false,
    isReceiptRoll: false,
    isDieCutStickerRoll: true,
  },
  "receipt-58mm": {
    id: "receipt-58mm",
    label: "58 mm Receipt Roll",
    pageWidthMm: 58,
    stickerWidthMm: RECEIPT_58MM_STICKER_WIDTH_MM,
    supportsTwoUp: false,
    isReceiptRoll: true,
    isDieCutStickerRoll: false,
  },
  "label-4inch": {
    id: "label-4inch",
    label: "Label Printer (4-inch)",
    pageWidthMm: LABEL_WIDTH_MM,
    stickerWidthMm: LABEL_WIDTH_MM,
    supportsTwoUp: true,
    isReceiptRoll: false,
    isDieCutStickerRoll: false,
  },
};

function boundedNumberOrNull(raw, min, max, { allowNegative = false } = {}) {
  const text = String(raw ?? "").trim();
  const pattern = allowNegative ? /^-?\d+(?:\.\d+)?$/ : /^\d+(?:\.\d+)?$/;
  if (!pattern.test(text)) {
    return null;
  }
  const value = Number(text);
  if (!Number.isFinite(value) || value < min || value > max) {
    return null;
  }
  const normalized = Number(value.toFixed(2));
  return Object.is(normalized, -0) ? 0 : normalized;
}

export function stickerCountOrNull(raw) {
  const text = String(raw ?? "").trim();
  if (!/^[1-9]\d*$/.test(text)) {
    return null;
  }
  const count = Number(text);
  return Number.isSafeInteger(count) ? count : null;
}

export function stickerHeightOrNull(raw) {
  return boundedNumberOrNull(raw, MIN_STICKER_HEIGHT_MM, MAX_STICKER_HEIGHT_MM);
}

export function stickerWidthOrNull(raw) {
  return boundedNumberOrNull(raw, MIN_DIE_CUT_STICKER_WIDTH_MM, MAX_DIE_CUT_STICKER_WIDTH_MM);
}

export function stickerGapOrNull(raw) {
  return boundedNumberOrNull(raw, MIN_DIE_CUT_GAP_MM, MAX_DIE_CUT_GAP_MM);
}

export function stickerTopOffsetOrNull(raw) {
  return boundedNumberOrNull(raw, MIN_DIE_CUT_TOP_OFFSET_MM, MAX_DIE_CUT_TOP_OFFSET_MM, {
    allowNegative: true,
  });
}

export function barcodesPerStickerOrNull(raw) {
  const value = Number(raw);
  return value === 1 || value === 2 ? value : null;
}

export function computeDieCutPitchMm(stickerHeightMm, gapMm) {
  return Number((stickerHeightMm + gapMm).toFixed(2));
}

export function resolvePrintConfig({
  printerProfile = DEFAULT_PRINTER_PROFILE,
  layout = "1-up",
  stickerHeightMm,
  stickerWidthMm = DEFAULT_DIE_CUT_STICKER_WIDTH_MM,
  gapMm = DEFAULT_DIE_CUT_GAP_MM,
  topOffsetMm = DEFAULT_DIE_CUT_TOP_OFFSET_MM,
  barcodesPerSticker = DEFAULT_DIE_CUT_BARCODES_PER_STICKER,
} = {}) {
  const profile = PRINTER_PROFILES[printerProfile] ?? PRINTER_PROFILES[DEFAULT_PRINTER_PROFILE];

  if (profile.isDieCutStickerRoll) {
    const resolvedStickerWidthMm = stickerWidthOrNull(stickerWidthMm) ?? DEFAULT_DIE_CUT_STICKER_WIDTH_MM;
    const resolvedStickerHeightMm =
      stickerHeightOrNull(stickerHeightMm) ?? DEFAULT_DIE_CUT_STICKER_HEIGHT_MM;
    const resolvedGapMm = stickerGapOrNull(gapMm) ?? DEFAULT_DIE_CUT_GAP_MM;
    const resolvedTopOffsetMm = stickerTopOffsetOrNull(topOffsetMm) ?? DEFAULT_DIE_CUT_TOP_OFFSET_MM;
    const resolvedBarcodesPerSticker =
      barcodesPerStickerOrNull(barcodesPerSticker) ?? DEFAULT_DIE_CUT_BARCODES_PER_STICKER;
    const pitchMm = computeDieCutPitchMm(resolvedStickerHeightMm, resolvedGapMm);

    return {
      profile,
      printerProfile: profile.id,
      layout: "1-up",
      pageWidthMm: profile.pageWidthMm,
      pageHeightMm: pitchMm,
      stickerWidthMm: resolvedStickerWidthMm,
      stickerHeightMm: resolvedStickerHeightMm,
      gapMm: resolvedGapMm,
      pitchMm,
      topOffsetMm: resolvedTopOffsetMm,
      barcodesPerSticker: resolvedBarcodesPerSticker,
      pageWidth: `${profile.pageWidthMm}mm`,
      pageHeight: `${pitchMm}mm`,
      stickerWidth: `${resolvedStickerWidthMm}mm`,
      stickerHeight: `${resolvedStickerHeightMm}mm`,
      topOffset: `${resolvedTopOffsetMm}mm`,
    };
  }

  const heightMm = stickerHeightOrNull(stickerHeightMm) ?? DEFAULT_STICKER_HEIGHT_MM;
  const resolvedLayout = profile.supportsTwoUp && layout === "2-up" ? "2-up" : "1-up";
  const pageWidthMm = resolvedLayout === "2-up" ? PAIR_WIDTH_MM : profile.pageWidthMm;

  return {
    profile,
    printerProfile: profile.id,
    layout: resolvedLayout,
    pageWidthMm,
    pageHeightMm: heightMm,
    stickerWidthMm: profile.stickerWidthMm,
    stickerHeightMm: heightMm,
    gapMm: 0,
    pitchMm: heightMm,
    topOffsetMm: 0,
    barcodesPerSticker: 1,
    pageWidth: `${pageWidthMm}mm`,
    pageHeight: `${heightMm}mm`,
    stickerWidth: `${profile.stickerWidthMm}mm`,
    stickerHeight: `${heightMm}mm`,
    topOffset: "0mm",
  };
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function dotsToMm(dots) {
  return Number(((dots * MM_PER_INCH) / PRINTER_DPI).toFixed(2));
}

function renderCode128Svg(barcode, { moduleWidthDots, quietZoneDots }) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  JsBarcode(svg, barcode, {
    format: "CODE128",
    displayValue: false,
    margin: 0,
    marginLeft: quietZoneDots,
    marginRight: quietZoneDots,
    marginTop: 0,
    marginBottom: 0,
    background: "#ffffff",
    lineColor: "#000000",
    height: 40,
    width: moduleWidthDots,
  });
  const widthDots = Number.parseFloat(svg.getAttribute("width")) || 0;
  const heightDots = Number.parseFloat(svg.getAttribute("height")) || 0;
  const physicalWidthMm = widthDots > 0 ? dotsToMm(widthDots) : 0;
  const quietZoneMm = dotsToMm(quietZoneDots);
  if (widthDots > 0 && heightDots > 0) {
    svg.setAttribute("viewBox", `0 0 ${widthDots} ${heightDots}`);
  }
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("data-module-dots", String(moduleWidthDots));
  svg.setAttribute("data-quiet-zone-mm", String(quietZoneMm));
  svg.setAttribute("data-physical-width-mm", String(physicalWidthMm));
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  if (physicalWidthMm > 0) {
    svg.style.width = `${physicalWidthMm}mm`;
  }
  return { markup: svg.outerHTML, physicalWidthMm };
}

function code128Markup(barcode, { maxWidthMm = null, targetModuleDots = 2 } = {}) {
  const candidates = targetModuleDots >= 3
    ? [
        { moduleWidthDots: 3, quietZoneDots: 48 },
        { moduleWidthDots: 3, quietZoneDots: 24 },
        { moduleWidthDots: 2, quietZoneDots: 24 },
        { moduleWidthDots: 2, quietZoneDots: 16 },
      ]
    : [
        { moduleWidthDots: 2, quietZoneDots: 16 },
      ];

  let chosen = renderCode128Svg(barcode, candidates[candidates.length - 1]);
  for (const candidate of candidates) {
    const attempt = renderCode128Svg(barcode, candidate);
    if (!maxWidthMm || attempt.physicalWidthMm <= maxWidthMm) {
      chosen = attempt;
      break;
    }
  }
  return chosen.markup;
}

function labelPages(count, layout) {
  if (layout === "1-up") {
    return Array.from({ length: count }, () => 1);
  }
  const pages = [];
  let remaining = count;
  while (remaining > 0) {
    const labels = Math.min(2, remaining);
    pages.push(labels);
    remaining -= labels;
  }
  return pages;
}

function labelMarkup(barcode, productName, symbol) {
  return `<div class="label" data-barcode="${escapeHtml(barcode)}" data-product-name="${escapeHtml(productName)}"><div class="bars">${symbol}</div><div class="name">${escapeHtml(productName)}</div></div>`;
}

function sharedLabelStyles(heightMm) {
  const barsHeightMm = Math.max(8, Number((heightMm - 10).toFixed(2)));
  return `
    #product-barcode-print-root .bars {
      width: 100%;
      height: ${barsHeightMm}mm;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    #product-barcode-print-root .bars svg {
      display: block;
      max-width: 100%;
      height: 100%;
    }
    #product-barcode-print-root .name {
      width: 100%;
      max-height: 6mm;
      overflow: hidden;
      font-family: sans-serif;
      font-size: 7pt;
      line-height: 1.15;
      text-align: center;
      color: #000;
    }
  `;
}

function oneUpStyles(config) {
  return `
    @page { size: ${config.pageWidth} ${config.pageHeight}; margin: 0; }
    html, body {
      width: ${config.pageWidth};
    }
    #product-barcode-print-root .page {
      width: ${config.pageWidth};
      height: ${config.pageHeight};
      margin: 0;
      padding: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #fff;
      overflow: hidden;
      break-inside: avoid;
      page-break-inside: avoid;
      break-after: page;
      page-break-after: always;
    }
    #product-barcode-print-root .page:last-child {
      break-after: auto;
      page-break-after: auto;
    }
    #product-barcode-print-root .label {
      width: ${config.stickerWidth};
      height: ${config.pageHeight};
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.6mm;
      padding: 1.5mm 2.5mm 1mm;
      background: #fff;
      overflow: hidden;
    }
    ${sharedLabelStyles(config.pageHeightMm)}
  `;
}

function dieCutStickerContentWidthMm(stickerWidthMm) {
  return Math.max(16, Math.min(stickerWidthMm - 4, SAFE_PRINTABLE_CONTENT_MM));
}

function dieCutStickerStyles(config) {
  const isTwoPerSticker = config.barcodesPerSticker === 2;
  const contentWidthMm = dieCutStickerContentWidthMm(config.stickerWidthMm);
  const horizontalPadMm = Number(((config.stickerWidthMm - contentWidthMm) / 2).toFixed(2));
  const blockHeightMm = isTwoPerSticker
    ? Number(((config.stickerHeightMm - DIE_CUT_BLOCK_GAP_MM) / 2).toFixed(2))
    : config.stickerHeightMm;
  const barsHeightMm = isTwoPerSticker
    ? Math.min(16, Math.max(10, Number((blockHeightMm - 9).toFixed(2))))
    : Math.min(30, Math.max(15, Number((blockHeightMm - 21).toFixed(2))));
  const nameFontPt = isTwoPerSticker ? 9.5 : 10;

  return `
    @page { size: ${config.pageWidth} ${config.pageHeight}; margin: 0; }
    html, body {
      width: ${config.pageWidth};
    }
    #product-barcode-print-root .page {
      width: ${config.pageWidth};
      height: ${config.pageHeight};
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      background: #fff;
      overflow: hidden;
      break-inside: avoid;
      page-break-inside: avoid;
      break-after: page;
      page-break-after: always;
    }
    #product-barcode-print-root .page:last-child {
      break-after: auto;
      page-break-after: auto;
    }
    #product-barcode-print-root .sticker {
      width: ${config.stickerWidth};
      height: ${config.stickerHeight};
      position: relative;
      top: ${config.topOffset};
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: ${isTwoPerSticker ? `${DIE_CUT_BLOCK_GAP_MM}mm` : "0"};
      padding: 0 ${horizontalPadMm}mm;
      background: #fff;
      overflow: hidden;
    }
    #product-barcode-print-root .label {
      width: 100%;
      max-width: ${MAX_PRINTABLE_WIDTH_MM}mm;
      height: ${blockHeightMm}mm;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: ${isTwoPerSticker ? "0.8mm" : "1.5mm"};
      background: #fff;
      overflow: hidden;
    }
    #product-barcode-print-root .bars {
      width: 100%;
      height: ${barsHeightMm}mm;
      padding: 0 2mm;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    #product-barcode-print-root .bars svg {
      display: block;
      max-width: 100%;
      height: 100%;
    }
    #product-barcode-print-root .name {
      width: 100%;
      font-family: sans-serif;
      font-size: ${nameFontPt}pt;
      line-height: 1.2;
      text-align: center;
      color: #000;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  `;
}

function twoUpStyles(config) {
  const singleWidth = `${LABEL_WIDTH_MM}mm`;
  return `
    @page { size: ${config.pageWidth} ${config.pageHeight}; margin: 0; }
    @page one-label { size: ${singleWidth} ${config.pageHeight}; margin: 0; }
    #product-barcode-print-root .page {
      width: ${config.pageWidth};
      height: ${config.pageHeight};
      margin: 0;
      padding: 0;
      background: #fff;
      break-after: page;
      page-break-after: always;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    #product-barcode-print-root .page:last-child {
      break-after: auto;
      page-break-after: auto;
    }
    #product-barcode-print-root .sheet-pair {
      display: table;
      table-layout: fixed;
      border-collapse: separate;
      border-spacing: ${LABEL_GAP_MM}mm 0;
    }
    #product-barcode-print-root .sheet-one {
      display: block;
      width: ${singleWidth};
      page: one-label;
    }
    #product-barcode-print-root .sheet-pair .label {
      display: table-cell;
      vertical-align: middle;
    }
    #product-barcode-print-root .label {
      width: ${singleWidth};
      height: ${config.pageHeight};
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.6mm;
      padding: 1.5mm 2.5mm 1mm;
      background: #fff;
      overflow: hidden;
    }
    @media print {
      #product-barcode-print-root .sheet-pair {
        display: table !important;
      }
      #product-barcode-print-root .sheet-pair .label {
        display: table-cell !important;
        break-inside: auto !important;
        page-break-inside: auto !important;
        break-before: auto !important;
        page-break-before: auto !important;
        break-after: auto !important;
        page-break-after: auto !important;
      }
    }
    ${sharedLabelStyles(config.pageHeightMm)}
  `;
}

export function buildProductBarcodeStickerDocument({
  barcode,
  productName,
  count,
  layout = "1-up",
  printerProfile = DEFAULT_PRINTER_PROFILE,
  stickerHeightMm,
  stickerWidthMm = DEFAULT_DIE_CUT_STICKER_WIDTH_MM,
  gapMm = DEFAULT_DIE_CUT_GAP_MM,
  topOffsetMm = DEFAULT_DIE_CUT_TOP_OFFSET_MM,
  barcodesPerSticker = DEFAULT_DIE_CUT_BARCODES_PER_STICKER,
}) {
  const config = resolvePrintConfig({
    printerProfile,
    layout,
    stickerHeightMm,
    stickerWidthMm,
    gapMm,
    topOffsetMm,
    barcodesPerSticker,
  });

  const maxBarcodeAreaMm = config.profile.isDieCutStickerRoll
    ? dieCutStickerContentWidthMm(config.stickerWidthMm) - 4
    : config.stickerWidthMm - 5;
  const symbol = code128Markup(barcode, {
    maxWidthMm: maxBarcodeAreaMm,
    targetModuleDots: config.profile.isDieCutStickerRoll ? 3 : 2,
  });
  const safeName = escapeHtml(productName);

  let body;
  let styles;
  if (config.profile.isDieCutStickerRoll) {
    const labelsPerSticker = config.barcodesPerSticker;
    body = Array.from({ length: count }, () => {
      const blocks = Array.from({ length: labelsPerSticker }, () =>
        labelMarkup(barcode, productName, symbol)
      ).join("");
      return `<section class="page sticker-page" data-labels="${labelsPerSticker}"><div class="sticker">${blocks}</div></section>`;
    }).join("");
    styles = dieCutStickerStyles(config);
  } else {
    const pages = labelPages(count, config.layout);
    body =
      config.layout === "1-up"
        ? pages
            .map(
              () =>
                `<section class="page" data-labels="1">${labelMarkup(barcode, productName, symbol)}</section>`
            )
            .join("")
        : pages
            .map((labelsOnPage) => {
              const labels = Array.from({ length: labelsOnPage }, () =>
                labelMarkup(barcode, productName, symbol)
              ).join("");
              const sheet = labelsOnPage === 1 ? "sheet-one" : "sheet-pair";
              return `<section class="page ${sheet}" data-labels="${labelsOnPage}">${labels}</section>`;
            })
            .join("");
    styles = config.layout === "1-up" ? oneUpStyles(config) : twoUpStyles(config);
  }

  const totalBarcodes = count * config.barcodesPerSticker;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${safeName}</title>
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #fff;
      color: #000;
      color-scheme: light;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    ${styles}
  </style>
</head>
<body data-printer-profile="${config.printerProfile}" data-layout="${config.layout}" data-page-width="${config.pageWidth}" data-page-height="${config.pageHeight}" data-sticker-width="${config.stickerWidth}" data-sticker-height="${config.stickerHeight}" data-gap="${config.gapMm}mm" data-pitch="${config.pitchMm}mm" data-top-offset="${config.topOffset}" data-barcodes-per-sticker="${config.barcodesPerSticker}" data-count="${count}" data-total-barcodes="${totalBarcodes}" data-symbology="code128">
  <div id="product-barcode-print-root">${body}</div>
</body>
</html>`;
}

export function printProductBarcodeSticker({
  barcode,
  productName,
  count,
  layout = "1-up",
  printerProfile = DEFAULT_PRINTER_PROFILE,
  stickerHeightMm,
  stickerWidthMm = DEFAULT_DIE_CUT_STICKER_WIDTH_MM,
  gapMm = DEFAULT_DIE_CUT_GAP_MM,
  topOffsetMm = DEFAULT_DIE_CUT_TOP_OFFSET_MM,
  barcodesPerSticker = DEFAULT_DIE_CUT_BARCODES_PER_STICKER,
}) {
  const config = resolvePrintConfig({
    printerProfile,
    layout,
    stickerHeightMm,
    stickerWidthMm,
    gapMm,
    topOffsetMm,
    barcodesPerSticker,
  });
  const html = buildProductBarcodeStickerDocument({
    barcode,
    productName,
    count,
    layout: config.layout,
    printerProfile: config.printerProfile,
    stickerHeightMm: config.stickerHeightMm,
    stickerWidthMm: config.stickerWidthMm,
    gapMm: config.gapMm,
    topOffsetMm: config.topOffsetMm,
    barcodesPerSticker: config.barcodesPerSticker,
  });
  document.getElementById("product-barcode-print")?.remove();

  const iframe = document.createElement("iframe");
  iframe.id = "product-barcode-print";
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.left = "0";
  iframe.style.top = "0";
  iframe.style.width = config.pageWidth;
  iframe.style.height = config.pageHeight;
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";

  const returnFocus = document.activeElement;

  const printLoadedDocument = () => {
    const printWindow = iframe.contentWindow;
    if (!printWindow || iframe.dataset.printed === "true") {
      return;
    }
    if (!printWindow.document.querySelector(".label")) {
      return;
    }
    iframe.dataset.printed = "true";
    const removeFrame = () => {
      printWindow.removeEventListener("afterprint", removeFrame);
      iframe.remove();
      if (returnFocus instanceof HTMLElement && document.contains(returnFocus)) {
        returnFocus.focus();
      }
    };
    printWindow.addEventListener("afterprint", removeFrame);
    printWindow.focus();
    printWindow.print();
  };

  iframe.addEventListener("load", () => {
    requestAnimationFrame(printLoadedDocument);
  });
  iframe.srcdoc = html;
  document.body.appendChild(iframe);
}
