import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProductsTable from "./ProductsTable";
import { renderWithProviders } from "@/test/renderWithProviders";

const { getProductsByCollectionId, toastSuccess, toastError } = vi.hoisted(() => ({
  getProductsByCollectionId: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/services/products", () => ({ getProductsByCollectionId }));
vi.mock("react-toastify", () => ({
  toast: { success: toastSuccess, error: toastError },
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
  localStorage.setItem("activeCollection", JSON.stringify("col-1"));
  getProductsByCollectionId.mockReset();
  toastSuccess.mockReset();
  toastError.mockReset();
  getProductsByCollectionId.mockResolvedValue({
    data: {
      totalProducts: 3,
      products: [
        {
          product_id: "p1",
          sr_no: 1,
          product_name: "ONLY FIRKI 5000",
          retail_price: 500,
          wholesale_price: 450,
          stock_in_hand: 10,
          total_stock: 10,
          is_labour: false,
          is_active: true,
          barcode: "AB12CD34",
        },
        {
          product_id: "p2",
          sr_no: 2,
          product_name: "NO CODE ITEM",
          retail_price: 100,
          wholesale_price: 90,
          stock_in_hand: 5,
          total_stock: 5,
          is_labour: false,
          is_active: true,
          barcode: null,
        },
        {
          product_id: "p3",
          sr_no: 3,
          product_name: "LABOUR CHARGE",
          retail_price: 50,
          wholesale_price: 50,
          stock_in_hand: 0,
          total_stock: 0,
          is_labour: true,
          is_active: true,
          barcode: null,
        },
      ],
    },
  });
});

describe("ProductsTable barcode actions", () => {
  it("shows Copy barcode only for non-labour products with a barcode and copies it to clipboard", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      writable: true,
      value: { writeText },
    });
    renderWithProviders(<ProductsTable />, { route: "/products" });

    const copyButtons = await screen.findAllByRole("button", { name: "Copy barcode" });
    const printButtons = screen.getAllByRole("button", { name: "Print barcode" });

    expect(printButtons).toHaveLength(2);
    expect(copyButtons).toHaveLength(1);

    await user.click(copyButtons[0]);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("AB12CD34");
    });
    expect(toastSuccess).toHaveBeenCalledWith("Copied barcode AB12CD34");
  });
});
