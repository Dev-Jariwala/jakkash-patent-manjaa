import JsBarcode from "jsbarcode";

const LABEL_WIDTH = "50mm";
const LABEL_HEIGHT = "25mm";
const LABEL_GAP = "2mm";
const PAIR_WIDTH = "102mm";

const PAGE_SIZE = {
  "1-up": { width: LABEL_WIDTH, height: LABEL_HEIGHT },
  "2-up": { width: PAIR_WIDTH, height: LABEL_HEIGHT },
};

export function stickerCountOrNull(raw) {
  const text = String(raw ?? "").trim();
  if (!/^[1-9]\d*$/.test(text)) {
    return null;
  }
  const count = Number(text);
  return Number.isSafeInteger(count) ? count : null;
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

function sharedLabelStyles() {
  return `
    .bars {
      width: 100%;
      height: 15mm;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .bars svg {
      display: block;
      width: 100%;
      height: 100%;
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

function oneUpStyles() {
  const page = PAGE_SIZE["1-up"];
  return `
    @page { size: ${page.width} ${page.height}; margin: 0; }
    .label {
      width: ${LABEL_WIDTH};
      height: ${LABEL_HEIGHT};
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.6mm;
      padding: 1.5mm 2.5mm 1mm;
      background: #fff;
      overflow: hidden;
      break-inside: avoid;
      page-break-inside: avoid;
      break-after: page;
      page-break-after: always;
    }
    .label:last-child {
      break-after: auto;
      page-break-after: auto;
    }
    ${sharedLabelStyles()}
  `;
}

function twoUpStyles() {
  const page = PAGE_SIZE["2-up"];
  return `
    @page { size: ${page.width} ${page.height}; margin: 0; }
    @page one-label { size: ${LABEL_WIDTH} ${LABEL_HEIGHT}; margin: 0; }
    .page {
      width: ${PAIR_WIDTH};
      height: ${LABEL_HEIGHT};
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
      border-spacing: ${LABEL_GAP} 0;
    }
    .sheet-one {
      display: block;
      width: ${LABEL_WIDTH};
      page: one-label;
    }
    .sheet-pair .label {
      display: table-cell;
      vertical-align: middle;
    }
    .label {
      width: ${LABEL_WIDTH};
      height: ${LABEL_HEIGHT};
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
    ${sharedLabelStyles()}
  `;
}

export function buildProductBarcodeStickerDocument({ barcode, productName, count, layout }) {
  const resolvedLayout = layout === "2-up" ? "2-up" : "1-up";
  const page = PAGE_SIZE[resolvedLayout];
  const symbol = code128Markup(barcode);
  const safeName = escapeHtml(productName);
  const pages = labelPages(count, resolvedLayout);
  const body =
    resolvedLayout === "1-up"
      ? pages.map(() => labelMarkup(barcode, productName, symbol)).join("")
      : pages
          .map((labelsOnPage) => {
            const labels = Array.from({ length: labelsOnPage }, () =>
              labelMarkup(barcode, productName, symbol)
            ).join("");
            const sheet = labelsOnPage === 1 ? "sheet-one" : "sheet-pair";
            return `<section class="page ${sheet}" data-labels="${labelsOnPage}">${labels}</section>`;
          })
          .join("");
  const styles = resolvedLayout === "1-up" ? oneUpStyles() : twoUpStyles();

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
<body data-layout="${resolvedLayout}" data-page-width="${page.width}" data-page-height="${page.height}" data-count="${count}" data-symbology="code128">
  ${body}
</body>
</html>`;
}

export function printProductBarcodeSticker({ barcode, productName, count, layout }) {
  const html = buildProductBarcodeStickerDocument({ barcode, productName, count, layout });
  document.getElementById("product-barcode-print")?.remove();

  const page = PAGE_SIZE[layout] ?? PAGE_SIZE["1-up"];
  const iframe = document.createElement("iframe");
  iframe.id = "product-barcode-print";
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.left = "0";
  iframe.style.top = "0";
  iframe.style.width = page.width;
  iframe.style.height = page.height;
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
