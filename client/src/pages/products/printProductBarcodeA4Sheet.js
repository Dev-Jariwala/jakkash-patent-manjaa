import JsBarcode from "jsbarcode";
import { EMPTY_LINES_BARCODE, EMPTY_LINES_LABEL } from "@/lib/emptyLinesBarcode";

export const A4_PORTRAIT_WIDTH_MM = 210;
export const A4_PORTRAIT_HEIGHT_MM = 297;
export const A4_LANDSCAPE_WIDTH_MM = 297;
export const A4_LANDSCAPE_HEIGHT_MM = 210;

export const DEFAULT_A4_SHEET_LAYOUT = "zoned-counter-mat";

export const A4_SHEET_LAYOUTS = {
  "zoned-counter-mat": {
    id: "zoned-counter-mat",
    label: "Landscape · Zoned Scan Mat (up to 25/page)",
    description:
      "Products in 3 color-coded columns on the left; Labour and Empty lines isolated on the right.",
    orientation: "landscape",
    dataLayout: "zoned-counter-mat",
    perPage: 25,
    pageWidthMm: A4_LANDSCAPE_WIDTH_MM,
    pageHeightMm: A4_LANDSCAPE_HEIGHT_MM,
  },
  "landscape-4x7": {
    id: "landscape-4x7",
    label: "Landscape · 4×7 Grid (28/page)",
    description:
      "Wide horizontal cards with product names on top and Empty lines in the header.",
    orientation: "landscape",
    dataLayout: "4x7-landscape",
    perPage: 28,
    pageWidthMm: A4_LANDSCAPE_WIDTH_MM,
    pageHeightMm: A4_LANDSCAPE_HEIGHT_MM,
  },
  "portrait-3x9-top-banner": {
    id: "portrait-3x9-top-banner",
    label: "Portrait · 3×9 Grid (27/page)",
    description:
      "3-column keypad cards with product names on top and adaptive height.",
    orientation: "portrait",
    dataLayout: "3col-keypad",
    perPage: 27,
    pageWidthMm: A4_PORTRAIT_WIDTH_MM,
    pageHeightMm: A4_PORTRAIT_HEIGHT_MM,
  },
  "portrait-2col-list": {
    id: "portrait-2col-list",
    label: "Portrait · 2-Column List (30/page)",
    description:
      "Dense 2-column menu table (Name left, Barcode right) with alternating row shading.",
    orientation: "portrait",
    dataLayout: "2-col-list",
    perPage: 30,
    pageWidthMm: A4_PORTRAIT_WIDTH_MM,
    pageHeightMm: A4_PORTRAIT_HEIGHT_MM,
  },
};

export const A4_PAGE_WIDTH_MM = A4_LANDSCAPE_WIDTH_MM;
export const A4_PAGE_HEIGHT_MM = A4_LANDSCAPE_HEIGHT_MM;
export const BARCODES_PER_A4_PAGE = A4_SHEET_LAYOUTS[DEFAULT_A4_SHEET_LAYOUT].perPage;

const PRINTER_DPI = 203;
const MM_PER_INCH = 25.4;
const MIN_QUIET_ZONE_DOTS = 52; // ~6.51 mm at 203 dpi (>= 6.35 mm / 1/4 in)

// Zoned Scan Mat constants
const ZONED_PRODUCT_COLS = 3;
const ZONED_PRODUCT_ROWS = 7;
const ZONED_MAX_REGULAR_PER_PAGE = ZONED_PRODUCT_COLS * ZONED_PRODUCT_ROWS;
const ZONED_MAX_LABOUR_FIRST_PAGE = 4;
const ZONED_MAX_LABOUR_LATER_PAGE = 5;
const ZONED_CARD_WIDTH_MM = 65;
const ZONED_GAP_X_MM = 6;
const ZONED_GAP_Y_MM = 3.5;
const ZONED_RIGHT_WIDTH_MM = 67;

