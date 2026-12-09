import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProductsTable from "./ProductsTable";
import { renderWithProviders } from "@/test/renderWithProviders";

const {
  getProductsByCollectionId,
  getProductsReport,
  downloadProductsReportCsv,
  toastSuccess,
  toastError,
} = vi.hoisted(() => ({
  getProductsByCollectionId: vi.fn(),
  getProductsReport: vi.fn(),
  downloadProductsReportCsv: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/services/products", () => ({
  getProductsByCollectionId,
  getProductsReport,
}));

vi.mock("./productsReportCsv", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    downloadProductsReportCsv,
  };
});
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
  getProductsReport.mockReset();
  downloadProductsReportCsv.mockReset();
  toastSuccess.mockReset();
  toastError.mockReset();
  getProductsReport.mockResolvedValue({
    data: {
      products: [
        {
          product_name: "Report row",
          wholesale_quantity: 1,
          wholesale_amount: 10,
          retail_quantity: 2,
          retail_amount: 20,
          barcode: "RP12RT34",
        },
      ],
    },
  });
  getProductsByCollectionId.mockResolvedValue({
    data: {
      totalProducts: 4,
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
          barcode: "LB12CD34",
        },
        {
          product_id: "p4",
          sr_no: 4,
          product_name: "OLD LABOUR",
          retail_price: 25,
          wholesale_price: 25,
          stock_in_hand: 0,
          total_stock: 0,
          is_labour: true,
          is_active: false,
          barcode: "1N4CT1VE",
        },
      ],
    },
  });
});

describe("ProductsTable barcode actions", () => {
  it("offers Print barcode on every row and Copy barcode when a code exists, including Labour", async () => {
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

    expect(printButtons).toHaveLength(4);
    expect(copyButtons).toHaveLength(3);

    await user.click(copyButtons[0]);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("AB12CD34");
    });
    expect(toastSuccess).toHaveBeenCalledWith("Copied barcode AB12CD34");

    await user.click(copyButtons[1]);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("LB12CD34");
    });
    expect(toastSuccess).toHaveBeenCalledWith("Copied barcode LB12CD34");
  });
});

describe("ProductsTable CSV report", () => {
  it("downloads the products report CSV when the button is clicked and rows exist", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProductsTable />, { route: "/products" });

    await user.click(await screen.findByRole("button", { name: /CSV Report/i }));

    await waitFor(() => {
      expect(getProductsReport).toHaveBeenCalledWith({ collection_id: "col-1" });
    });
    await waitFor(() => {
      expect(downloadProductsReportCsv).toHaveBeenCalledWith([
        expect.objectContaining({
          product_name: "Report row",
          total_quantity: 3,
          total_amount: 30,
          barcode: "RP12RT34",
        }),
      ]);
    });
  });

  it("does not download a CSV when the report has no rows", async () => {
    getProductsReport.mockResolvedValueOnce({ data: { products: [] } });
    const user = userEvent.setup();
    renderWithProviders(<ProductsTable />, { route: "/products" });

    await user.click(await screen.findByRole("button", { name: /CSV Report/i }));

    await waitFor(() => {
      expect(getProductsReport).toHaveBeenCalled();
    });
    expect(downloadProductsReportCsv).not.toHaveBeenCalled();
  });
});
