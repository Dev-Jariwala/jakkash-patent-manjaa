import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Products from "./Products";
import { EMPTY_LINES_BARCODE, EMPTY_LINES_LABEL } from "@/lib/emptyLinesBarcode";
import { renderWithProviders } from "@/test/renderWithProviders";

const {
  getProductsByCollectionId,
  getActiveProductsInDisplayOrder,
  printProductBarcodeSticker,
  printProductBarcodeA4Sheet,
  toastInfo,
} = vi.hoisted(() => ({
  getProductsByCollectionId: vi.fn(),
  getActiveProductsInDisplayOrder: vi.fn(),
  printProductBarcodeSticker: vi.fn(),
  printProductBarcodeA4Sheet: vi.fn(),
  toastInfo: vi.fn(),
}));

vi.mock("@/services/products", () => ({
  getProductsByCollectionId,
  getActiveProductsInDisplayOrder,
}));

vi.mock("./printProductBarcodeSticker", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    printProductBarcodeSticker,
  };
});

vi.mock("./printProductBarcodeA4Sheet", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    printProductBarcodeA4Sheet,
  };
});

vi.mock("react-toastify", () => ({
  toast: {
    info: toastInfo,
    error: vi.fn(),
    success: vi.fn(),
  },
}));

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
  printProductBarcodeA4Sheet.mockReset();
  getActiveProductsInDisplayOrder.mockReset();
  toastInfo.mockReset();
  localStorage.setItem("activeCollection", JSON.stringify("col-1"));
  getProductsByCollectionId.mockResolvedValue({
    data: { totalProducts: 0, products: [] },
  });
  getActiveProductsInDisplayOrder.mockResolvedValue({ data: { products: [] } });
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

  it("opens the A4 layout dialog and prints active products (including Labour) with the selected layout", async () => {
    const user = userEvent.setup();
    getActiveProductsInDisplayOrder.mockResolvedValue({
      data: {
        products: [
          { product_name: "Firkee", barcode: "AB12CD34", is_labour: false },
          { product_name: "Labour line", barcode: "LB12CD34", is_labour: true },
          { product_name: "No code", barcode: null, is_labour: false },
        ],
      },
    });

    renderWithProviders(<Products />, { route: "/products" });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Print all barcodes/i })).toBeEnabled();
    });

    await user.click(screen.getByRole("button", { name: /Print all barcodes/i }));
    await waitFor(() => {
      expect(screen.getByRole("dialog", { name: /Print all barcodes/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("combobox", { name: /sheet layout/i }));
    await user.click(await screen.findByRole("option", { name: /landscape · 4×7 grid/i }));
    await user.click(screen.getByRole("button", { name: /^print$/i }));

    await waitFor(() => {
      expect(getActiveProductsInDisplayOrder).toHaveBeenCalledWith({ activeCollection: "col-1" });
    });
    expect(printProductBarcodeA4Sheet).toHaveBeenCalledWith({
      products: [
        { product_name: "Firkee", barcode: "AB12CD34", is_labour: false },
        { product_name: "Labour line", barcode: "LB12CD34", is_labour: true },
      ],
      collectionName: "",
      layout: "landscape-4x7",
    });
  });

  it("passes the active collection name when collectionsOptions is cached", async () => {
    const user = userEvent.setup();
    getActiveProductsInDisplayOrder.mockResolvedValue({
      data: {
        products: [{ product_name: "Firkee", barcode: "AB12CD34", is_labour: false }],
      },
    });

    const { queryClient } = renderWithProviders(<Products />, { route: "/products" });
    queryClient.setQueryData(["collectionsOptions"], [
      { value: "col-1", label: "2026 Season" },
    ]);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Print all barcodes/i })).toBeEnabled();
    });

    await user.click(screen.getByRole("button", { name: /Print all barcodes/i }));
    await waitFor(() => {
      expect(screen.getByRole("dialog", { name: /Print all barcodes/i })).toBeInTheDocument();
    });
    expect(screen.getByText("2026 Season")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^print$/i }));

    await waitFor(() => {
      expect(printProductBarcodeA4Sheet).toHaveBeenCalledWith({
        products: [{ product_name: "Firkee", barcode: "AB12CD34", is_labour: false }],
        collectionName: "2026 Season",
        layout: "zoned-counter-mat",
      });
    });
  });

  it("does not print when every active product lacks a barcode", async () => {
    const user = userEvent.setup();
    getActiveProductsInDisplayOrder.mockResolvedValue({
      data: {
        products: [{ product_name: "No code", barcode: null, is_labour: false }],
      },
    });

    renderWithProviders(<Products />, { route: "/products" });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Print all barcodes/i })).toBeEnabled();
    });

    await user.click(screen.getByRole("button", { name: /Print all barcodes/i }));
    await waitFor(() => {
      expect(screen.getByRole("dialog", { name: /Print all barcodes/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole("button", { name: /^print$/i }));

    await waitFor(() => {
      expect(toastInfo).toHaveBeenCalledWith("No active products with a barcode to print.");
    });
    expect(printProductBarcodeA4Sheet).not.toHaveBeenCalled();
  });
});