export function normalizeA4SheetLayout(layout) {
  if (layout === "portrait-3x9-bottom-label") {
    return "portrait-3x9-top-banner";
  }
  return A4_SHEET_LAYOUTS[layout] ? layout : DEFAULT_A4_SHEET_LAYOUT;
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

function isLabourProduct(item) {
  return Boolean(item?.is_labour ?? item?.isLabour);
}

function productDisplayName(item) {
  return item?.product_name ?? item?.productName ?? "";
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
    height: 60,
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
  svg.setAttribute("data-quiet-zone-mm", String(quietZoneMm));
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  if (physicalWidthMm > 0) {
    svg.style.width = `${physicalWidthMm}mm`;
  }
  return { markup: svg.outerHTML, physicalWidthMm };
}

function code128Markup(barcode, maxWidthMm, candidates) {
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

const STANDARD_CARD_CANDIDATES = [
  { moduleWidthDots: 2.5, quietZoneDots: 24 },
  { moduleWidthDots: 2.5, quietZoneDots: 16 },
  { moduleWidthDots: 2, quietZoneDots: 16 },
  { moduleWidthDots: 1.5, quietZoneDots: 12 },
];

const ZONED_QUIET_CANDIDATES = [
  { moduleWidthDots: 2.5, quietZoneDots: MIN_QUIET_ZONE_DOTS },
  { moduleWidthDots: 2, quietZoneDots: MIN_QUIET_ZONE_DOTS },
  { moduleWidthDots: 2, quietZoneDots: 28 },
  { moduleWidthDots: 1.5, quietZoneDots: 20 },
];

const LIST_ROW_CANDIDATES = [
  { moduleWidthDots: 2.5, quietZoneDots: 16 },
  { moduleWidthDots: 2, quietZoneDots: 16 },
  { moduleWidthDots: 1.5, quietZoneDots: 12 },
];

function chunkFlat(products, perPage) {
  const valid = (Array.isArray(products) ? products : []).filter((p) => p?.barcode);
  const pages = [];
  for (let index = 0; index < valid.length; index += perPage) {
    pages.push(valid.slice(index, index + perPage));
  }
  return pages;
}

function splitZonedPages(products) {
  const valid = (Array.isArray(products) ? products : []).filter((p) => p?.barcode);
  const regularAll = valid.filter((p) => !isLabourProduct(p));
  const labourAll = valid.filter((p) => isLabourProduct(p));
  if (!valid.length) {
    return [];
  }

  const pages = [];
  let regIdx = 0;
  let labIdx = 0;

  while (regIdx < regularAll.length || labIdx < labourAll.length) {
    const isFirst = pages.length === 0;
    const regular = regularAll.slice(regIdx, regIdx + ZONED_MAX_REGULAR_PER_PAGE);
    const maxLabour = isFirst ? ZONED_MAX_LABOUR_FIRST_PAGE : ZONED_MAX_LABOUR_LATER_PAGE;
    const labour = labourAll.slice(labIdx, labIdx + maxLabour);

    regIdx += regular.length;
    labIdx += labour.length;

    pages.push({ regular, labour, includeEmptyLines: isFirst });
  }
  return pages;
}

export function chunkProductsForA4Pages(products, layout = DEFAULT_A4_SHEET_LAYOUT) {
  const resolved = A4_SHEET_LAYOUTS[normalizeA4SheetLayout(layout)];
  if (resolved.id === "zoned-counter-mat") {
    return splitZonedPages(products).map((page) => [...page.regular, ...page.labour]);
  }
  return chunkFlat(products, resolved.perPage);
}

function standardHeaderMarkup({
  collectionName,
  labelCount,
  pageIndex,
  pageCount,
  maxHeaderBarcodeWidthMm,
  dashedEmptyLines = true,
}) {
  const title = collectionName ? `${collectionName} · Product Barcodes` : "Product Barcodes";
  const pageText = pageCount > 1 ? ` · Page ${pageIndex + 1} of ${pageCount}` : "";
  const subtitle = `${labelCount} active item${labelCount === 1 ? "" : "s"}${pageText}`;
  const emptyLinesSymbol = code128Markup(
    EMPTY_LINES_BARCODE,
    maxHeaderBarcodeWidthMm,
    STANDARD_CARD_CANDIDATES
  );

  return `<header class="sheet-header">
    <div class="sheet-title-wrap">
      <div class="sheet-title">${escapeHtml(title)}</div>
      <div class="sheet-subtitle">${escapeHtml(subtitle)}</div>
    </div>
    <div class="empty-lines-card${dashedEmptyLines ? " empty-lines-dashed" : ""}" data-barcode="${escapeHtml(EMPTY_LINES_BARCODE)}" data-product-name="${escapeHtml(EMPTY_LINES_LABEL)}">
      <div class="empty-lines-meta">
        <div class="empty-lines-title">${escapeHtml(EMPTY_LINES_LABEL)}</div>
        <div class="empty-lines-hint">Clears order lines</div>
      </div>
      <div class="empty-lines-bars">${emptyLinesSymbol}</div>
    </div>
  </header>`;
}

function sharedPageShellStyles(layoutConfig, { paddingMm, headerHeightMm, headerGapMm }) {
  const pageRule =
    layoutConfig.orientation === "landscape" ? "A4 landscape" : "A4";
  return `
    @page { size: ${pageRule}; margin: 0; }
    html, body {
      width: ${layoutConfig.pageWidthMm}mm;
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    #product-barcode-a4-print-root .page {
      width: ${layoutConfig.pageWidthMm}mm;
      height: ${layoutConfig.pageHeightMm}mm;
      margin: 0;
      padding: ${paddingMm}mm;
      display: flex;
      flex-direction: column;
      gap: ${headerGapMm}mm;
      background: #fff;
      overflow: hidden;
      break-after: page;
      page-break-after: always;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    #product-barcode-a4-print-root .page:last-child {
      break-after: auto;
      page-break-after: auto;
    }
    #product-barcode-a4-print-root .sheet-header {
      height: ${headerHeightMm}mm;
      flex: 0 0 ${headerHeightMm}mm;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4mm;
      padding-bottom: 1.5mm;
      border-bottom: 1.5px solid #18181b;
    }
    #product-barcode-a4-print-root .sheet-title-wrap {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 0.6mm;
    }
    #product-barcode-a4-print-root .sheet-title {
      font-size: 13pt;
      font-weight: 700;
      line-height: 1.15;
      color: #09090b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    #product-barcode-a4-print-root .sheet-subtitle {
      font-size: 8.5pt;
      color: #52525b;
      line-height: 1.15;
    }
  `;
}

function headerEmptyLinesStyles({ cardHeightMm, barsWidthMm, barsHeightMm }) {
  return `
    #product-barcode-a4-print-root .empty-lines-card {
      flex: 0 0 auto;
      height: ${cardHeightMm}mm;
      display: flex;
      align-items: center;
      gap: 2.5mm;
      padding: 1mm 2.5mm;
      border: 1.5px solid #18181b;
      border-radius: 1.5mm;
      background: #fff;
    }
    #product-barcode-a4-print-root .empty-lines-dashed {
      border-style: dashed;
    }
    #product-barcode-a4-print-root .empty-lines-meta {
      display: flex;
      flex-direction: column;
      gap: 0.4mm;
    }
    #product-barcode-a4-print-root .empty-lines-title {
      font-size: 8.5pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      color: #09090b;
      white-space: nowrap;
    }
    #product-barcode-a4-print-root .empty-lines-hint {
      font-size: 6.5pt;
      color: #52525b;
      white-space: nowrap;
    }
    #product-barcode-a4-print-root .empty-lines-bars {
      width: ${barsWidthMm}mm;
      height: ${barsHeightMm}mm;
      padding: 0.5mm 1mm;
      background: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    #product-barcode-a4-print-root .empty-lines-bars svg {
      display: block;
      max-width: 100%;
      height: 100%;
    }
  `;
}

// ---------- Layout 1: Landscape Zoned Counter Scan Mat ----------

function zonedFamilyThemeClass(productName, isLabour) {
  if (isLabour) {
    return "theme-labour";
  }
  const upper = String(productName ?? "").toUpperCase();
  if (upper.includes("BOBIN")) {
    return "theme-bobin";
  }
  if (upper.includes("ONLY")) {
    return "theme-only";
  }
  if (upper.includes("FIRKI") || upper.includes("FIRKEE")) {
    return "theme-firki";
  }
  return "theme-default";
}

function zonedCardHeightMm(regularCount) {
  const rowsNeeded = Math.max(1, Math.ceil(regularCount / ZONED_PRODUCT_COLS));
  const usableGridHeightMm =
    A4_LANDSCAPE_HEIGHT_MM - 6 * 2 - 11 - 3 - 5 - 2;
  const availablePerRow =
    (usableGridHeightMm - ZONED_GAP_Y_MM * (rowsNeeded - 1)) / rowsNeeded;
  return Number(Math.min(28, availablePerRow).toFixed(2));
}

function topBannerCardMarkup(item, maxBarcodeWidthMm, { themeClass = "", candidates }) {
  const name = productDisplayName(item);
  const isLabour = isLabourProduct(item);
  const symbol = code128Markup(item.barcode, maxBarcodeWidthMm, candidates);
  const badge = isLabour ? `<span class="badge-labour">Labour</span>` : "";
  const classes = ["label", themeClass, isLabour ? "label-labour" : ""]
    .filter(Boolean)
    .join(" ");

  return `<div class="${classes}" data-barcode="${escapeHtml(item.barcode)}" data-product-name="${escapeHtml(name)}"${isLabour ? ' data-is-labour="true"' : ""}>
    <div class="name-banner">
      <span class="name">${escapeHtml(name)}</span>
      ${badge}
    </div>
    <div class="bars">${symbol}</div>
  </div>`;
}

function renderZonedCounterMat(layoutConfig, validProducts, collectionName) {
  const pages = splitZonedPages(validProducts);
  const labelCount = validProducts.length;
  const maxProductBarcodeWidthMm = ZONED_CARD_WIDTH_MM - 6;
  const maxRightBarcodeWidthMm = ZONED_RIGHT_WIDTH_MM - 6;

  const body = pages
    .map((page, pageIndex) => {
      const cardHeightMm = zonedCardHeightMm(page.regular.length);
      const regularCards = page.regular
        .map((item) =>
          topBannerCardMarkup(item, maxProductBarcodeWidthMm, {
            themeClass: zonedFamilyThemeClass(productDisplayName(item), false),
            candidates: ZONED_QUIET_CANDIDATES,
          })
        )
        .join("");
      const labourCards = page.labour
        .map((item) =>
          topBannerCardMarkup(item, maxRightBarcodeWidthMm, {
            themeClass: "theme-labour",
            candidates: ZONED_QUIET_CANDIDATES,
          })
        )
        .join("");

      const emptyLinesSymbol = code128Markup(
        EMPTY_LINES_BARCODE,
        maxRightBarcodeWidthMm,
        ZONED_QUIET_CANDIDATES
      );
      const emptyLinesSection = page.includeEmptyLines
        ? `<div class="action-block">
            <div class="section-label section-label-danger">Order Action</div>
            <div class="empty-lines-card" data-barcode="${escapeHtml(EMPTY_LINES_BARCODE)}" data-product-name="${escapeHtml(EMPTY_LINES_LABEL)}">
              <div class="empty-lines-banner">
                <span class="empty-lines-title">${escapeHtml(EMPTY_LINES_LABEL)}</span>
                <span class="empty-lines-hint">Clears order</span>
              </div>
              <div class="bars">${emptyLinesSymbol}</div>
            </div>
          </div>`
        : "";
      const labourSection = labourCards
        ? `<div class="labour-block">
            <div class="section-label">Labour</div>
            <div class="labour-stack">${labourCards}</div>
          </div>`
        : "";

      const title = collectionName
        ? `${collectionName} · Product Scan Mat`
        : "Product Scan Mat";
      const pageText = pages.length > 1 ? ` · Page ${pageIndex + 1} of ${pages.length}` : "";
      const meta = `${labelCount} active item${labelCount === 1 ? "" : "s"}${pageText} · Aim inside white box`;

      return `<section class="page" data-labels="${page.regular.length + page.labour.length}" style="--card-height: ${cardHeightMm}mm;">
        <header class="sheet-header">
          <div class="sheet-title">${escapeHtml(title)}</div>
          <div class="sheet-meta">${escapeHtml(meta)}</div>
        </header>
        <div class="mat-body">
          <div class="products-zone">
            <div class="section-label">Products</div>
            <div class="products-grid">${regularCards}</div>
          </div>
          <div class="zone-divider" aria-hidden="true"></div>
          <aside class="side-zone">
            ${labourSection}
            ${emptyLinesSection}
          </aside>
        </div>
      </section>`;
    })
    .join("");

  const styles = `
    ${sharedPageShellStyles(layoutConfig, { paddingMm: 6, headerHeightMm: 11, headerGapMm: 3 })}
    #product-barcode-a4-print-root .sheet-header {
      align-items: baseline;
    }
    #product-barcode-a4-print-root .sheet-meta {
      font-size: 8.5pt;
      color: #52525b;
      white-space: nowrap;
    }
    #product-barcode-a4-print-root .mat-body {
      flex: 1;
      min-height: 0;
      display: flex;
      align-items: stretch;
      gap: 5mm;
    }
    #product-barcode-a4-print-root .products-zone {
      width: ${ZONED_PRODUCT_COLS * ZONED_CARD_WIDTH_MM + (ZONED_PRODUCT_COLS - 1) * ZONED_GAP_X_MM}mm;
      flex: 0 0 auto;
      display: flex;
      flex-direction: column;
      gap: 2mm;
    }
    #product-barcode-a4-print-root .zone-divider {
      width: 0;
      border-left: 1.5px dashed #a1a1aa;
      margin: 0 0.5mm;
    }
    #product-barcode-a4-print-root .side-zone {
      width: ${ZONED_RIGHT_WIDTH_MM}mm;
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 4mm;
    }
    #product-barcode-a4-print-root .section-label {
      height: 5mm;
      font-size: 7.5pt;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #3f3f46;
      display: flex;
      align-items: center;
    }
    #product-barcode-a4-print-root .section-label-danger {
      color: #991b1b;
    }
    #product-barcode-a4-print-root .products-grid {
      display: grid;
      grid-template-columns: repeat(${ZONED_PRODUCT_COLS}, ${ZONED_CARD_WIDTH_MM}mm);
      grid-auto-rows: var(--card-height, 25mm);
      column-gap: ${ZONED_GAP_X_MM}mm;
      row-gap: ${ZONED_GAP_Y_MM}mm;
      align-content: start;
    }
    #product-barcode-a4-print-root .labour-block,
    #product-barcode-a4-print-root .action-block {
      display: flex;
      flex-direction: column;
      gap: 2mm;
    }
    #product-barcode-a4-print-root .action-block {
      margin-top: auto;
    }
    #product-barcode-a4-print-root .labour-stack {
      display: flex;
      flex-direction: column;
      gap: 4.5mm;
    }
    #product-barcode-a4-print-root .labour-stack .label {
      width: 100%;
      height: 26mm;
    }
    #product-barcode-a4-print-root .label {
      width: ${ZONED_CARD_WIDTH_MM}mm;
      height: var(--card-height, 25mm);
      display: flex;
      flex-direction: column;
      border: 1.2px solid #a1a1aa;
      border-radius: 1.8mm;
      background: #fff;
      overflow: hidden;
    }
    #product-barcode-a4-print-root .name-banner {
      width: 100%;
      min-height: 6.5mm;
      max-height: 8.5mm;
      padding: 1mm 2mm;
      background: #f4f4f5;
      border-bottom: 1px solid #d4d4d8;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 1.5mm;
      overflow: hidden;
    }
    #product-barcode-a4-print-root .theme-only { border-color: #d97706; }
    #product-barcode-a4-print-root .theme-only .name-banner {
      background: #fef3c7;
      border-bottom-color: #f59e0b;
    }
    #product-barcode-a4-print-root .theme-firki { border-color: #0284c7; }
    #product-barcode-a4-print-root .theme-firki .name-banner {
      background: #e0f2fe;
      border-bottom-color: #7dd3fc;
    }
    #product-barcode-a4-print-root .theme-bobin { border-color: #059669; }
    #product-barcode-a4-print-root .theme-bobin .name-banner {
      background: #d1fae5;
      border-bottom-color: #6ee7b7;
    }
    #product-barcode-a4-print-root .theme-labour { border: 1.6px solid #27272a; }
    #product-barcode-a4-print-root .theme-labour .name-banner {
      background: #e4e4e7;
      border-bottom: 1.5px solid #27272a;
    }
    #product-barcode-a4-print-root .name {
      font-size: 8.8pt;
      font-weight: 700;
      line-height: 1.15;
      text-align: center;
      color: #09090b;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      word-break: break-word;
    }
    #product-barcode-a4-print-root .badge-labour {
      flex: 0 0 auto;
      padding: 0.25mm 1.2mm;
      border: 1px solid #27272a;
      border-radius: 0.8mm;
      background: #fff;
      font-size: 5.8pt;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      line-height: 1.1;
      color: #09090b;
    }
    #product-barcode-a4-print-root .bars {
      flex: 1;
      min-height: 0;
      width: 100%;
      padding: 1.8mm 3mm;
      background: #fff !important;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    #product-barcode-a4-print-root .bars svg {
      display: block;
      max-width: 100%;
      max-height: 15mm;
      height: 100%;
    }
    #product-barcode-a4-print-root .empty-lines-card {
      width: 100%;
      height: 27mm;
      display: flex;
      flex-direction: column;
      border: 1.8px dashed #b91c1c;
      border-radius: 1.8mm;
      background: #fff;
      overflow: hidden;
    }
    #product-barcode-a4-print-root .empty-lines-banner {
      width: 100%;
      min-height: 7mm;
      padding: 1mm 2.2mm;
      background: #fef2f2;
      border-bottom: 1px solid #fecaca;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 2mm;
    }
    #product-barcode-a4-print-root .empty-lines-title {
      font-size: 8.5pt;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      color: #991b1b;
    }
    #product-barcode-a4-print-root .empty-lines-hint {
      font-size: 7pt;
      font-weight: 600;
      color: #b91c1c;
    }
  `;

  return { body, styles, pageCount: pages.length };
}

// ---------- Layouts 2 & 3: Top-Banner Keypad Grids (Landscape 4x7 & Portrait 3x9) ----------

function renderTopBannerGrid(
  layoutConfig,
  validProducts,
  collectionName,
  { cols, headerHeightMm, headerGapMm, gapXMm, gapYMm, maxCardHeightMm, nameFontPt, maxBarsHeightMm, headerBarcodeMaxWidthMm, headerEmptyCardHeightMm, headerEmptyBarsWidthMm, headerEmptyBarsHeightMm }
) {
  const pages = chunkFlat(validProducts, layoutConfig.perPage);
  const labelCount = validProducts.length;
  const usableW = layoutConfig.pageWidthMm - 6 * 2 - gapXMm * (cols - 1);
  const cellW = Number((usableW / cols).toFixed(2));
  const maxBarcodeWidthMm = cellW - 6;

  const body = pages
    .map((pageProducts, pageIndex) => {
      const rowsNeeded = Math.max(1, Math.ceil(pageProducts.length / cols));
      const usableH = layoutConfig.pageHeightMm - 6 * 2 - headerHeightMm - headerGapMm;
      const availablePerRow = (usableH - gapYMm * (rowsNeeded - 1)) / rowsNeeded;
      const cardHeightMm = Number(Math.min(maxCardHeightMm, availablePerRow).toFixed(2));

      const cards = pageProducts
        .map((item) =>
          topBannerCardMarkup(item, maxBarcodeWidthMm, {
            candidates: STANDARD_CARD_CANDIDATES,
          })
        )
        .join("");

      return `<section class="page" data-labels="${pageProducts.length}" style="--card-height: ${cardHeightMm}mm;">
        ${standardHeaderMarkup({
          collectionName,
          labelCount,
          pageIndex,
          pageCount: pages.length,
          maxHeaderBarcodeWidthMm: headerBarcodeMaxWidthMm,
          dashedEmptyLines: true,
        })}
        <div class="grid">${cards}</div>
      </section>`;
    })
    .join("");

  const styles = `
    ${sharedPageShellStyles(layoutConfig, { paddingMm: 6, headerHeightMm, headerGapMm })}
    ${headerEmptyLinesStyles({
      cardHeightMm: headerEmptyCardHeightMm,
      barsWidthMm: headerEmptyBarsWidthMm,
      barsHeightMm: headerEmptyBarsHeightMm,
    })}
    #product-barcode-a4-print-root .grid {
      display: grid;
      grid-template-columns: repeat(${cols}, ${cellW}mm);
      grid-auto-rows: var(--card-height, 25mm);
      column-gap: ${gapXMm}mm;
      row-gap: ${gapYMm}mm;
      align-content: start;
    }
    #product-barcode-a4-print-root .label {
      width: ${cellW}mm;
      height: var(--card-height, 25mm);
      display: flex;
      flex-direction: column;
      border: 1.2px solid #a1a1aa;
      border-radius: 1.8mm;
      background: #fff;
      overflow: hidden;
    }
    #product-barcode-a4-print-root .label-labour {
      border: 1.6px solid #27272a;
    }
    #product-barcode-a4-print-root .name-banner {
      width: 100%;
      min-height: 6.5mm;
      max-height: 9mm;
      padding: 1mm 2.2mm;
      background: #f4f4f5;
      border-bottom: 1px solid #d4d4d8;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 1.5mm;
      overflow: hidden;
    }
    #product-barcode-a4-print-root .label-labour .name-banner {
      background: #e4e4e7;
      border-bottom: 1.5px solid #27272a;
    }
    #product-barcode-a4-print-root .name {
      font-size: ${nameFontPt}pt;
      font-weight: 700;
      line-height: 1.15;
      text-align: center;
      color: #09090b;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      word-break: break-word;
    }
    #product-barcode-a4-print-root .badge-labour {
      flex: 0 0 auto;
      padding: 0.25mm 1.2mm;
      border: 1px solid #27272a;
      border-radius: 0.8mm;
      background: #fff;
      font-size: 5.8pt;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      line-height: 1.1;
      color: #09090b;
    }
    #product-barcode-a4-print-root .bars {
      flex: 1;
      min-height: 0;
      width: 100%;
      padding: 2mm 3mm;
      background: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    #product-barcode-a4-print-root .bars svg {
      display: block;
      max-width: 100%;
      max-height: ${maxBarsHeightMm}mm;
      height: 100%;
    }
  `;

  return { body, styles, pageCount: pages.length };
}

// ---------- Layout 4: Portrait 2-Column Scan List ----------

function renderPortrait2ColList(layoutConfig, validProducts, collectionName) {
  const cols = 2;
  const maxRowsPerCol = 15;
  const pages = chunkFlat(validProducts, layoutConfig.perPage);
  const labelCount = validProducts.length;
  const colW = Number(((210 - 14 - 5) / cols).toFixed(2));
  const barcodeBoxWidthMm = 48;
  const maxBarcodeWidthMm = barcodeBoxWidthMm - 4;

  const rowMarkup = (item) => {
    const name = productDisplayName(item);
    const isLabour = isLabourProduct(item);
    const symbol = code128Markup(item.barcode, maxBarcodeWidthMm, LIST_ROW_CANDIDATES);
    const badge = isLabour ? `<span class="badge-labour">Labour</span>` : "";

    return `<div class="label" data-barcode="${escapeHtml(item.barcode)}" data-product-name="${escapeHtml(name)}"${isLabour ? ' data-is-labour="true"' : ""}>
      <div class="name-wrap">
        <div class="name">${escapeHtml(name)}</div>
        ${badge}
      </div>
      <div class="bars">${symbol}</div>
    </div>`;
  };

  const body = pages
    .map((pageProducts, pageIndex) => {
      const leftCount = Math.ceil(pageProducts.length / cols);
      const leftColumn = pageProducts.slice(0, leftCount);
      const rightColumn = pageProducts.slice(leftCount);

      const usableH = 297 - 14 - 18 - 3;
      const rowHeightMm =
        leftCount >= maxRowsPerCol
          ? 17
          : Math.min(22, Math.floor(usableH / Math.max(1, leftCount)));

      const leftRows = leftColumn.map(rowMarkup).join("");
      const rightRows = rightColumn.map(rowMarkup).join("");

      return `<section class="page" data-labels="${pageProducts.length}" style="--row-height: ${rowHeightMm}mm;">
        ${standardHeaderMarkup({
          collectionName,
          labelCount,
          pageIndex,
          pageCount: pages.length,
          maxHeaderBarcodeWidthMm: 40,
          dashedEmptyLines: false,
        })}
        <div class="columns">
          <div class="column">${leftRows}</div>
          ${rightRows ? `<div class="column">${rightRows}</div>` : ""}
        </div>
      </section>`;
    })
    .join("");

  const styles = `
    ${sharedPageShellStyles(layoutConfig, { paddingMm: 7, headerHeightMm: 18, headerGapMm: 3 })}
    ${headerEmptyLinesStyles({ cardHeightMm: 14.5, barsWidthMm: 42, barsHeightMm: 11 })}
    #product-barcode-a4-print-root .sheet-header {
      padding-bottom: 2mm;
    }
    #product-barcode-a4-print-root .columns {
      display: flex;
      align-items: flex-start;
      gap: 5mm;
      width: 100%;
    }
    #product-barcode-a4-print-root .column {
      width: ${colW}mm;
      flex: 0 0 ${colW}mm;
      border: 1px solid #d4d4d8;
      border-radius: 1.5mm;
      overflow: hidden;
      background: #fff;
    }
    #product-barcode-a4-print-root .label {
      width: 100%;
      height: var(--row-height, 17mm);
      display: flex;
      align-items: stretch;
      border-bottom: 1px solid #e4e4e7;
      background: #fff;
      overflow: hidden;
    }
    #product-barcode-a4-print-root .label:nth-child(even) {
      background: #f4f4f5;
    }
    #product-barcode-a4-print-root .label:last-child {
      border-bottom: 0;
    }
    #product-barcode-a4-print-root .name-wrap {
      flex: 1;
      min-width: 0;
      padding: 1mm 2.2mm 1mm 2.8mm;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: flex-start;
      gap: 0.7mm;
    }
    #product-barcode-a4-print-root .name {
      width: 100%;
      font-size: 9.5pt;
      font-weight: 600;
      line-height: 1.15;
      color: #09090b;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      word-break: break-word;
    }
    #product-barcode-a4-print-root .badge-labour {
      display: inline-block;
      padding: 0.3mm 1.3mm;
      border: 0.75px solid #a1a1aa;
      border-radius: 0.8mm;
      background: #e4e4e7;
      font-size: 6.2pt;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      line-height: 1.1;
      color: #27272a;
    }
    #product-barcode-a4-print-root .bars {
      width: ${barcodeBoxWidthMm}mm;
      flex: 0 0 ${barcodeBoxWidthMm}mm;
      height: 100%;
      padding: 2.5mm 2mm;
      border-left: 1px solid #e4e4e7;
      background: #fff !important;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    #product-barcode-a4-print-root .bars svg {
      display: block;
      max-width: 100%;
      height: 100%;
    }
  `;

  return { body, styles, pageCount: pages.length };
}

export function buildProductBarcodeA4SheetDocument({
  products,
  collectionName = "",
  layout = DEFAULT_A4_SHEET_LAYOUT,
}) {
  const layoutId = normalizeA4SheetLayout(layout);
  const layoutConfig = A4_SHEET_LAYOUTS[layoutId];
  const validProducts = (products ?? []).filter((p) => p?.barcode);
  const trimmedCollection = String(collectionName ?? "").trim();

  let rendered;
  switch (layoutId) {
    case "landscape-4x7":
      rendered = renderTopBannerGrid(layoutConfig, validProducts, trimmedCollection, {
        cols: 4,
        headerHeightMm: 15,
        headerGapMm: 3.5,
        gapXMm: 5,
        gapYMm: 3.5,
        maxCardHeightMm: 30,
        nameFontPt: 8.8,
        maxBarsHeightMm: 15,
        headerBarcodeMaxWidthMm: 44,
        headerEmptyCardHeightMm: 12.5,
        headerEmptyBarsWidthMm: 46,
        headerEmptyBarsHeightMm: 10,
      });
      break;
    case "portrait-3x9-top-banner":
      rendered = renderTopBannerGrid(layoutConfig, validProducts, trimmedCollection, {
        cols: 3,
        headerHeightMm: 16,
        headerGapMm: 4,
        gapXMm: 5,
        gapYMm: 4,
        maxCardHeightMm: 34,
        nameFontPt: 9,
        maxBarsHeightMm: 16,
        headerBarcodeMaxWidthMm: 40,
        headerEmptyCardHeightMm: 13.5,
        headerEmptyBarsWidthMm: 42,
        headerEmptyBarsHeightMm: 10.5,
      });
      break;
    case "portrait-2col-list":
      rendered = renderPortrait2ColList(layoutConfig, validProducts, trimmedCollection);
      break;
    case "zoned-counter-mat":
    default:
      rendered = renderZonedCounterMat(layoutConfig, validProducts, trimmedCollection);
      break;
  }

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(trimmedCollection ? `${trimmedCollection} · Product barcodes` : "Product barcodes")}</title>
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
    ${rendered.styles}
  </style>
</head>
<body data-page-size="A4" data-orientation="${layoutConfig.orientation}" data-layout="${layoutConfig.dataLayout}" data-layout-id="${layoutConfig.id}" data-barcodes-per-page="${layoutConfig.perPage}" data-label-count="${validProducts.length}" data-page-count="${rendered.pageCount}" data-has-empty-lines="true" data-symbology="code128">
  <div id="product-barcode-a4-print-root">${rendered.body}</div>
</body>
</html>`;
}

export function printProductBarcodeA4Sheet({
  products,
  collectionName = "",
  layout = DEFAULT_A4_SHEET_LAYOUT,
}) {
  const layoutId = normalizeA4SheetLayout(layout);
  const layoutConfig = A4_SHEET_LAYOUTS[layoutId];
  const html = buildProductBarcodeA4SheetDocument({
    products,
    collectionName,
    layout: layoutId,
  });
  document.getElementById("product-barcode-a4-print")?.remove();

  const iframe = document.createElement("iframe");
  iframe.id = "product-barcode-a4-print";
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.left = "0";
  iframe.style.top = "0";
  iframe.style.width = `${layoutConfig.pageWidthMm}mm`;
  iframe.style.height = `${layoutConfig.pageHeightMm}mm`;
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
