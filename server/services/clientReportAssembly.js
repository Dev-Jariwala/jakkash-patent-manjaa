import { normalizeBillCalendarDate } from "../utils/billCalendarDate.js";
import {
  roundHalfUpToPaise,
  splitBillNumber,
  TAX_SHAPE_INTERSTATE,
  TAX_SHAPE_WITHIN_STATE,
} from "./bill.js";

function rateKey(rate) {
  return roundHalfUpToPaise(Number(rate));
}

function productRateKey(productId, rate) {
  return `${String(productId)}:${rateKey(rate)}`;
}

export function formatClientReportBillDate(value) {
  const normalized = normalizeBillCalendarDate(value);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(normalized);
  if (!match) {
    return "";
  }
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function normalizeLines(lines) {
  return (lines ?? []).map((line) => ({
    product_id: line.product_id,
    product_name: line.product_name,
    current_product_name: line.current_product_name ?? line.product_name,
    quantity: Number(line.quantity),
    rate: Number(line.rate),
    price: Number(line.price),
    cgst_amount: Number(line.cgst_amount) || 0,
    sgst_amount: Number(line.sgst_amount) || 0,
    igst_amount: Number(line.igst_amount) || 0,
  }));
}

function sumLineTaxAmount(lines, field) {
  const sum = (lines ?? []).reduce(
    (acc, line) => acc + (Number(line[field]) || 0),
    0
  );
  return roundHalfUpToPaise(sum);
}

function clientReportTaxRow(label, amount) {
  return { label, amount: Number(amount) || 0 };
}

export function buildClientReportBillTaxRows({ tax_shape, total_bill, lines }) {
  const normalizedLines = lines ?? [];
  const cgst = sumLineTaxAmount(normalizedLines, "cgst_amount");
  const sgst = sumLineTaxAmount(normalizedLines, "sgst_amount");
  const igst = sumLineTaxAmount(normalizedLines, "igst_amount");
  const totalBill = Number(total_bill) || 0;

  if (tax_shape === TAX_SHAPE_WITHIN_STATE) {
    return [
      clientReportTaxRow("CGST", cgst),
      clientReportTaxRow("SGST", sgst),
      clientReportTaxRow("Total bill", totalBill),
    ];
  }

  if (tax_shape === TAX_SHAPE_INTERSTATE) {
    return [
      clientReportTaxRow("IGST", igst),
      clientReportTaxRow("Total bill", totalBill),
    ];
  }

  const rows = [];
  if (cgst !== 0) {
    rows.push(clientReportTaxRow("CGST", cgst));
  }
  if (sgst !== 0) {
    rows.push(clientReportTaxRow("SGST", sgst));
  }
  if (igst !== 0) {
    rows.push(clientReportTaxRow("IGST", igst));
  }
  rows.push(clientReportTaxRow("Total bill", totalBill));
  return rows;
}

function buildProductRowsFromOrders(orders) {
  const productRows = [];
  const indexByKey = new Map();

  for (const order of orders ?? []) {
    for (const item of order?.order_items ?? []) {
      if (item?.product_id == null) {
        continue;
      }
      const key = productRateKey(item.product_id, item.price);
      const existingIndex = indexByKey.get(key);
      if (existingIndex !== undefined) {
        const row = productRows[existingIndex];
        row.quantity += Number(item.quantity);
        row.totalSales += Number(item.price) * Number(item.quantity);
      } else {
        indexByKey.set(key, productRows.length);
        productRows.push({
          product_id: item.product_id,
          product_name: item.product_name,
          price: Number(item.price),
          quantity: Number(item.quantity),
          totalSales: Number(item.price) * Number(item.quantity),
        });
      }
    }
  }

  return { productRows, indexByKey };
}

function foldBillLinesIntoProducts(productRows, indexByKey, taxInvoices) {
  for (const invoice of taxInvoices ?? []) {
    for (const line of invoice.lines ?? []) {
      const key = productRateKey(line.product_id, line.rate);
      const existingIndex = indexByKey.get(key);
      if (existingIndex !== undefined) {
        const row = productRows[existingIndex];
        row.quantity += line.quantity;
        row.totalSales += line.price;
      } else {
        indexByKey.set(key, productRows.length);
        productRows.push({
          product_id: line.product_id,
          product_name: line.current_product_name,
          price: line.rate,
          quantity: line.quantity,
          totalSales: line.price,
        });
      }
    }
  }
}

function compareStoredBillText(left, right) {
  if (left < right) {
    return -1;
  }
  if (left > right) {
    return 1;
  }
  return 0;
}

function compareBillSerialParts(thirdA, thirdB) {
  const aDigits = /^\d+$/.test(thirdA);
  const bDigits = /^\d+$/.test(thirdB);
  if (aDigits && bDigits) {
    const aInt = BigInt(thirdA);
    const bInt = BigInt(thirdB);
    if (aInt < bInt) {
      return -1;
    }
    if (aInt > bInt) {
      return 1;
    }
    return compareStoredBillText(thirdA, thirdB);
  }
  if (aDigits && !bDigits) {
    return -1;
  }
  if (!aDigits && bDigits) {
    return 1;
  }
  return compareStoredBillText(thirdA, thirdB);
}

function compareClientReportTaxInvoices(a, b) {
  const dateA = normalizeBillCalendarDate(a.bill_date);
  const dateB = normalizeBillCalendarDate(b.bill_date);
  if (dateA !== dateB) {
    return dateA < dateB ? -1 : 1;
  }

  const partsA = splitBillNumber(a.bill_number);
  const partsB = splitBillNumber(b.bill_number);
  if (!partsA && !partsB) {
    return compareStoredBillText(String(a.bill_number ?? ""), String(b.bill_number ?? ""));
  }
  if (!partsA) {
    return 1;
  }
  if (!partsB) {
    return -1;
  }

  const seriesOrder = compareStoredBillText(partsA[0], partsB[0]);
  if (seriesOrder !== 0) {
    return seriesOrder;
  }
  const yearOrder = compareStoredBillText(partsA[1], partsB[1]);
  if (yearOrder !== 0) {
    return yearOrder;
  }
  return compareBillSerialParts(partsA[2], partsB[2]);
}

function sortTaxInvoicesForClientReport(rawInvoices) {
  return [...(rawInvoices ?? [])].sort(compareClientReportTaxInvoices);
}

function mapTaxInvoicesForPayload(rawInvoices) {
  return (rawInvoices ?? []).map((invoice) => {
    const lines = normalizeLines(invoice.lines);
    const totalFirki = lines.reduce((sum, line) => sum + line.quantity, 0);
    const rawTaxShape = invoice.tax_shape;
    const taxShape =
      rawTaxShape === null ||
      rawTaxShape === undefined ||
      String(rawTaxShape).trim() === ""
        ? null
        : String(rawTaxShape);
    return {
      bill_number: invoice.bill_number,
      bill_date: normalizeBillCalendarDate(invoice.bill_date),
      bill_date_display: formatClientReportBillDate(invoice.bill_date),
      total_value: Number(invoice.total_value),
      total_bill: Number(invoice.total_bill) || 0,
      tax_shape: taxShape,
      total_firki: totalFirki,
      tax_rows: buildClientReportBillTaxRows({
        tax_shape: taxShape,
        total_bill: invoice.total_bill,
        lines,
      }),
      lines: lines.map((line) => ({
        product_id: line.product_id,
        product_name: line.product_name,
        current_product_name: line.current_product_name,
        quantity: line.quantity,
        rate: line.rate,
        price: line.price,
      })),
    };
  });
}

export function assembleClientReport({ orders = [], taxInvoices: rawTaxInvoices = [] } = {}) {
  const taxInvoices = mapTaxInvoicesForPayload(sortTaxInvoicesForClientReport(rawTaxInvoices));
  const { productRows, indexByKey } = buildProductRowsFromOrders(orders);
  foldBillLinesIntoProducts(productRows, indexByKey, taxInvoices);

  return {
    product_rows: productRows,
    tax_invoices: taxInvoices,
  };
}