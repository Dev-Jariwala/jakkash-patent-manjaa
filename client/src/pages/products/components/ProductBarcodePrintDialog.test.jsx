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
});
