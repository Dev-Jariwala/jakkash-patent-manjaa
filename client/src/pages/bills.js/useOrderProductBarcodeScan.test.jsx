import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import BillsForm from "./components/BillsForm";
import BillScanner from "@/components/sidebar/components/BillScanner";
import { EMPTY_LINES_BARCODE } from "@/lib/emptyLinesBarcode";
import { EDIT_LOCK_REASON } from "@/lib/whatsappDelivery";
import { renderWithProviders } from "@/test/renderWithProviders";

const {
  getProductsByCollectionId,
  getNextOrderNo,
  getOrderById,
  getWhatsAppServiceSetting,
  toastError,
  toastSuccess,
  toastInfo,
} = vi.hoisted(() => ({
  getProductsByCollectionId: vi.fn(),
  getNextOrderNo: vi.fn(),
  getOrderById: vi.fn(),
  getWhatsAppServiceSetting: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
  toastInfo: vi.fn(),
}));

vi.mock("@/services/products", () => ({
  getProductsByCollectionId,
}));

vi.mock("@/services/orders", () => ({
  createOrder: vi.fn(),
  getOrderById,
  getNextOrderNo,
  forceCancelOrderWhatsAppDelivery: vi.fn(),
  forceCancelPickupWhatsAppDelivery: vi.fn(),
  markOrderReadyForPickup: vi.fn(),
  updateOrderById: vi.fn(),
  updateOrderDeliveryStatus: vi.fn(),
  updateOrderPaymentStatus: vi.fn(),
}));

vi.mock("@/services/settings", () => ({
  getWhatsAppServiceSetting,
}));

vi.mock("@/services/clients", () => ({
  getClientByMobileNumber: vi.fn(),
}));

vi.mock("@/services/stocks", () => ({
  addStock: vi.fn(),
  getStocksByCollectionId: vi.fn(),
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

vi.mock("react-toastify", () => ({
  toast: { error: toastError, success: toastSuccess, info: toastInfo, warn: vi.fn() },
}));

function fireBarcodeScan(code, target = window) {
  for (const ch of code) {
    target.dispatchEvent(
      new KeyboardEvent("keydown", { key: ch, bubbles: true, cancelable: true })
    );
  }
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })
  );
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
  HTMLElement.prototype.scrollIntoView = vi.fn();
  localStorage.setItem("activeCollection", JSON.stringify("col-1"));
  getProductsByCollectionId.mockResolvedValue({
    data: {
      products: [
        {
          product_id: "prod-1",
          product_name: "ONLY FIRKI 5000",
          retail_price: 500,
          wholesale_price: 450,
          stock_in_hand: 10,
          is_labour: false,
          is_active: true,
          barcode: "AB12CD34",
          display_position: 1,
        },
      ],
    },
  });
  getNextOrderNo.mockResolvedValue({ data: { order_no: 1 } });
  getWhatsAppServiceSetting.mockResolvedValue({
    data: { whatsapp_service_enabled: false },
  });
  toastError.mockReset();
  toastSuccess.mockReset();
  toastInfo.mockReset();
});

