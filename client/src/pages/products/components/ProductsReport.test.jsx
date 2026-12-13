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

    expect(screen.getByText("Printed row")).toBeInTheDocument();
    expect(screen.getAllByText("Quantity")).toHaveLength(3);
    expect(screen.getAllByText("Amount")).toHaveLength(3);
    expect(screen.queryByText("Barcode")).not.toBeInTheDocument();
    expect(screen.queryByText("Bill Quantity")).not.toBeInTheDocument();
    expect(screen.queryByText("Bill Amount")).not.toBeInTheDocument();
  });

  it("folds bill lines into wholesale columns on the PDF", async () => {
    getProductsReport.mockResolvedValue({
      data: {
        products: [
          {
            product_name: "With bill",
            wholesale_quantity: 2,
            wholesale_amount: 400,
            retail_quantity: 0,
            retail_amount: 0,
            bill_quantity: 1,
            bill_amount: 215.26,
            barcode: "WB12LL34",
          },
        ],
      },
    });

    renderWithProviders(<ProductsReport />, { route: "/products/report" });

    await waitFor(() => {
      expect(screen.getByTestId("products-report-pdf")).toBeInTheDocument();
    });

    expect(screen.getByText("With bill")).toBeInTheDocument();
    expect(screen.getAllByText("3")).toHaveLength(2);
    expect(screen.queryByText("Bill Quantity")).not.toBeInTheDocument();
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