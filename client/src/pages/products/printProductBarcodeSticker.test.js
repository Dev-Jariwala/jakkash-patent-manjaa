import { describe, expect, it } from "vitest";
import {
  barcodesPerStickerOrNull,
  buildProductBarcodeStickerDocument,
  computeDieCutPitchMm,
  resolvePrintConfig,
  stickerCountOrNull,
  stickerGapOrNull,
  stickerHeightOrNull,
  stickerTopOffsetOrNull,
  stickerWidthOrNull,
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

describe("die-cut sticker validators", () => {
  it("validates width, gap, negative/positive top offset, barcodes per sticker, and pitch", () => {
    expect(stickerWidthOrNull("75")).toBe(75);
    expect(stickerWidthOrNull("19")).toBeNull();
    expect(stickerWidthOrNull("81")).toBeNull();

    expect(stickerGapOrNull("3")).toBe(3);
    expect(stickerGapOrNull("0")).toBe(0);
    expect(stickerGapOrNull("-1")).toBeNull();
    expect(stickerGapOrNull("31")).toBeNull();

    expect(stickerTopOffsetOrNull("-2.5")).toBe(-2.5);
    expect(stickerTopOffsetOrNull("0")).toBe(0);
    expect(stickerTopOffsetOrNull("-0")).toBe(0);
    expect(stickerTopOffsetOrNull("4")).toBe(4);
    expect(stickerTopOffsetOrNull("-21")).toBeNull();
    expect(stickerTopOffsetOrNull("21")).toBeNull();

    expect(barcodesPerStickerOrNull("1")).toBe(1);
    expect(barcodesPerStickerOrNull("2")).toBe(2);
    expect(barcodesPerStickerOrNull("3")).toBeNull();

    expect(computeDieCutPitchMm(49, 3)).toBe(52);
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

  it("resolves 80 mm Sticker Roll (die-cut) defaults and pitch = height + gap", () => {
    expect(resolvePrintConfig({ printerProfile: "sticker-80mm" })).toMatchObject({
      printerProfile: "sticker-80mm",
      layout: "1-up",
      pageWidthMm: 80,
      pageHeightMm: 52,
      stickerWidthMm: 75,
      stickerHeightMm: 49,
      gapMm: 3,
      pitchMm: 52,
      topOffsetMm: 0,
      barcodesPerSticker: 2,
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
    expect(svg?.getAttribute("shape-rendering")).toBeNull();
    expect(["2", "3"]).toContain(svg?.getAttribute("data-module-dots"));
    expect(html).toContain("@page { size: 80mm 25mm; margin: 0; }");
    expect(html).toContain("#product-barcode-print-root .page");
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

  it("emits 10 die-cut 80x52 mm pages with 2 stacked barcodes per sticker and whole-dot sizing", () => {
    const html = buildProductBarcodeStickerDocument({
      barcode: "AB12CD34",
      productName: "ONLY FIRKI 5000 EXTRA LONG NAME FOR ELLIPSIS",
      count: 10,
      printerProfile: "sticker-80mm",
      stickerWidthMm: 75,
      stickerHeightMm: 49,
      gapMm: 3,
      topOffsetMm: -1.5,
      barcodesPerSticker: 2,
    });

    const doc = new DOMParser().parseFromString(html, "text/html");
    const pages = doc.querySelectorAll("section.page.sticker-page");
    const stickers = doc.querySelectorAll(".sticker");
    const labels = doc.querySelectorAll(".label");
    const svg = doc.querySelector("svg");

    expect(doc.body.dataset.printerProfile).toBe("sticker-80mm");
    expect(doc.body.dataset.pageWidth).toBe("80mm");
    expect(doc.body.dataset.pageHeight).toBe("52mm");
    expect(doc.body.dataset.stickerWidth).toBe("75mm");
    expect(doc.body.dataset.stickerHeight).toBe("49mm");
    expect(doc.body.dataset.gap).toBe("3mm");
    expect(doc.body.dataset.pitch).toBe("52mm");
    expect(doc.body.dataset.topOffset).toBe("-1.5mm");
    expect(doc.body.dataset.barcodesPerSticker).toBe("2");
    expect(doc.body.dataset.count).toBe("10");
    expect(doc.body.dataset.totalBarcodes).toBe("20");

    expect(pages).toHaveLength(10);
    expect(stickers).toHaveLength(10);
    expect(labels).toHaveLength(20);
    expect(labels[0].getAttribute("data-barcode")).toBe("AB12CD34");

    expect(svg?.getAttribute("shape-rendering")).toBeNull();
    expect(svg?.getAttribute("data-module-dots")).toBe("3");
    expect(Number(svg?.getAttribute("data-quiet-zone-mm"))).toBeGreaterThanOrEqual(2);
    expect(Number(svg?.getAttribute("data-physical-width-mm"))).toBeLessThanOrEqual(68);
    expect(svg?.style.width).toBe(`${svg?.getAttribute("data-physical-width-mm")}mm`);

    expect(html).toContain("@page { size: 80mm 52mm; margin: 0; }");
    expect(html).toContain("top: -1.5mm;");
    expect(html).toContain("gap: 1mm;");
    expect(html).toContain("height: 24mm;");
    expect(html).toContain("height: 15mm;");
    expect(html).toContain("font-size: 9.5pt;");
    expect(html).toContain("text-overflow: ellipsis;");
    expect(html).not.toContain("rotate(");
    expect(html).not.toContain("transform:");
  });

  it("emits 1 large barcode per die-cut sticker when barcodesPerSticker is 1", () => {
    const html = buildProductBarcodeStickerDocument({
      barcode: "AB12CD34",
      productName: "ONLY FIRKI 5000",
      count: 4,
      printerProfile: "sticker-80mm",
      stickerWidthMm: 75,
      stickerHeightMm: 49,
      gapMm: 3,
      topOffsetMm: 2,
      barcodesPerSticker: 1,
    });

    const doc = new DOMParser().parseFromString(html, "text/html");
    const pages = doc.querySelectorAll("section.page.sticker-page");
    const labels = doc.querySelectorAll(".label");

    expect(pages).toHaveLength(4);
    expect(labels).toHaveLength(4);
    expect(doc.body.dataset.totalBarcodes).toBe("4");
    expect(html).toContain("height: 28mm;");
    expect(html).toContain("font-size: 10pt;");
    expect(html).toContain("top: 2mm;");
  });
});
