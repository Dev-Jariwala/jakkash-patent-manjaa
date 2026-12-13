import { describe, expect, it } from "vitest";
import { buildProductsReportCsv, mapProductsReportRows } from "./productsReportCsv";

describe("buildProductsReportCsv", () => {
  it("lists columns in report order with plain amounts and barcode last", () => {
    const csv = buildProductsReportCsv([
      {
        product_name: "Labour row",
        wholesale_quantity: 3,
        wholesale_amount: 45000,
        retail_quantity: 3,
        retail_amount: 60000,
        total_quantity: 6,
        total_amount: 105000,
        barcode: "AB12CD34",
      },
      {
        product_name: "No sales",
        wholesale_quantity: 0,
        wholesale_amount: 0,
        retail_quantity: 0,
        retail_amount: 0,
        total_quantity: 0,
        total_amount: 0,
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

    expect(csv).toContain('"Labour row",3,45000,3,60000,6,105000,"AB12CD34"');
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

  it("sums totals from wholesale and retail when totals are omitted", () => {
    const csv = buildProductsReportCsv([
      {
        product_name: "Sum me",
        wholesale_quantity: "10",
        wholesale_amount: "110",
        retail_quantity: "6",
        retail_amount: "20",
        barcode: null,
      },
    ]);

    expect(csv).toContain('"Sum me",10,110,6,20,16,130,""');
  });
});

describe("mapProductsReportRows", () => {
  it("folds bill quantity and amount into wholesale and totals wholesale plus retail", () => {
    const [row] = mapProductsReportRows([
      {
        product_name: "Mixed",
        wholesale_quantity: 2,
        wholesale_amount: 400,
        retail_quantity: 0,
        retail_amount: 0,
        bill_quantity: 1,
        bill_amount: 215.26,
        barcode: "MX12ED34",
      },
    ]);

    expect(row.wholesale_quantity).toBe(3);
    expect(row.wholesale_amount).toBe(615.26);
    expect(row.total_quantity).toBe(3);
    expect(row.total_amount).toBe(615.26);

    const csv = buildProductsReportCsv([row]);
    expect(csv).toContain('"Mixed",3,615.26,0,0,3,615.26,"MX12ED34"');
  });

  it("treats missing bill fields as zero", () => {
    const [row] = mapProductsReportRows([
      {
        product_name: "Orders only",
        wholesale_quantity: 1,
        wholesale_amount: 50,
        retail_quantity: 0,
        retail_amount: 0,
        barcode: "",
      },
    ]);

    expect(row.wholesale_quantity).toBe(1);
    expect(row.wholesale_amount).toBe(50);
    expect(row.total_quantity).toBe(1);
    expect(row.total_amount).toBe(50);
  });

  it("puts bill-only sales in wholesale with retail at zero", () => {
    const [row] = mapProductsReportRows([
      {
        product_name: "Bill only",
        wholesale_quantity: 0,
        wholesale_amount: 0,
        retail_quantity: 0,
        retail_amount: 0,
        bill_quantity: 5,
        bill_amount: 11550,
        barcode: "BL12ON34",
      },
    ]);

    expect(row.wholesale_quantity).toBe(5);
    expect(row.wholesale_amount).toBe(11550);
    expect(row.total_quantity).toBe(5);
    expect(row.total_amount).toBe(11550);

    const csv = buildProductsReportCsv([row]);
    expect(csv).toContain('"Bill only",5,11550,0,0,5,11550,"BL12ON34"');
  });
});