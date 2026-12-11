import JsBarcode from "jsbarcode";

export const A4_PAGE_WIDTH_MM = 210;
export const A4_PAGE_HEIGHT_MM = 297;
export const BARCODES_PER_A4_PAGE = 10;
const A4_COLS = 2;
const A4_ROWS = 5;
const PRINTER_DPI = 203;
const MM_PER_INCH = 25.4;
const PAGE_PADDING_MM = 8;
const CELL_GAP_MM = 4;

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
    height: 48,
    width: moduleWidthDots,
  });
  const widthDots = Number.parseFloat(svg.getAttribute("width")) || 0;
  const heightDots = Number.parseFloat(svg.getAttribute("height")) || 0;
  const physicalWidthMm = widthDots > 0 ? dotsToMm(widthDots) : 0;
  if (widthDots > 0 && heightDots > 0) {
    svg.setAttribute("viewBox", `0 0 ${widthDots} ${heightDots}`);
  }
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  return { markup: svg.outerHTML, physicalWidthMm };
}

function code128Markup(barcode, maxWidthMm) {
  const candidates = [
    { moduleWidthDots: 2, quietZoneDots: 16 },
    { moduleWidthDots: 3, quietZoneDots: 24 },
    { moduleWidthDots: 3, quietZoneDots: 48 },
  ];
  let chosen = renderCode128Svg(barcode, candidates[candidates.length - 1]);
  for (const candidate of candidates) {
    const attempt = renderCode128Svg(barcode, candidate);
    if (attempt.physicalWidthMm <= maxWidthMm) {
      chosen = attempt;
      break;
    }
  }
  return chosen.markup;
}

export function chunkProductsForA4Pages(products) {
  const list = Array.isArray(products) ? products : [];
  const pages = [];
  for (let index = 0; index < list.length; index += BARCODES_PER_A4_PAGE) {
    pages.push(list.slice(index, index + BARCODES_PER_A4_PAGE));
  }
  return pages;
}

function cellInnerWidthMm() {
  const usableWidth =
    A4_PAGE_WIDTH_MM - PAGE_PADDING_MM * 2 - CELL_GAP_MM * (A4_COLS - 1);
  return Number((usableWidth / A4_COLS).toFixed(2));
}

function cellInnerHeightMm() {
  const usableHeight =
    A4_PAGE_HEIGHT_MM - PAGE_PADDING_MM * 2 - CELL_GAP_MM * (A4_ROWS - 1);
  return Number((usableHeight / A4_ROWS).toFixed(2));
}

function labelCellMarkup({ barcode, productName }) {
  const maxBarcodeWidthMm = cellInnerWidthMm() - 6;
  const symbol = code128Markup(barcode, maxBarcodeWidthMm);
  return `<div class="label" data-barcode="${escapeHtml(barcode)}" data-product-name="${escapeHtml(productName)}"><div class="bars">${symbol}</div><div class="name">${escapeHtml(productName)}</div></div>`;
}

function emptyCellMarkup() {
  return `<div class="label label-empty" aria-hidden="true"></div>`;
}

function pageMarkup(pageProducts) {
  const slots = Array.from({ length: BARCODES_PER_A4_PAGE }, (_, slotIndex) => {
    const item = pageProducts[slotIndex];
    if (!item?.barcode) {
      return emptyCellMarkup();
    }
    const name = item.product_name ?? item.productName ?? "";
    return labelCellMarkup({ barcode: item.barcode, productName: name });
  });
  return `<section class="page" data-labels="${pageProducts.length}">${slots.join("")}</section>`;
}

function a4Styles() {
  const cellW = cellInnerWidthMm();
  const cellH = cellInnerHeightMm();
  const barsH = Math.max(14, Number((cellH - 16).toFixed(2)));

  return `
    @page { size: A4; margin: 0; }
    html, body {
      width: ${A4_PAGE_WIDTH_MM}mm;
      margin: 0;
      padding: 0;
    }
    #product-barcode-a4-print-root .page {
      width: ${A4_PAGE_WIDTH_MM}mm;
      height: ${A4_PAGE_HEIGHT_MM}mm;
      margin: 0;
      padding: ${PAGE_PADDING_MM}mm;
      display: grid;
      grid-template-columns: repeat(${A4_COLS}, ${cellW}mm);
      grid-template-rows: repeat(${A4_ROWS}, ${cellH}mm);
      gap: ${CELL_GAP_MM}mm;
      box-sizing: border-box;
      background: #fff;
      break-after: page;
      page-break-after: always;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    #product-barcode-a4-print-root .page:last-child {
      break-after: auto;
      page-break-after: auto;
    }
    #product-barcode-a4-print-root .label {
      width: ${cellW}mm;
      height: ${cellH}mm;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1.5mm;
      padding: 2mm 3mm;
      box-sizing: border-box;
      overflow: hidden;
      background: #fff;
    }
    #product-barcode-a4-print-root .label-empty {
      visibility: hidden;
    }
    #product-barcode-a4-print-root .bars {
      width: 100%;
      height: ${barsH}mm;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    #product-barcode-a4-print-root .bars svg {
      display: block;
      max-width: 100%;
      max-height: 100%;
      height: auto;
      width: auto;
    }
    #product-barcode-a4-print-root .name {
      width: 100%;
      font-family: sans-serif;
      font-size: 9pt;
      line-height: 1.2;
      text-align: center;
      color: #000;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      word-break: break-word;
    }
  `;
}

export function buildProductBarcodeA4SheetDocument({ products }) {
  const pages = chunkProductsForA4Pages(products ?? []);
  const body = pages.map((pageProducts) => pageMarkup(pageProducts)).join("");
  const labelCount = (products ?? []).filter((p) => p?.barcode).length;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Product barcodes</title>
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
    ${a4Styles()}
  </style>
</head>
<body data-page-size="A4" data-barcodes-per-page="${BARCODES_PER_A4_PAGE}" data-label-count="${labelCount}" data-page-count="${pages.length}" data-symbology="code128">
  <div id="product-barcode-a4-print-root">${body}</div>
</body>
</html>`;
}

export function printProductBarcodeA4Sheet({ products }) {
  const html = buildProductBarcodeA4SheetDocument({ products });
  document.getElementById("product-barcode-a4-print")?.remove();

  const iframe = document.createElement("iframe");
  iframe.id = "product-barcode-a4-print";
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.left = "0";
  iframe.style.top = "0";
  iframe.style.width = `${A4_PAGE_WIDTH_MM}mm`;
  iframe.style.height = `${A4_PAGE_HEIGHT_MM}mm`;
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";

  const returnFocus = document.activeElement;

  const printLoadedDocument = () => {
    const printWindow = iframe.contentWindow;
    if (!printWindow || iframe.dataset.printed === "true") {
      return;
    }
    if (!printWindow.document.querySelector(".label:not(.label-empty)")) {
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