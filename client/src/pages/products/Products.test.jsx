import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Products from "./Products";
import { EMPTY_LINES_BARCODE, EMPTY_LINES_LABEL } from "@/lib/emptyLinesBarcode";
import { renderWithProviders } from "@/test/renderWithProviders";

const { getProductsByCollectionId, printProductBarcodeSticker } = vi.hoisted(() => ({
  getProductsByCollectionId: vi.fn(),
  printProductBarcodeSticker: vi.fn(),
}));

vi.mock("@/services/products", () => ({ getProductsByCollectionId }));

vi.mock("./printProductBarcodeSticker", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    printProductBarcodeSticker,
  };
});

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
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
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
  localStorage.setItem("activeCollection", JSON.stringify("col-1"));
  getProductsByCollectionId.mockResolvedValue({
    data: { totalProducts: 0, products: [] },
  });
});

describe("Products page", () => {
  it("opens the barcode print dialog for the empty lines barcode", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Products />, { route: "/products" });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Print empty lines barcode/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Print empty lines barcode/i }));

    await waitFor(() => {
      expect(screen.getByRole("dialog", { name: /Print barcode/i })).toBeInTheDocument();
    });
    expect(screen.getByText(EMPTY_LINES_LABEL)).toBeInTheDocument();
    expect(screen.getByText(EMPTY_LINES_BARCODE)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^print$/i }));

    expect(printProductBarcodeSticker).toHaveBeenCalledWith(
      expect.objectContaining({
        barcode: EMPTY_LINES_BARCODE,
        productName: EMPTY_LINES_LABEL,
      })
    );
  });
});