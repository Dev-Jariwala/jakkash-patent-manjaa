import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  roundHalfUpToPaise,
  TAX_SHAPE_INTERSTATE,
  TAX_SHAPE_WITHIN_STATE,
} from "../services/bill.js";
import {
  assembleClientReport,
  formatClientReportBillDate,
} from "../services/clientReportAssembly.js";

const productA = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const productB = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";

function wholesaleOrder(lines) {
  return {
    order_no: 1,
    order_items: lines.map((line) => ({
      product_id: line.product_id,
      product_name: line.product_name,
      quantity: line.quantity,
      price: line.price,
    })),
  };
}

function taxInvoice({
  bill_number = "A-26-1",
  bill_date = "2026-01-15",
  total_value,
  total_bill,
  tax_shape = TAX_SHAPE_WITHIN_STATE,
  lines,
}) {
  return {
    bill_number,
    bill_date,
    total_value,
    total_bill: total_bill ?? total_value,
    tax_shape,
    lines,
  };
}

function billLine(overrides) {
  return {
    cgst_amount: 0,
    sgst_amount: 0,
    igst_amount: 0,
    ...overrides,
  };
}

describe("assembleClientReport", () => {
  it("leaves wholesale-only products unchanged when there are no tax invoices", () => {
    const result = assembleClientReport({
      orders: [wholesaleOrder([{ product_id: productA, product_name: "Red manja", quantity: 10, price: 100 }])],
      taxInvoices: [],
    });

    assert.equal(result.tax_invoices.length, 0);
    assert.deepEqual(result.product_rows, [
      {
        product_id: productA,
        product_name: "Red manja",
        price: 100,
        quantity: 10,
        totalSales: 1000,
      },
    ]);
  });

  it("folds a bill line into the same product and rate", () => {
    const result = assembleClientReport({
      orders: [wholesaleOrder([{ product_id: productA, product_name: "Red manja 60m", quantity: 10, price: 100 }])],
      taxInvoices: [
        taxInvoice({
          total_value: 400,
          lines: [
            {
              product_id: productA,
              product_name: "Red manja",
              current_product_name: "Red manja 60m",
              quantity: 4,
              rate: 100,
              price: 400,
            },
          ],
        }),
      ],
    });

    assert.equal(result.product_rows.length, 1);
    assert.equal(result.product_rows[0].quantity, 14);
    assert.equal(result.product_rows[0].totalSales, 1400);
    assert.equal(result.product_rows[0].product_name, "Red manja 60m");
    assert.equal(result.tax_invoices[0].lines[0].product_name, "Red manja");
    assert.equal(result.tax_invoices[0].total_firki, 4);
    assert.equal(result.tax_invoices[0].total_value, 400);
  });

  it("treats rate 100 and 100.00 as the same products row", () => {
    const result = assembleClientReport({
      orders: [wholesaleOrder([{ product_id: productA, product_name: "Thread", quantity: 2, price: 100 }])],
      taxInvoices: [
        taxInvoice({
          total_value: 300,
          lines: [
            {
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 3,
              rate: 100.0,
              price: 300,
            },
          ],
        }),
      ],
    });

    assert.equal(result.product_rows.length, 1);
    assert.equal(result.product_rows[0].quantity, 5);
    assert.equal(result.product_rows[0].totalSales, 500);
  });

  it("keeps a second rate as its own products row", () => {
    const result = assembleClientReport({
      orders: [wholesaleOrder([{ product_id: productA, product_name: "Thread", quantity: 2, price: 100 }])],
      taxInvoices: [
        taxInvoice({
          total_value: 250,
          lines: [
            {
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 5,
              rate: 50,
              price: 250,
            },
          ],
        }),
      ],
    });

    assert.equal(result.product_rows.length, 2);
    assert.equal(result.product_rows[0].quantity, 2);
    assert.equal(result.product_rows[1].quantity, 5);
    assert.equal(result.product_rows[1].price, 50);
  });

  it("appends a bill-only product at the bottom under today's name", () => {
    const result = assembleClientReport({
      orders: [wholesaleOrder([{ product_id: productA, product_name: "Thread", quantity: 1, price: 100 }])],
      taxInvoices: [
        taxInvoice({
          total_value: 200,
          lines: [
            {
              product_id: productB,
              product_name: "Old bill name",
              current_product_name: "Fresh name",
              quantity: 2,
              rate: 100,
              price: 200,
            },
          ],
        }),
      ],
    });

    assert.equal(result.product_rows.length, 2);
    assert.equal(result.product_rows[1].product_id, productB);
    assert.equal(result.product_rows[1].product_name, "Fresh name");
    assert.equal(result.tax_invoices[0].lines[0].product_name, "Old bill name");
  });

  it("formats the bill date as day-month-year on the tax invoice payload", () => {
    const result = assembleClientReport({
      taxInvoices: [
        taxInvoice({
          bill_date: "2026-10-08",
          total_value: 100,
          lines: [
            {
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 1,
              rate: 100,
              price: 100,
            },
          ],
        }),
      ],
    });

    assert.equal(formatClientReportBillDate("2026-10-08"), "08-10-2026");
    assert.equal(result.tax_invoices[0].bill_date_display, "08-10-2026");
  });

  it("keeps paise on before-tax bill line prices", () => {
    const result = assembleClientReport({
      taxInvoices: [
        taxInvoice({
          total_value: 100.5,
          lines: [
            {
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 1,
              rate: 100.5,
              price: 100.5,
            },
          ],
        }),
      ],
    });

    assert.equal(result.product_rows[0].totalSales, 100.5);
    assert.equal(result.tax_invoices[0].lines[0].price, 100.5);
  });

  it("builds products and one tax invoice when there are no wholesale orders", () => {
    const result = assembleClientReport({
      orders: [],
      taxInvoices: [
        taxInvoice({
          total_value: 400,
          lines: [
            {
              product_id: productA,
              product_name: "Red manja",
              current_product_name: "Red manja 60m",
              quantity: 4,
              rate: 100,
              price: 400,
            },
          ],
        }),
      ],
    });

    assert.deepEqual(result.product_rows, [
      {
        product_id: productA,
        product_name: "Red manja 60m",
        price: 100,
        quantity: 4,
        totalSales: 400,
      },
    ]);
    assert.equal(result.tax_invoices.length, 1);
  });

  it("lists tax invoices oldest bill date first", () => {
    const result = assembleClientReport({
      taxInvoices: [
        taxInvoice({
          bill_number: "A-26-2",
          bill_date: "2026-02-01",
          total_value: 200,
          lines: [
            {
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 2,
              rate: 100,
              price: 200,
            },
          ],
        }),
        taxInvoice({
          bill_number: "A-26-1",
          bill_date: "2026-01-01",
          total_value: 100,
          lines: [
            {
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 1,
              rate: 100,
              price: 100,
            },
          ],
        }),
      ],
    });

    assert.equal(result.tax_invoices.length, 2);
    assert.equal(result.tax_invoices[0].bill_number, "A-26-1");
    assert.equal(result.tax_invoices[1].bill_number, "A-26-2");
  });

  it("orders same-date tax invoices by numeric serial so 9 precedes 10", () => {
    const result = assembleClientReport({
      taxInvoices: [
        taxInvoice({
          bill_number: "A-26-10",
          bill_date: "2026-01-15",
          total_value: 1000,
          lines: [
            {
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 10,
              rate: 100,
              price: 1000,
            },
          ],
        }),
        taxInvoice({
          bill_number: "A-26-9",
          bill_date: "2026-01-15",
          total_value: 900,
          lines: [
            {
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 9,
              rate: 100,
              price: 900,
            },
          ],
        }),
      ],
    });

    assert.equal(result.tax_invoices[0].bill_number, "A-26-9");
    assert.equal(result.tax_invoices[1].bill_number, "A-26-10");
  });

  it("orders same-date tax invoices by numeric serial so 99 precedes 100", () => {
    const result = assembleClientReport({
      taxInvoices: [
        taxInvoice({
          bill_number: "B-26-100",
          bill_date: "2026-03-01",
          total_value: 100,
          lines: [
            {
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 1,
              rate: 100,
              price: 100,
            },
          ],
        }),
        taxInvoice({
          bill_number: "B-26-99",
          bill_date: "2026-03-01",
          total_value: 99,
          lines: [
            {
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 1,
              rate: 99,
              price: 99,
            },
          ],
        }),
      ],
    });

    assert.equal(result.tax_invoices[0].bill_number, "B-26-99");
    assert.equal(result.tax_invoices[1].bill_number, "B-26-100");
  });

  it("keeps two same-rate tax invoices as two blocks and one products row", () => {
    const result = assembleClientReport({
      orders: [wholesaleOrder([{ product_id: productA, product_name: "Thread", quantity: 1, price: 100 }])],
      taxInvoices: [
        taxInvoice({
          bill_number: "A-26-2",
          bill_date: "2026-01-16",
          total_value: 200,
          lines: [
            {
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 2,
              rate: 100,
              price: 200,
            },
          ],
        }),
        taxInvoice({
          bill_number: "A-26-1",
          bill_date: "2026-01-15",
          total_value: 300,
          lines: [
            {
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 3,
              rate: 100,
              price: 300,
            },
          ],
        }),
      ],
    });

    assert.equal(result.tax_invoices.length, 2);
    assert.equal(result.tax_invoices[0].bill_number, "A-26-1");
    assert.equal(result.tax_invoices[0].total_value, 300);
    assert.equal(result.tax_invoices[1].bill_number, "A-26-2");
    assert.equal(result.tax_invoices[1].total_value, 200);
    assert.equal(result.product_rows.length, 1);
    assert.equal(result.product_rows[0].quantity, 6);
    assert.equal(result.product_rows[0].totalSales, 600);
  });

  it("does not add a combined total across tax invoices", () => {
    const result = assembleClientReport({
      taxInvoices: [
        taxInvoice({
          bill_number: "A-26-1",
          bill_date: "2026-01-15",
          total_value: 300,
          lines: [
            {
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 3,
              rate: 100,
              price: 300,
            },
          ],
        }),
        taxInvoice({
          bill_number: "A-26-2",
          bill_date: "2026-01-16",
          total_value: 200,
          lines: [
            {
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 2,
              rate: 100,
              price: 200,
            },
          ],
        }),
      ],
    });

    assert.equal(Object.keys(result).sort().join(","), "product_rows,tax_invoices");
    assert.equal(
      result.tax_invoices.reduce((sum, invoice) => sum + invoice.total_value, 0),
      500
    );
    assert.equal(result.product_rows[0].totalSales, 500);
  });

  it("builds several tax invoice blocks with products when there are no wholesale orders", () => {
    const result = assembleClientReport({
      orders: [],
      taxInvoices: [
        taxInvoice({
          bill_number: "A-26-2",
          bill_date: "2026-01-16",
          total_value: 200,
          lines: [
            {
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 2,
              rate: 100,
              price: 200,
            },
          ],
        }),
        taxInvoice({
          bill_number: "A-26-1",
          bill_date: "2026-01-15",
          total_value: 100,
          lines: [
            {
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 1,
              rate: 100,
              price: 100,
            },
          ],
        }),
      ],
    });

    assert.equal(result.tax_invoices.length, 2);
    assert.equal(result.product_rows.length, 1);
    assert.equal(result.product_rows[0].quantity, 3);
    assert.equal(result.product_rows[0].totalSales, 300);
  });

  it("builds within-state tax rows for the checkable 10-and-4 example", () => {
    const result = assembleClientReport({
      orders: [
        wholesaleOrder([
          { product_id: productA, product_name: "Red manja 60m", quantity: 10, price: 100 },
        ]),
      ],
      taxInvoices: [
        taxInvoice({
          total_value: 400,
          total_bill: 472,
          lines: [
            billLine({
              product_id: productA,
              product_name: "Red manja",
              current_product_name: "Red manja 60m",
              quantity: 4,
              rate: 100,
              price: 400,
              cgst_amount: 36,
              sgst_amount: 36,
            }),
          ],
        }),
      ],
    });

    assert.equal(result.product_rows[0].quantity, 14);
    assert.equal(result.product_rows[0].totalSales, 1400);
    assert.deepEqual(result.tax_invoices[0].tax_rows, [
      { label: "CGST", amount: 36 },
      { label: "SGST", amount: 36 },
      { label: "Total bill", amount: 472 },
    ]);
    assert.equal(
      result.tax_invoices[0].tax_rows.some((row) => row.label === "IGST"),
      false
    );
  });

  it("shows CGST and SGST at zero for a within-state bill with no charged tax", () => {
    const result = assembleClientReport({
      taxInvoices: [
        taxInvoice({
          total_value: 100,
          total_bill: 100,
          lines: [
            billLine({
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 1,
              rate: 100,
              price: 100,
              cgst_amount: 0,
              sgst_amount: 0,
            }),
          ],
        }),
      ],
    });

    assert.deepEqual(result.tax_invoices[0].tax_rows, [
      { label: "CGST", amount: 0 },
      { label: "SGST", amount: 0 },
      { label: "Total bill", amount: 100 },
    ]);
  });

  it("keeps paise on stored within-state tax amounts", () => {
    const result = assembleClientReport({
      taxInvoices: [
        taxInvoice({
          total_value: 100.5,
          total_bill: 105.55,
          lines: [
            billLine({
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 1,
              rate: 100.5,
              price: 100.5,
              cgst_amount: 2.51,
              sgst_amount: 2.54,
            }),
          ],
        }),
      ],
    });

    assert.deepEqual(result.tax_invoices[0].tax_rows, [
      { label: "CGST", amount: 2.51 },
      { label: "SGST", amount: 2.54 },
      { label: "Total bill", amount: 105.55 },
    ]);
    assert.equal(result.product_rows[0].totalSales, 100.5);
  });

  it("uses the stored total bill, not taxable value plus tax summed again", () => {
    const result = assembleClientReport({
      taxInvoices: [
        taxInvoice({
          total_value: 400,
          total_bill: 470,
          lines: [
            billLine({
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 4,
              rate: 100,
              price: 400,
              cgst_amount: 36,
              sgst_amount: 36,
            }),
          ],
        }),
      ],
    });

    assert.equal(result.tax_invoices[0].tax_rows[2].amount, 470);
  });

  it("builds interstate tax rows and omits CGST and SGST even when stored", () => {
    const result = assembleClientReport({
      taxInvoices: [
        taxInvoice({
          tax_shape: TAX_SHAPE_INTERSTATE,
          total_value: 1000,
          total_bill: 1180,
          lines: [
            billLine({
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 10,
              rate: 100,
              price: 1000,
              cgst_amount: 99,
              sgst_amount: 99,
              igst_amount: 180,
            }),
          ],
        }),
      ],
    });

    assert.deepEqual(result.tax_invoices[0].tax_rows, [
      { label: "IGST", amount: 180 },
      { label: "Total bill", amount: 1180 },
    ]);
  });

  it("shows IGST at zero for an interstate bill with no charged tax", () => {
    const result = assembleClientReport({
      taxInvoices: [
        taxInvoice({
          tax_shape: TAX_SHAPE_INTERSTATE,
          total_value: 100,
          total_bill: 100,
          lines: [
            billLine({
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 1,
              rate: 100,
              price: 100,
              igst_amount: 0,
            }),
          ],
        }),
      ],
    });

    assert.deepEqual(result.tax_invoices[0].tax_rows, [
      { label: "IGST", amount: 0 },
      { label: "Total bill", amount: 100 },
    ]);
  });

  it("hides IGST on a within-state bill when a stored line IGST amount is not zero", () => {
    const result = assembleClientReport({
      taxInvoices: [
        taxInvoice({
          total_value: 400,
          total_bill: 472,
          lines: [
            billLine({
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 4,
              rate: 100,
              price: 400,
              cgst_amount: 36,
              sgst_amount: 36,
              igst_amount: 50,
            }),
          ],
        }),
      ],
    });

    assert.deepEqual(result.tax_invoices[0].tax_rows, [
      { label: "CGST", amount: 36 },
      { label: "SGST", amount: 36 },
      { label: "Total bill", amount: 472 },
    ]);
  });

  it("builds tax rows for a bill with no tax shape and one non-zero tax", () => {
    const result = assembleClientReport({
      taxInvoices: [
        taxInvoice({
          tax_shape: null,
          total_value: 1000,
          total_bill: 1180,
          lines: [
            billLine({
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 10,
              rate: 100,
              price: 1000,
              cgst_amount: 0,
              sgst_amount: 0,
              igst_amount: 180,
            }),
          ],
        }),
      ],
    });

    assert.deepEqual(result.tax_invoices[0].tax_rows, [
      { label: "IGST", amount: 180 },
      { label: "Total bill", amount: 1180 },
    ]);
  });

  it("shows only Total bill for a bill with no tax shape and all tax amounts zero", () => {
    const result = assembleClientReport({
      taxInvoices: [
        taxInvoice({
          tax_shape: null,
          total_value: 250,
          total_bill: 250,
          lines: [
            billLine({
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 5,
              rate: 50,
              price: 250,
            }),
          ],
        }),
      ],
    });

    assert.deepEqual(result.tax_invoices[0].tax_rows, [{ label: "Total bill", amount: 250 }]);
  });

  it("keeps each bill's tax rows independent when shapes differ on one report", () => {
    const result = assembleClientReport({
      orders: [wholesaleOrder([{ product_id: productA, product_name: "Thread", quantity: 2, price: 100 }])],
      taxInvoices: [
        taxInvoice({
          bill_number: "A-26-2",
          bill_date: "2026-01-16",
          tax_shape: TAX_SHAPE_INTERSTATE,
          total_value: 300,
          total_bill: 354,
          lines: [
            billLine({
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 3,
              rate: 100,
              price: 300,
              igst_amount: 54,
            }),
          ],
        }),
        taxInvoice({
          bill_number: "A-26-1",
          bill_date: "2026-01-15",
          tax_shape: TAX_SHAPE_WITHIN_STATE,
          total_value: 400,
          total_bill: 472,
          lines: [
            billLine({
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 4,
              rate: 100,
              price: 400,
              cgst_amount: 36,
              sgst_amount: 36,
            }),
          ],
        }),
      ],
    });

    assert.equal(result.product_rows[0].quantity, 9);
    assert.equal(result.product_rows[0].totalSales, 900);
    assert.equal(result.tax_invoices[0].bill_number, "A-26-1");
    assert.deepEqual(result.tax_invoices[0].tax_rows, [
      { label: "CGST", amount: 36 },
      { label: "SGST", amount: 36 },
      { label: "Total bill", amount: 472 },
    ]);
    assert.equal(result.tax_invoices[1].bill_number, "A-26-2");
    assert.deepEqual(result.tax_invoices[1].tax_rows, [
      { label: "IGST", amount: 54 },
      { label: "Total bill", amount: 354 },
    ]);
    assert.equal(Object.keys(result).sort().join(","), "product_rows,tax_invoices");
  });

  it("rounds multi-line CGST to paise once after summing stored line amounts", () => {
    const result = assembleClientReport({
      taxInvoices: [
        taxInvoice({
          total_value: 200,
          total_bill: 200.3,
          lines: [
            billLine({
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 1,
              rate: 100,
              price: 100,
              cgst_amount: 0.1,
              sgst_amount: 0,
            }),
            billLine({
              product_id: productB,
              product_name: "Other",
              current_product_name: "Other",
              quantity: 1,
              rate: 100,
              price: 100,
              cgst_amount: 0.2,
              sgst_amount: 0,
            }),
          ],
        }),
      ],
    });

    const cgstRow = result.tax_invoices[0].tax_rows.find((row) => row.label === "CGST");
    assert.equal(cgstRow.amount, 0.3);
    assert.equal(cgstRow.amount, roundHalfUpToPaise(0.1 + 0.2));
    assert.notEqual(0.1 + 0.2, 0.3);
  });

  it("keeps paise on stored interstate IGST amounts", () => {
    const result = assembleClientReport({
      taxInvoices: [
        taxInvoice({
          tax_shape: TAX_SHAPE_INTERSTATE,
          total_value: 100.25,
          total_bill: 118.29,
          lines: [
            billLine({
              product_id: productA,
              product_name: "Thread",
              current_product_name: "Thread",
              quantity: 1,
              rate: 100.25,
              price: 100.25,
              igst_amount: 18.04,
            }),
          ],
        }),
      ],
    });

    assert.deepEqual(result.tax_invoices[0].tax_rows, [
      { label: "IGST", amount: 18.04 },
      { label: "Total bill", amount: 118.29 },
    ]);
    assert.equal(result.product_rows[0].totalSales, 100.25);
  });
});