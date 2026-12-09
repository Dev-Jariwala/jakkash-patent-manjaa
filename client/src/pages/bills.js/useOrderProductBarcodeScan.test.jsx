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

const PHYSICAL_BARCODE = "AB12CD34";
const LABOUR_BARCODE = "MN34PQ56";
const UNKNOWN_BARCODE = "ZZ99YY88";
const ORDER_QR_ID = "22222222-2222-4222-8222-222222222222";

const {
  getProductsByCollectionId,
  getNextOrderNo,
  getOrderById,
  getClientByMobileNumber,
  getWhatsAppServiceSetting,
  toastError,
  toastSuccess,
  toastInfo,
} = vi.hoisted(() => ({
  getProductsByCollectionId: vi.fn(),
  getNextOrderNo: vi.fn(),
  getOrderById: vi.fn(),
  getClientByMobileNumber: vi.fn(),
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
  getClientByMobileNumber,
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

function defaultCatalogProducts(overrides = []) {
  return [
    {
      product_id: "prod-1",
      product_name: "ONLY FIRKI 5000",
      retail_price: 500,
      wholesale_price: 450,
      stock_in_hand: 10,
      is_labour: false,
      is_active: true,
      barcode: PHYSICAL_BARCODE,
      display_position: 1,
    },
    {
      product_id: "prod-labour",
      product_name: "Thread work",
      retail_price: 200,
      wholesale_price: 150,
      stock_in_hand: 10,
      is_labour: true,
      is_active: true,
      barcode: LABOUR_BARCODE,
      display_position: 2,
    },
    ...overrides,
  ];
}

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

function quantityInputForProduct(productId) {
  const row = document.getElementById(`order-product-row-${productId}`);
  if (!row) {
    return null;
  }
  return row.querySelector('input[name$=".quantity"]');
}

function lineTotalInputForProduct(productId) {
  const row = document.getElementById(`order-product-row-${productId}`);
  if (!row) {
    return null;
  }
  return row.querySelector('input[name$=".total"]');
}

async function showAllProducts(user) {
  await user.click(screen.getByRole("tab", { name: /All products/i }));
}

async function waitForProductQuantity(productId, value, { user, allProducts = false } = {}) {
  await waitFor(async () => {
    if (allProducts && user) {
      await showAllProducts(user);
    }
    const input = quantityInputForProduct(productId);
    expect(input).toBeTruthy();
    expect(input).toHaveValue(value);
  });
}

async function waitForOrderScannerReady() {
  await waitFor(() => {
    expect(screen.getByText(/Scan a sticker/i)).toBeInTheDocument();
  });
}

async function pauseBetweenGunBursts() {
  await new Promise((resolve) => setTimeout(resolve, 450));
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
    data: { products: defaultCatalogProducts() },
  });
  getNextOrderNo.mockResolvedValue({ data: { order_no: 1 } });
  getWhatsAppServiceSetting.mockResolvedValue({
    data: { whatsapp_service_enabled: false },
  });
  getOrderById.mockReset();
  getClientByMobileNumber.mockResolvedValue({ data: { client: null } });
  toastError.mockReset();
  toastSuccess.mockReset();
  toastInfo.mockReset();
});

