import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProductsReport from "./ProductsReport";
import { renderWithProviders } from "@/test/renderWithProviders";
const { getProductsReport } = vi.hoisted(() => ({
  getProductsReport: vi.fn(),
}));

vi.mock("@/services/products", () => ({
  getProductsReport,
}));

vi.mock("@react-pdf/renderer", () => ({
  PDFViewer: ({ children }) => <div data-testid="products-report-pdf">{children}</div>,
  Document: ({ children }) => <div>{children}</div>,
  Page: ({ children }) => <div>{children}</div>,
  Text: ({ children }) => <span>{children}</span>,
  View: ({ children }) => <div>{children}</div>,
  StyleSheet: { create: (styles) => styles },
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
  localStorage.setItem("activeCollection", JSON.stringify("col-report"));
  getProductsReport.mockReset();
});

describe("ProductsReport", () => {
  it("shows the PDF report when rows exist", async () => {
    const rows = [
      {
        product_name: "Printed row",
        wholesale_quantity: 1,
        wholesale_amount: 100,
        retail_quantity: 2,
        retail_amount: 200,
        barcode: "ZX98YT76",
      },
    ];
    getProductsReport.mockResolvedValue({ data: { products: rows } });

    renderWithProviders(<ProductsReport />, { route: "/products/report" });

    await waitFor(() => {
      expect(screen.getByTestId("products-report-pdf")).toBeInTheDocument();
    });

    expect(screen.getByText("Barcode")).toBeInTheDocument();
    expect(screen.getByText("ZX98YT76")).toBeInTheDocument();
  });

  it("shows an empty message when the report has no rows", async () => {
    getProductsReport.mockResolvedValue({ data: { products: [] } });

    renderWithProviders(<ProductsReport />, { route: "/products/report" });

    await waitFor(() => {
      expect(
        screen.getByText("No products found in the collection.")
      ).toBeInTheDocument();
    });

    expect(screen.queryByTestId("products-report-pdf")).not.toBeInTheDocument();
  });
});