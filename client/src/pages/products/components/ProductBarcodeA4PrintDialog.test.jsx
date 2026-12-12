import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProductBarcodeA4PrintDialog from "./ProductBarcodeA4PrintDialog";
import { A4_SHEET_LAYOUTS } from "../printProductBarcodeA4Sheet";
import { renderWithProviders } from "@/test/renderWithProviders";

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
});

describe("ProductBarcodeA4PrintDialog", () => {
  it("lists all four A4 sheet layouts, persists the choice, and passes it to onPrint", async () => {
    const user = userEvent.setup();
    const onPrint = vi.fn();

    renderWithProviders(
      <ProductBarcodeA4PrintDialog
        open
        collectionName="2026 Season"
        onPrint={onPrint}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText("2026 Season")).toBeInTheDocument();
    const trigger = screen.getByRole("combobox", { name: /sheet layout/i });
    expect(trigger).toHaveTextContent(/zoned scan mat/i);

    await user.click(trigger);
    expect(screen.getAllByRole("option")).toHaveLength(4);
    for (const option of Object.values(A4_SHEET_LAYOUTS)) {
      expect(await screen.findByRole("option", { name: option.label })).toBeInTheDocument();
    }

    await user.click(screen.getByRole("option", { name: /portrait · 2-column list/i }));
    expect(trigger).toHaveTextContent(/portrait · 2-column list/i);
    expect(JSON.parse(localStorage.getItem("productBarcodeA4Layout"))).toBe("portrait-2col-list");

    await user.click(screen.getByRole("button", { name: /^print$/i }));
    expect(onPrint).toHaveBeenCalledWith("portrait-2col-list");
  });
});
