import { describe, expect, it } from "vitest";
import {
  BARCODES_PER_A4_PAGE,
  buildProductBarcodeA4SheetDocument,
  chunkProductsForA4Pages,
} from "./printProductBarcodeA4Sheet";

function sampleProduct(index) {
  return {
    product_name: `Product ${index}`,
    barcode: `BC${String(index).padStart(6, "0")}`,
  };
}

describe("chunkProductsForA4Pages", () => {
  it("splits products into pages of ten", () => {
    const products = Array.from({ length: 11 }, (_, i) => sampleProduct(i + 1));
    const pages = chunkProductsForA4Pages(products);
    expect(pages).toHaveLength(2);
    expect(pages[0]).toHaveLength(10);
    expect(pages[1]).toHaveLength(1);
  });
});

describe("buildProductBarcodeA4SheetDocument", () => {
  it("renders one A4 page with ten labels when there are ten products", () => {
    const products = Array.from({ length: 10 }, (_, i) => sampleProduct(i + 1));
    const html = buildProductBarcodeA4SheetDocument({ products });
    const doc = new DOMParser().parseFromString(html, "text/html");

    expect(html).toContain("@page { size: A4; margin: 0; }");
    expect(doc.body.dataset.pageSize).toBe("A4");
    expect(doc.body.dataset.barcodesPerPage).toBe(String(BARCODES_PER_A4_PAGE));
    expect(doc.body.dataset.labelCount).toBe("10");
    expect(doc.body.dataset.pageCount).toBe("1");

    const pages = doc.querySelectorAll("section.page");
    expect(pages).toHaveLength(1);
    expect(pages[0].querySelectorAll(".label:not(.label-empty)")).toHaveLength(10);
    expect(doc.querySelectorAll("svg").length).toBeGreaterThan(0);
    expect(html).toContain("Product 1");
    expect(html).toContain('data-barcode="BC000001"');
  });

  it("renders two pages with one filled label on the second when there are eleven products", () => {
    const products = Array.from({ length: 11 }, (_, i) => sampleProduct(i + 1));
    const html = buildProductBarcodeA4SheetDocument({ products });
    const doc = new DOMParser().parseFromString(html, "text/html");

    expect(doc.body.dataset.pageCount).toBe("2");
    const pages = doc.querySelectorAll("section.page");
    expect(pages).toHaveLength(2);
    expect(pages[0].querySelectorAll(".label:not(.label-empty)")).toHaveLength(10);
    expect(pages[1].querySelectorAll(".label:not(.label-empty)")).toHaveLength(1);
    expect(pages[1].querySelectorAll(".label")).toHaveLength(10);
  });
});