describe("BillsForm barcode scanning", () => {
  it("adds quantity when scanning a valid product barcode on New order", async () => {
    renderWithProviders(
      <>
        <BillScanner />
        <BillsForm />
      </>,
      { route: "/orders/new?order_type=retail" }
    );

    await waitFor(() => {
      expect(screen.getByText(/Scan a sticker/i)).toBeInTheDocument();
    });

    fireBarcodeScan("AB12CD34");

    await waitFor(() => {
      const qtyInput = document.querySelector('input[name="products.0.quantity"]');
      expect(qtyInput).toHaveValue("1");
    });
    expect(toastError).not.toHaveBeenCalled();
  });

  it("shows miss toast when scanning an unknown barcode", async () => {
    renderWithProviders(<BillsForm />, { route: "/orders/new?order_type=retail" });

    await waitFor(() => {
      expect(screen.getByText(/Scan a sticker/i)).toBeInTheDocument();
    });

    fireBarcodeScan("ZZ99YY88");

    expect(toastError).toHaveBeenCalledWith("That product is not on this order.");
  });

  it("explains when a scan arrives while the order form is still loading", async () => {
    let resolveProducts;
    getProductsByCollectionId.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveProducts = resolve;
        })
    );

    renderWithProviders(<BillsForm />, { route: "/orders/new?order_type=retail" });

    fireBarcodeScan("AB12CD34");

    expect(toastInfo).toHaveBeenCalledWith(
      "Order form is still loading. Please scan again once ready."
    );

    resolveProducts({ data: { products: [] } });
    await waitFor(() => {
      expect(screen.getByText(/Scan a sticker/i)).toBeInTheDocument();
    });
  });

  it("explains when no collection is selected or the catalog is empty", async () => {
    localStorage.removeItem("activeCollection");

    const { unmount } = renderWithProviders(<BillsForm />, {
      route: "/orders/new?order_type=retail",
    });

    await waitFor(() => {
      expect(document.querySelector("#order-form")).toBeInTheDocument();
    });

    fireBarcodeScan("AB12CD34");
    expect(toastError).toHaveBeenCalledWith("Select a collection before scanning products.");

    unmount();
    toastError.mockReset();
    localStorage.setItem("activeCollection", JSON.stringify("col-1"));
    getProductsByCollectionId.mockResolvedValueOnce({ data: { products: [] } });

    renderWithProviders(<BillsForm />, { route: "/orders/new?order_type=retail" });

    await waitFor(() => {
      expect(screen.getByText(/Scan a sticker/i)).toBeInTheDocument();
    });

    fireBarcodeScan("AB12CD34");
    expect(toastError).toHaveBeenCalledWith("No products are available in the selected collection.");
  });

  it("explains when order_type is missing from the URL", async () => {
    renderWithProviders(<BillsForm />, { route: "/orders/new" });

    await waitFor(() => {
      expect(screen.getByText(/Scan a sticker/i)).toBeInTheDocument();
    });

    fireBarcodeScan("AB12CD34");
    expect(toastError).toHaveBeenCalledWith(
      "Barcode scanning is only available on retail or wholesale orders."
    );
  });

  it("empties quantities and money when scanning the empty lines barcode", async () => {
    const user = userEvent.setup();
    renderWithProviders(<BillsForm />, { route: "/orders/new?order_type=retail" });

    await waitFor(() => {
      expect(screen.getByText(/Scan a sticker/i)).toBeInTheDocument();
    });

    fireEvent.change(document.querySelector('input[name="mobile"]'), {
      target: { value: "9876543210" },
    });
    fireEvent.change(document.querySelector('input[name="name"]'), {
      target: { value: "Test Client" },
    });
    fireEvent.change(document.querySelector('input[name="address"]'), {
      target: { value: "Test address" },
    });
    fireEvent.change(document.querySelector('textarea[name="notes"]'), {
      target: { value: "Keep this note" },
    });

    fireBarcodeScan("AB12CD34");

    await waitFor(() => {
      expect(document.querySelector('input[name="products.0.quantity"]')).toHaveValue("1");
    });

    fireEvent.change(document.querySelector('input[name="discount"]'), { target: { value: "10" } });

    await new Promise((resolve) => setTimeout(resolve, 450));
    fireBarcodeScan(EMPTY_LINES_BARCODE);

    await waitFor(() => {
      expect(toastSuccess).toHaveBeenCalledWith("Order lines emptied.");
    });

    await user.click(screen.getByRole("tab", { name: /All products/i }));

    expect(document.querySelector('input[name="products.0.quantity"]')).toHaveValue("0");
    expect(document.querySelector('input[name="sub_total"]')).toHaveValue("0");
    expect(document.querySelector('input[name="discount"]')).toHaveValue("0");
    expect(document.querySelector('input[name="advance"]')).toHaveValue("0");
    expect(document.querySelector('input[name="total_due"]')).toHaveValue("0");
    expect(document.querySelector('input[name="total_firki"]')).toHaveValue("0");
    expect(document.querySelector('input[name="mobile"]')).toHaveValue("9876543210");
    expect(document.querySelector('input[name="name"]')).toHaveValue("Test Client");
    expect(document.querySelector('textarea[name="notes"]')).toHaveValue("Keep this note");
  });

  it("does not empty lines when the order is edit-locked", async () => {
    const orderId = "11111111-1111-4111-8111-111111111111";
    getOrderById.mockResolvedValue({
      data: {
        order: {
          order_id: orderId,
          order_no: 42,
          order_type: "retail",
          mobile: "9876543210",
          name: "Locked Client",
          address: "Addr",
          order_date: "2025-06-01T00:00:00.000Z",
          delivery_date: "2025-06-02T00:00:00.000Z",
          notes: "",
          total_firki: 2,
          sub_total: 1000,
          discount: 0,
          advance: 0,
          total_due: 1000,
          whatsapp_metadata: { status: "processing" },
        },
        orderItems: [{ product_id: "prod-1", quantity: 2, price: 500, total: 1000 }],
      },
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[`/orders/update/${orderId}?order_type=retail`]}>
          <Routes>
            <Route path="/orders/update/:order_id" element={<BillsForm />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Editing is locked/i)).toBeInTheDocument();
    });

    fireBarcodeScan(EMPTY_LINES_BARCODE);

    expect(toastError).toHaveBeenCalledWith(EDIT_LOCK_REASON);
    expect(document.querySelector('input[name="sub_total"]')).toHaveValue("1000");
    expect(toastSuccess).not.toHaveBeenCalledWith("Order lines emptied.");
  });
});
