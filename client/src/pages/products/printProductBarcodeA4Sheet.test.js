import { describe, expect, it } from "vitest";
import { EMPTY_LINES_BARCODE, EMPTY_LINES_LABEL } from "@/lib/emptyLinesBarcode";
import {
  A4_SHEET_LAYOUTS,
  buildProductBarcodeA4SheetDocument,
  chunkProductsForA4Pages,
  normalizeA4SheetLayout,
} from "./printProductBarcodeA4Sheet";

function sampleProduct(index, { name, isLabour = false } = {}) {
  return {
    product_name: name ?? `Product ${index}`,
    barcode: `BC${String(index).padStart(6, "0")}`,
    is_labour: isLabour,
  };
}

describe("chunkProductsForA4Pages", () => {
  it("chunks according to each layout's page capacity", () => {
    const products28 = Array.from({ length: 28 }, (_, i) => sampleProduct(i + 1));
    expect(chunkProductsForA4Pages(products28, "landscape-4x7")).toHaveLength(1);
    expect(chunkProductsForA4Pages(products28, "portrait-3x9-top-banner")).toHaveLength(2);
    expect(chunkProductsForA4Pages(products28, "portrait-2col-list")).toHaveLength(1);

    const products31 = Array.from({ length: 31 }, (_, i) => sampleProduct(i + 1));
    const listPages = chunkProductsForA4Pages(products31, "portrait-2col-list");
    expect(listPages).toHaveLength(2);
    expect(listPages[0]).toHaveLength(30);
    expect(listPages[1]).toHaveLength(1);
  });

  it("maps legacy portrait-3x9-bottom-label to portrait-3x9-top-banner", () => {
    expect(normalizeA4SheetLayout("portrait-3x9-bottom-label")).toBe("portrait-3x9-top-banner");
  });

  it("separates regular and labour items per page in zoned-counter-mat", () => {
    const products = [
      ...Array.from({ length: 18 }, (_, i) => sampleProduct(i + 1)),
      ...Array.from({ length: 3 }, (_, i) => sampleProduct(19 + i, { isLabour: true })),
    ];
    expect(chunkProductsForA4Pages(products, "zoned-counter-mat")).toHaveLength(1);

    const overflow = Array.from({ length: 22 }, (_, i) => sampleProduct(i + 1));
    const pages = chunkProductsForA4Pages(overflow, "zoned-counter-mat");
    expect(pages).toHaveLength(2);
    expect(pages[0]).toHaveLength(21);
    expect(pages[1]).toHaveLength(1);
  });
});

