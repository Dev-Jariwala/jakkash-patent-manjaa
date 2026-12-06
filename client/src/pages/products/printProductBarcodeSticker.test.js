import { describe, expect, it } from "vitest";
import {
  buildProductBarcodeStickerDocument,
  resolvePrintConfig,
  stickerCountOrNull,
  stickerHeightOrNull,
} from "./printProductBarcodeSticker";

describe("stickerCountOrNull", () => {
  it("accepts positive integers and rejects zero, negatives, and decimals", () => {
    expect(stickerCountOrNull("1")).toBe(1);
    expect(stickerCountOrNull(" 12 ")).toBe(12);
    expect(stickerCountOrNull("0")).toBeNull();
    expect(stickerCountOrNull("-2")).toBeNull();
    expect(stickerCountOrNull("1.5")).toBeNull();
    expect(stickerCountOrNull("")).toBeNull();
  });
});

describe("stickerHeightOrNull", () => {
  it("accepts heights within 15 to 150 mm and rejects out-of-range inputs", () => {
    expect(stickerHeightOrNull("25")).toBe(25);
    expect(stickerHeightOrNull("25.4")).toBe(25.4);
    expect(stickerHeightOrNull("14.9")).toBeNull();
    expect(stickerHeightOrNull("151")).toBeNull();
    expect(stickerHeightOrNull("abc")).toBeNull();
  });
});

describe("resolvePrintConfig", () => {
  it("blocks 2-up on 80 mm and 58 mm receipt roll profiles", () => {
    expect(resolvePrintConfig({ printerProfile: "receipt-80mm", layout: "2-up" })).toMatchObject({
      printerProfile: "receipt-80mm",
      layout: "1-up",
      pageWidthMm: 80,
      stickerWidthMm: 50,
    });

    expect(resolvePrintConfig({ printerProfile: "receipt-58mm", layout: "2-up" })).toMatchObject({
      printerProfile: "receipt-58mm",
      layout: "1-up",
      pageWidthMm: 58,
      stickerWidthMm: 46,
    });
  });

  it("allows 2-up on the 4-inch label printer profile", () => {
    expect(resolvePrintConfig({ printerProfile: "label-4inch", layout: "2-up" })).toMatchObject({
      printerProfile: "label-4inch",
      layout: "2-up",
      pageWidthMm: 102,
      stickerWidthMm: 50,
    });
  });
});

describe("buildProductBarcodeStickerDocument", () => {
  it("centers a 50x25 mm sticker inside an 80x25 mm portrait page for 80 mm receipt rolls", () => {
    const html = buildProductBarcodeStickerDocument({
      barcode: "AB12CD34",
      productName: "ONLY FIRKI 5000",
      count: 3,
      layout: "2-up",
      printerProfile: "receipt-80mm",
      stickerHeightMm: 25,
    });

    const doc = new DOMParser().parseFromString(html, "text/html");
    const pages = doc.querySelectorAll("section.page");
    const labels = doc.querySelectorAll(".label");
    const svg = doc.querySelector("svg");

    expect(doc.body.dataset.printerProfile).toBe("receipt-80mm");
    expect(doc.body.dataset.layout).toBe("1-up");
    expect(doc.body.dataset.pageWidth).toBe("80mm");
    expect(doc.body.dataset.pageHeight).toBe("25mm");
    expect(doc.body.dataset.stickerWidth).toBe("50mm");
    expect(pages).toHaveLength(3);
    expect(labels).toHaveLength(3);
    expect(svg?.getAttribute("shape-rendering")).toBe("crispEdges");
    expect(html).toContain("@page { size: 80mm 25mm; margin: 0; }");
    expect(html).toContain("width: 80mm;");
    expect(html).toContain("width: 50mm;");
    expect(html).not.toContain("rotate(");
    expect(html).toContain("ONLY FIRKI 5000");
  });

  it("uses 58 mm page width and 46 mm sticker width with custom height on 58 mm rolls", () => {
    const html = buildProductBarcodeStickerDocument({
      barcode: "AB12CD34",
      productName: "ONLY FIRKI 5000",
      count: 1,
      printerProfile: "receipt-58mm",
      stickerHeightMm: 30,
    });

    const doc = new DOMParser().parseFromString(html, "text/html");
    expect(doc.body.dataset.pageWidth).toBe("58mm");
    expect(doc.body.dataset.pageHeight).toBe("30mm");
    expect(doc.body.dataset.stickerWidth).toBe("46mm");
    expect(html).toContain("@page { size: 58mm 30mm; margin: 0; }");
    expect(html).toContain("height: 20mm;");
  });

  it("pairs stickers on 102 mm sheets when 4-inch label printer 2-up is selected", () => {
    const html = buildProductBarcodeStickerDocument({
      barcode: "AB12CD34",
      productName: "ONLY FIRKI 5000",
      count: 3,
      layout: "2-up",
      printerProfile: "label-4inch",
      stickerHeightMm: 25,
    });

    const doc = new DOMParser().parseFromString(html, "text/html");
    const pages = doc.querySelectorAll("section.page");
    expect(doc.body.dataset.layout).toBe("2-up");
    expect(doc.body.dataset.pageWidth).toBe("102mm");
    expect(pages).toHaveLength(2);
    expect(pages[0].className).toContain("sheet-pair");
    expect(pages[0].querySelectorAll(".label")).toHaveLength(2);
    expect(pages[1].className).toContain("sheet-one");
    expect(pages[1].querySelectorAll(".label")).toHaveLength(1);
  });
});
