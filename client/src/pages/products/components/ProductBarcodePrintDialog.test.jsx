import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProductBarcodePrintDialog from "./ProductBarcodePrintDialog";
import { renderWithProviders } from "@/test/renderWithProviders";

const { printProductBarcodeSticker } = vi.hoisted(() => ({
  printProductBarcodeSticker: vi.fn(),
}));

vi.mock("../printProductBarcodeSticker", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    printProductBarcodeSticker,
  };
});

const sampleProduct = {
  product_id: "prod-1",
  product_name: "ONLY FIRKI 5000",
  barcode: "AB12CD34",
};

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

beforeEach(() => {
  const storage = createMemoryStorage();
  Object.defineProperty(window, "localStorage", { configurable: true, value: storage });
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {};
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {};
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
  printProductBarcodeSticker.mockReset();
});

describe("ProductBarcodePrintDialog", () => {
  it("defaults to 80 mm Receipt Roll, disables 2-up with a warning, and prints 80x25 mm", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProductBarcodePrintDialog product={sampleProduct} onClose={vi.fn()} />);

    expect(screen.getByText("ONLY FIRKI 5000")).toBeInTheDocument();
    expect(screen.getByText("AB12CD34")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: /printer profile/i })).toHaveTextContent(
      /80 mm receipt roll/i
    );
    expect(screen.getByLabelText(/sticker height/i)).toHaveValue("25");
    expect(screen.getByRole("radio", { name: /2-up/i })).toBeDisabled();
    expect(screen.getByText(/requires a 4-inch label printer/i)).toBeInTheDocument();
    expect(screen.getByText(/orientation to portrait/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/count/i));
    await user.type(screen.getByLabelText(/count/i), "3");
    await user.click(screen.getByRole("button", { name: /^print$/i }));

    expect(printProductBarcodeSticker).toHaveBeenCalledWith({
      barcode: "AB12CD34",
      productName: "ONLY FIRKI 5000",
      count: 3,
      layout: "1-up",
      printerProfile: "receipt-80mm",
      stickerHeightMm: 25,
    });
  });

  it("persists printer profile and height in localStorage while resetting count per product", async () => {
    const user = userEvent.setup();
    const { rerender } = renderWithProviders(
      <ProductBarcodePrintDialog product={sampleProduct} onClose={vi.fn()} />
    );

    await user.click(screen.getByRole("combobox", { name: /printer profile/i }));
    await user.click(await screen.findByRole("option", { name: /label printer/i }));

    const twoUpRadio = screen.getByRole("radio", { name: /2-up/i });
    expect(twoUpRadio).toBeEnabled();
    await user.click(twoUpRadio);

    await user.clear(screen.getByLabelText(/sticker height/i));
    await user.type(screen.getByLabelText(/sticker height/i), "30");
    await user.clear(screen.getByLabelText(/count/i));
    await user.type(screen.getByLabelText(/count/i), "4");
    await user.click(screen.getByRole("button", { name: /^print$/i }));

    expect(printProductBarcodeSticker).toHaveBeenCalledWith({
      barcode: "AB12CD34",
      productName: "ONLY FIRKI 5000",
      count: 4,
      layout: "2-up",
      printerProfile: "label-4inch",
      stickerHeightMm: 30,
    });

    rerender(
      <ProductBarcodePrintDialog
        product={{ product_id: "prod-2", product_name: "ANOTHER PRODUCT", barcode: "ZZ99YY88" }}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByLabelText(/count/i)).toHaveValue("1");
    expect(screen.getByLabelText(/sticker height/i)).toHaveValue("30");
    expect(screen.getByRole("radio", { name: /2-up/i })).toBeChecked();
  });

  it("validates count and sticker height before printing", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProductBarcodePrintDialog product={sampleProduct} onClose={vi.fn()} />);

    await user.clear(screen.getByLabelText(/sticker height/i));
    await user.type(screen.getByLabelText(/sticker height/i), "5");
    await user.click(screen.getByRole("button", { name: /^print$/i }));

    expect(screen.getByText(/sticker height between 15 and 150 mm/i)).toBeInTheDocument();
    expect(printProductBarcodeSticker).not.toHaveBeenCalled();
  });

  it("supports 80 mm Sticker Roll (die-cut) defaults, pitch, total barcodes, offset, and persistence", async () => {
    const user = userEvent.setup();
    const { rerender } = renderWithProviders(
      <ProductBarcodePrintDialog product={sampleProduct} onClose={vi.fn()} />
    );

    await user.click(screen.getByRole("combobox", { name: /printer profile/i }));
    await user.click(await screen.findByRole("option", { name: /80 mm sticker roll \(die-cut\)/i }));

    expect(screen.getByLabelText(/count \(stickers\)/i)).toHaveValue("1");
    expect(screen.getByLabelText(/sticker width/i)).toHaveValue("75");
    expect(screen.getByLabelText(/sticker height/i)).toHaveValue("49");
    expect(screen.getByLabelText(/gap/i)).toHaveValue("3");
    expect(screen.getByLabelText(/top offset/i)).toHaveValue("0");
    expect(screen.getByRole("radio", { name: /2 per sticker/i })).toBeChecked();
    expect(screen.getAllByText(/52 mm/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/2 \(1 × 2\)/i)).toBeInTheDocument();
    expect(
      screen.getByText(
        /Set driver custom paper size to 80 x 52 mm, Portrait, cut per page, browser scale 100%, margins none\. Align the roll so a gap is at the cutter before printing\./i
      )
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/count \(stickers\)/i));
    await user.type(screen.getByLabelText(/count \(stickers\)/i), "10");
    expect(screen.getByText(/20 \(10 × 2\)/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/top offset/i));
    await user.type(screen.getByLabelText(/top offset/i), "-1.5");
    await user.clear(screen.getByLabelText(/gap/i));
    await user.type(screen.getByLabelText(/gap/i), "4");
    expect(screen.getAllByText(/53 mm/i).length).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByText(/Set driver custom paper size to 80 x 53 mm/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /1 per sticker/i }));
    expect(screen.getByText(/10 \(10 × 1\)/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^print$/i }));

    expect(printProductBarcodeSticker).toHaveBeenCalledWith({
      barcode: "AB12CD34",
      productName: "ONLY FIRKI 5000",
      count: 10,
      printerProfile: "sticker-80mm",
      stickerWidthMm: 75,
      stickerHeightMm: 49,
      gapMm: 4,
      topOffsetMm: -1.5,
      barcodesPerSticker: 1,
    });

    rerender(
      <ProductBarcodePrintDialog
        product={{ product_id: "prod-2", product_name: "ANOTHER PRODUCT", barcode: "ZZ99YY88" }}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByLabelText(/count \(stickers\)/i)).toHaveValue("1");
    expect(screen.getByLabelText(/top offset/i)).toHaveValue("-1.5");
    expect(screen.getByLabelText(/gap/i)).toHaveValue("4");
    expect(screen.getByRole("radio", { name: /1 per sticker/i })).toBeChecked();

    await user.click(screen.getByRole("combobox", { name: /printer profile/i }));
    await user.click(await screen.findByRole("option", { name: /80 mm receipt roll/i }));
    expect(screen.getByLabelText(/sticker height/i)).toHaveValue("25");
  });
});
