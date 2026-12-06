import JsBarcode from "jsbarcode";

const LABEL_WIDTH_MM = 50;
const RECEIPT_58MM_STICKER_WIDTH_MM = 46;
const LABEL_GAP_MM = 2;
const PAIR_WIDTH_MM = 102;

export const DEFAULT_PRINTER_PROFILE = "receipt-80mm";
export const DEFAULT_STICKER_HEIGHT_MM = 25;
export const MIN_STICKER_HEIGHT_MM = 15;
export const MAX_STICKER_HEIGHT_MM = 150;

export const PRINTER_PROFILES = {
  "receipt-80mm": {
    id: "receipt-80mm",
    label: "80 mm Receipt Roll",
    pageWidthMm: 80,
    stickerWidthMm: LABEL_WIDTH_MM,
    supportsTwoUp: false,
    isReceiptRoll: true,
  },
  "receipt-58mm": {
    id: "receipt-58mm",
    label: "58 mm Receipt Roll",
    pageWidthMm: 58,
    stickerWidthMm: RECEIPT_58MM_STICKER_WIDTH_MM,
    supportsTwoUp: false,
    isReceiptRoll: true,
  },
  "label-4inch": {
    id: "label-4inch",
    label: "Label Printer (4-inch)",
    pageWidthMm: LABEL_WIDTH_MM,
    stickerWidthMm: LABEL_WIDTH_MM,
    supportsTwoUp: true,
    isReceiptRoll: false,
  },
};

export function stickerCountOrNull(raw) {
  const text = String(raw ?? "").trim();
  if (!/^[1-9]\d*$/.test(text)) {
    return null;
  }
  const count = Number(text);
  return Number.isSafeInteger(count) ? count : null;
}

export function stickerHeightOrNull(raw) {
  const text = String(raw ?? "").trim();
  if (!/^\d+(?:\.\d+)?$/.test(text)) {
    return null;
  }
  const value = Number(text);
  if (!Number.isFinite(value) || value < MIN_STICKER_HEIGHT_MM || value > MAX_STICKER_HEIGHT_MM) {
    return null;
  }
  return Number(value.toFixed(2));
}

export function resolvePrintConfig({
  printerProfile = DEFAULT_PRINTER_PROFILE,
  layout = "1-up",
  stickerHeightMm = DEFAULT_STICKER_HEIGHT_MM,
} = {}) {
  const profile = PRINTER_PROFILES[printerProfile] ?? PRINTER_PROFILES[DEFAULT_PRINTER_PROFILE];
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
    pageWidth: `${pageWidthMm}mm`,
    pageHeight: `${heightMm}mm`,
    stickerWidth: `${profile.stickerWidthMm}mm`,
  };
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function code128Markup(barcode) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  JsBarcode(svg, barcode, {
    format: "CODE128",
    displayValue: false,
    margin: 0,
    marginLeft: 20,
    marginRight: 20,
    marginTop: 0,
    marginBottom: 0,
    background: "#ffffff",
    lineColor: "#000000",
    height: 40,
    width: 2,
  });
  const width = Number.parseFloat(svg.getAttribute("width"));
  const height = Number.parseFloat(svg.getAttribute("height"));
  if (width > 0 && height > 0) {
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  }
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("shape-rendering", "crispEdges");
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  return svg.outerHTML;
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
    .bars {
      width: 100%;
      height: ${barsHeightMm}mm;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .bars svg {
      display: block;
      width: 100%;
      height: 100%;
      shape-rendering: crispEdges;
    }
    .name {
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
    .page {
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
    .page:last-child {
      break-after: auto;
      page-break-after: auto;
    }
    .label {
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

function twoUpStyles(config) {
  const singleWidth = `${LABEL_WIDTH_MM}mm`;
  return `
    @page { size: ${config.pageWidth} ${config.pageHeight}; margin: 0; }
    @page one-label { size: ${singleWidth} ${config.pageHeight}; margin: 0; }
    .page {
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
    .page:last-child {
      break-after: auto;
      page-break-after: auto;
    }
    .sheet-pair {
      display: table;
      table-layout: fixed;
      border-collapse: separate;
      border-spacing: ${LABEL_GAP_MM}mm 0;
    }
    .sheet-one {
      display: block;
      width: ${singleWidth};
      page: one-label;
    }
    .sheet-pair .label {
      display: table-cell;
      vertical-align: middle;
    }
    .label {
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
      .sheet-pair {
        display: table !important;
      }
      .sheet-pair .label {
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
  stickerHeightMm = DEFAULT_STICKER_HEIGHT_MM,
}) {
  const config = resolvePrintConfig({ printerProfile, layout, stickerHeightMm });
  const symbol = code128Markup(barcode);
  const safeName = escapeHtml(productName);
  const pages = labelPages(count, config.layout);
  const body =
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
  const styles = config.layout === "1-up" ? oneUpStyles(config) : twoUpStyles(config);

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
<body data-printer-profile="${config.printerProfile}" data-layout="${config.layout}" data-page-width="${config.pageWidth}" data-page-height="${config.pageHeight}" data-sticker-width="${config.stickerWidth}" data-count="${count}" data-symbology="code128">
  ${body}
</body>
</html>`;
}

export function printProductBarcodeSticker({
  barcode,
  productName,
  count,
  layout = "1-up",
  printerProfile = DEFAULT_PRINTER_PROFILE,
  stickerHeightMm = DEFAULT_STICKER_HEIGHT_MM,
}) {
  const config = resolvePrintConfig({ printerProfile, layout, stickerHeightMm });
  const html = buildProductBarcodeStickerDocument({
    barcode,
    productName,
    count,
    layout: config.layout,
    printerProfile: config.printerProfile,
    stickerHeightMm: config.pageHeightMm,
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
      if (returnFocus instanceof HTMLElement) {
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