describe("BillsForm barcode scanning", () => {
  it("adds quantity when scanning a category Product barcode on a new retail order", async () => {
    renderWithProviders(
      <>
        <BillScanner />
        <BillsForm />
      </>,
      { route: "/orders/new?order_type=retail" }
    );

    await waitForOrderScannerReady();
    fireBarcodeScan(PHYSICAL_BARCODE);

    await waitFor(() => {
      expect(quantityInputForProduct("prod-1")).toHaveValue("1");
    });
    expect(toastError).not.toHaveBeenCalled();
  });

  it("adds quantity when scanning a Labour Product barcode on new retail and wholesale orders", async () => {
    const user = userEvent.setup();
    const { unmount } = renderWithProviders(<BillsForm />, {
      route: "/orders/new?order_type=retail",
    });
    await waitForOrderScannerReady();

    fireBarcodeScan(LABOUR_BARCODE);
    await waitForProductQuantity("prod-labour", "1");

    unmount();
    renderWithProviders(<BillsForm />, { route: "/orders/new?order_type=wholesale" });
    await waitForOrderScannerReady();

    fireBarcodeScan(LABOUR_BARCODE);
    await waitForProductQuantity("prod-labour", "1", { user, allProducts: true });
  });

  it("adds another 1 when the same Labour barcode is scanned again", async () => {
    renderWithProviders(<BillsForm />, { route: "/orders/new?order_type=retail" });
    await waitForOrderScannerReady();

    fireBarcodeScan(LABOUR_BARCODE);
    await waitFor(() => {
      expect(quantityInputForProduct("prod-labour")).toHaveValue("1");
    });

    await pauseBetweenGunBursts();
    fireBarcodeScan(LABOUR_BARCODE);
    await waitFor(() => {
      expect(quantityInputForProduct("prod-labour")).toHaveValue("2");
    });
  });

  it("updates money fields on a Labour scan but leaves Total firki until Calculate is pressed", async () => {
    const user = userEvent.setup();
    renderWithProviders(<BillsForm />, { route: "/orders/new?order_type=retail" });
    await waitForOrderScannerReady();

    fireEvent.change(document.querySelector('input[name="total_firki"]'), {
      target: { value: "9" },
    });

    fireBarcodeScan(LABOUR_BARCODE);
    await waitFor(() => {
      expect(quantityInputForProduct("prod-labour")).toHaveValue("1");
      expect(lineTotalInputForProduct("prod-labour")).toHaveValue("200");
      expect(document.querySelector('input[name="sub_total"]')).toHaveValue("200");
      expect(document.querySelector('input[name="total_due"]')).toHaveValue("200");
    });
    expect(document.querySelector('input[name="total_firki"]')).toHaveValue("9");

    await user.click(screen.getByRole("button", { name: /Calculate/i }));
    expect(document.querySelector('input[name="total_firki"]')).toHaveValue("1");
  });

  it("still adds quantity past stock in hand and save validation still refuses the overage", async () => {
    getProductsByCollectionId.mockResolvedValueOnce({
      data: {
        products: defaultCatalogProducts().map((product) => (
          product.product_id === "prod-labour"
            ? { ...product, stock_in_hand: 1 }
            : product
        )),
      },
    });

    renderWithProviders(<BillsForm />, { route: "/orders/new?order_type=retail" });
    await waitForOrderScannerReady();

    fireBarcodeScan(LABOUR_BARCODE);
    await pauseBetweenGunBursts();
    fireBarcodeScan(LABOUR_BARCODE);
    await waitFor(() => {
      expect(quantityInputForProduct("prod-labour")).toHaveValue("2");
    });

    const quantityInput = await waitFor(() => {
      const input = quantityInputForProduct("prod-labour");
      expect(input).toHaveValue("2");
      return input;
    });

    fireEvent.blur(quantityInput);

    await waitFor(() => {
      expect(screen.getByText(/Quantity must be less than or equal to stock/i)).toBeInTheDocument();
    });
  });

  it("shows miss toast when scanning an unknown barcode or a product not on the order", async () => {
    getProductsByCollectionId.mockResolvedValueOnce({
      data: {
        products: [
          ...defaultCatalogProducts(),
          {
            product_id: "prod-wholesale-only",
            product_name: "Wholesale only",
            retail_price: 0,
            wholesale_price: 300,
            stock_in_hand: 5,
            is_labour: false,
            is_active: true,
            barcode: "WS12CD34",
            display_position: 3,
          },
        ],
      },
    });

    renderWithProviders(<BillsForm />, { route: "/orders/new?order_type=retail" });
    await waitForOrderScannerReady();

    fireBarcodeScan(UNKNOWN_BARCODE);
    expect(toastError).toHaveBeenCalledWith("That product is not on this order.");

    toastError.mockReset();
    await pauseBetweenGunBursts();
    fireBarcodeScan("WS12CD34");
    expect(toastError).toHaveBeenCalledWith("That product is not on this order.");
    expect(document.getElementById("order-product-row-prod-wholesale-only")).toBeNull();
  });

  it("adds quantity to an inactive Labour row already on an order being edited", async () => {
    const orderId = "33333333-3333-4333-8333-333333333333";
    getProductsByCollectionId.mockResolvedValueOnce({
      data: {
        products: defaultCatalogProducts().map((product) => (
          product.product_id === "prod-labour"
            ? { ...product, is_active: false }
            : product
        )),
      },
    });
    getOrderById.mockResolvedValue({
      data: {
        order: {
          order_id: orderId,
          order_no: 7,
          order_type: "retail",
          mobile: "9876543210",
          name: "Edit Client",
          address: "Addr",
          order_date: "2025-06-01T00:00:00.000Z",
          delivery_date: "2025-06-02T00:00:00.000Z",
          notes: "",
          total_firki: 1,
          sub_total: 200,
          discount: 0,
          advance: 0,
          total_due: 200,
          whatsapp_metadata: { status: "idle" },
        },
        orderItems: [{ product_id: "prod-labour", quantity: 1, price: 200, total: 200 }],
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
      expect(quantityInputForProduct("prod-labour")).toHaveValue("1");
    });

    fireBarcodeScan(LABOUR_BARCODE);
    await waitFor(() => {
      expect(quantityInputForProduct("prod-labour")).toHaveValue("2");
    });
  });

  it("adds Labour quantity on edit wholesale orders", async () => {
    const user = userEvent.setup();
    const orderId = "44444444-4444-4444-8444-444444444444";
    getOrderById.mockResolvedValue({
      data: {
        order: {
          order_id: orderId,
          order_no: 8,
          order_type: "wholesale",
          mobile: "9876543210",
          name: "Wholesale Client",
          address: "Addr",
          order_date: "2025-06-01T00:00:00.000Z",
          delivery_date: "2025-06-02T00:00:00.000Z",
          notes: "",
          total_firki: 0,
          sub_total: 0,
          discount: 0,
          advance: 0,
          total_due: 0,
          whatsapp_metadata: { status: "idle" },
        },
        orderItems: [],
      },
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[`/orders/update/${orderId}?order_type=wholesale`]}>
          <Routes>
            <Route path="/orders/update/:order_id" element={<BillsForm />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitForProductQuantity("prod-labour", "0", { user, allProducts: true });

    fireBarcodeScan(LABOUR_BARCODE);
    await waitFor(() => {
      expect(quantityInputForProduct("prod-labour")).toHaveValue("1");
      expect(lineTotalInputForProduct("prod-labour")).toHaveValue("150");
    });
  });

  it("leaves Order QR scanning to BillScanner while the order form is open", async () => {
    getOrderById.mockResolvedValue({
      data: {
        order: {
          order_id: ORDER_QR_ID,
          order_no: 99,
          order_type: "retail",
          mobile: "9876543210",
          name: "QR Client",
          address: "Addr",
          is_paid: false,
          is_delivered: false,
          total_due: 500,
          whatsapp_metadata: { status: "idle" },
        },
        orderItems: [],
      },
    });

    renderWithProviders(
      <>
        <BillScanner />
        <BillsForm />
      </>,
      { route: "/orders/new?order_type=retail" }
    );

    await waitForOrderScannerReady();
    fireBarcodeScan(ORDER_QR_ID);

    await waitFor(() => {
      expect(getOrderById).toHaveBeenCalled();
    });
    expect(toastError).not.toHaveBeenCalledWith("That product is not on this order.");
  });

  it("does nothing with no message when a Product barcode is scanned off the order form", async () => {
    renderWithProviders(<input aria-label="Off order field" />, { route: "/bills/new" });

    fireBarcodeScan(LABOUR_BARCODE);

    expect(toastError).not.toHaveBeenCalled();
    expect(toastInfo).not.toHaveBeenCalled();
    expect(toastSuccess).not.toHaveBeenCalled();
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

    fireBarcodeScan(LABOUR_BARCODE);

    expect(toastInfo).toHaveBeenCalledWith(
      "Order form is still loading. Please scan again once ready."
    );

    resolveProducts({ data: { products: defaultCatalogProducts() } });
    await waitForOrderScannerReady();
  });

  it("explains when no collection is selected or the catalog is empty", async () => {
    localStorage.removeItem("activeCollection");

    const { unmount } = renderWithProviders(<BillsForm />, {
      route: "/orders/new?order_type=retail",
    });

    await waitFor(() => {
      expect(document.querySelector("#order-form")).toBeInTheDocument();
    });

    fireBarcodeScan(LABOUR_BARCODE);
    expect(toastError).toHaveBeenCalledWith("Select a collection before scanning products.");

    unmount();
    toastError.mockReset();
    localStorage.setItem("activeCollection", JSON.stringify("col-1"));
    getProductsByCollectionId.mockResolvedValueOnce({ data: { products: [] } });

    renderWithProviders(<BillsForm />, { route: "/orders/new?order_type=retail" });
    await waitForOrderScannerReady();

    fireBarcodeScan(LABOUR_BARCODE);
    expect(toastError).toHaveBeenCalledWith("No products are available in the selected collection.");
  });

  it("explains when order_type is missing from the URL", async () => {
    renderWithProviders(<BillsForm />, { route: "/orders/new" });
    await waitForOrderScannerReady();

    fireBarcodeScan(LABOUR_BARCODE);
    expect(toastError).toHaveBeenCalledWith(
      "Barcode scanning is only available on retail or wholesale orders."
    );
  });

  it("empties quantities and money when scanning the empty lines barcode", async () => {
    const user = userEvent.setup();
    renderWithProviders(<BillsForm />, { route: "/orders/new?order_type=retail" });
    await waitForOrderScannerReady();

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

    fireBarcodeScan(LABOUR_BARCODE);

    await waitFor(() => {
      expect(quantityInputForProduct("prod-labour")).toHaveValue("1");
    });

    fireEvent.change(document.querySelector('input[name="discount"]'), { target: { value: "10" } });

    await pauseBetweenGunBursts();
    fireBarcodeScan(EMPTY_LINES_BARCODE);

    await waitFor(() => {
      expect(toastSuccess).toHaveBeenCalledWith("Order lines emptied.");
    });

    await user.click(screen.getByRole("tab", { name: /All products/i }));

    expect(quantityInputForProduct("prod-labour")).toHaveValue("0");
    expect(document.querySelector('input[name="sub_total"]')).toHaveValue("0");
    expect(document.querySelector('input[name="discount"]')).toHaveValue("0");
    expect(document.querySelector('input[name="advance"]')).toHaveValue("0");
    expect(document.querySelector('input[name="total_due"]')).toHaveValue("0");
    expect(document.querySelector('input[name="total_firki"]')).toHaveValue("0");
    expect(document.querySelector('input[name="mobile"]')).toHaveValue("9876543210");
    expect(document.querySelector('input[name="name"]')).toHaveValue("Test Client");
    expect(document.querySelector('textarea[name="notes"]')).toHaveValue("Keep this note");
  });

  it("does not change quantities when the order is edit-locked", async () => {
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

    toastError.mockReset();
    await pauseBetweenGunBursts();
    fireBarcodeScan(LABOUR_BARCODE);
    expect(toastError).toHaveBeenCalledWith(EDIT_LOCK_REASON);
  });

  it("ignores a Product barcode scan while the add-stock dialog is open", async () => {
    renderWithProviders(<BillsForm />, {
      route: "/orders/new?order_type=retail&product_id=prod-1",
    });
    await waitForOrderScannerReady();

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    fireBarcodeScan(LABOUR_BARCODE);

    expect(toastError).not.toHaveBeenCalled();
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(document.querySelector('input[name="sub_total"]')).toHaveValue("0");
  });
});