describe("buildProductBarcodeA4SheetDocument", () => {
  it("renders zoned-counter-mat with FIRKEE and FIRKI blue themes, light B&W-friendly Labour cards, Empty lines, and >= 6.35mm quiet zones", () => {
    const products = [
      sampleProduct(1, { name: "ONLY FIRKI 1000" }),
      sampleProduct(2, { name: "16/900 JAKKASH READY FIRKEE 16" }),
      sampleProduct(3, { name: "9/250 RED JAKKASH REDY FIRKI" }),
      sampleProduct(4, { name: "9/900 BOBIN" }),
      sampleProduct(5, { name: "LABOUR 900 MTR RIL", isLabour: true }),
    ];

    const html = buildProductBarcodeA4SheetDocument({
      products,
      collectionName: "Default",
      layout: "zoned-counter-mat",
    });
    const doc = new DOMParser().parseFromString(html, "text/html");

    expect(html).toContain("@page { size: A4 landscape; margin: 0; }");
    expect(html).not.toContain(".theme-labour .name-banner {\n      background: #18181b;");
    expect(html).toContain("background: #e4e4e7;");
    expect(doc.body.dataset.layoutId).toBe("zoned-counter-mat");
    expect(doc.body.dataset.orientation).toBe("landscape");
    expect(doc.body.dataset.pageCount).toBe("1");

    const productCards = doc.querySelectorAll(".products-zone .label");
    expect(productCards).toHaveLength(4);
    expect(productCards[0].classList.contains("theme-only")).toBe(true);
    expect(productCards[1].classList.contains("theme-firki")).toBe(true);
    expect(productCards[2].classList.contains("theme-firki")).toBe(true);
    expect(productCards[3].classList.contains("theme-bobin")).toBe(true);

    const labourCards = doc.querySelectorAll(".side-zone .label-labour");
    expect(labourCards).toHaveLength(1);

    const emptyLinesCard = doc.querySelector(".side-zone .empty-lines-card");
    expect(emptyLinesCard?.dataset.barcode).toBe(EMPTY_LINES_BARCODE);
    expect(emptyLinesCard?.textContent).toContain(EMPTY_LINES_LABEL);

    for (const svg of doc.querySelectorAll("svg")) {
      expect(Number(svg.dataset.quietZoneMm)).toBeGreaterThanOrEqual(6.35);
    }
  });

  it("renders landscape-4x7 with 28 cards per landscape page and top banners", () => {
    const products = Array.from({ length: 21 }, (_, i) =>
      sampleProduct(i + 1, { isLabour: i === 20 })
    );
    const html = buildProductBarcodeA4SheetDocument({
      products,
      collectionName: "Default",
      layout: "landscape-4x7",
    });
    const doc = new DOMParser().parseFromString(html, "text/html");

    expect(html).toContain("@page { size: A4 landscape; margin: 0; }");
    expect(doc.body.dataset.layoutId).toBe("landscape-4x7");
    expect(doc.body.dataset.layout).toBe("4x7-landscape");
    expect(doc.body.dataset.barcodesPerPage).toBe(String(A4_SHEET_LAYOUTS["landscape-4x7"].perPage));
    expect(doc.body.dataset.pageCount).toBe("1");
    expect(doc.querySelector("section.page")?.style.getPropertyValue("--card-height")).toBe("27mm");
    expect(doc.querySelectorAll(".label")).toHaveLength(21);
    expect(doc.querySelector(".empty-lines-card")?.dataset.barcode).toBe(EMPTY_LINES_BARCODE);
  });

  it("renders portrait-3x9-top-banner with 27 cards per portrait page", () => {
    const products = Array.from({ length: 21 }, (_, i) =>
      sampleProduct(i + 1, { isLabour: i === 20 })
    );
    const html = buildProductBarcodeA4SheetDocument({
      products,
      collectionName: "Default",
      layout: "portrait-3x9-top-banner",
    });
    const doc = new DOMParser().parseFromString(html, "text/html");

    expect(html).toContain("@page { size: A4; margin: 0; }");
    expect(doc.body.dataset.layoutId).toBe("portrait-3x9-top-banner");
    expect(doc.body.dataset.layout).toBe("3col-keypad");
    expect(doc.body.dataset.pageCount).toBe("1");
    expect(doc.querySelector("section.page")?.style.getPropertyValue("--card-height")).toBe("34mm");
    expect(doc.querySelectorAll(".label")).toHaveLength(21);
  });

  it("renders portrait-2col-list with 30 per page in column-first order", () => {
    const products = Array.from({ length: 21 }, (_, i) =>
      sampleProduct(i + 1, { isLabour: i === 20 })
    );
    const html = buildProductBarcodeA4SheetDocument({
      products,
      collectionName: "Default",
      layout: "portrait-2col-list",
    });
    const doc = new DOMParser().parseFromString(html, "text/html");

    expect(html).toContain("@page { size: A4; margin: 0; }");
    expect(doc.body.dataset.layoutId).toBe("portrait-2col-list");
    expect(doc.body.dataset.layout).toBe("2-col-list");
    expect(doc.body.dataset.barcodesPerPage).toBe("30");
    const columns = doc.querySelectorAll(".column");
    expect(columns).toHaveLength(2);
    expect(columns[0].querySelectorAll(".label")).toHaveLength(11);
    expect(columns[1].querySelectorAll(".label")).toHaveLength(10);
    expect(columns[1].querySelectorAll(".label")[0].dataset.productName).toBe("Product 12");
  });
});
