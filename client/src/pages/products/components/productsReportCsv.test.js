import { describe, expect, it } from "vitest";
import { buildProductsReportCsv } from "./productsReportCsv";

describe("buildProductsReportCsv", () => {
  it("lists columns in report order with plain amounts and barcode last", () => {
    const csv = buildProductsReportCsv([
      {
        product_name: "Labour row",
        wholesale_quantity: 2,
        wholesale_amount: 40000,
        retail_quantity: 3,
        retail_amount: 60000,
        barcode: "AB12CD34",
      },
      {
        product_name: "No sales",
        wholesale_quantity: 0,
        wholesale_amount: 0,
        retail_quantity: 0,
        retail_amount: 0,
        barcode: "",
      },
    ]);

    expect(csv.split("\n")[0]).toBe(
      [
        "Product Name",
        "Wholesale Quantity",
        "Wholesale Amount",
        "Retail Quantity",
        "Retail Amount",
        "Total Quantity",
        "Total Amount",
        "Barcode",
      ]
        .map((label) => `"${label}"`)
        .join(",")
    );

    expect(csv).toContain('"Labour row",2,40000,3,60000,5,100000,"AB12CD34"');
    expect(csv).toContain('"No sales",0,0,0,0,0,0,""');
    expect(csv).not.toContain("1,00,000");
    expect(csv.toLowerCase()).not.toContain("category");
  });

  it("prefixes an all-digit barcode with a tab inside the quoted cell", () => {
    const csv = buildProductsReportCsv([
      {
        product_name: "Digits",
        wholesale_quantity: 1,
        wholesale_amount: 0,
        retail_quantity: 0,
        retail_amount: 0,
        barcode: "12345678",
      },
    ]);

    expect(csv).toContain('"\t12345678"');
  });

  it("sums totals the same way the report page does when totals are omitted", () => {
    const csv = buildProductsReportCsv([
      {
        product_name: "Sum me",
        wholesale_quantity: "4",
        wholesale_amount: "10",
        retail_quantity: "6",
        retail_amount: "20",
        barcode: null,
      },
    ]);

    expect(csv).toContain('"Sum me",4,10,6,20,10,30,""');
  });
});