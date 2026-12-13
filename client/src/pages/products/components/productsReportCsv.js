export const PRODUCTS_REPORT_CSV_FILENAME = "products-report.csv";

const CSV_COLUMNS = [
  { label: "Product Name", key: "product_name", kind: "text" },
  { label: "Wholesale Quantity", key: "wholesale_quantity", kind: "number" },
  { label: "Wholesale Amount", key: "wholesale_amount", kind: "number" },
  { label: "Retail Quantity", key: "retail_quantity", kind: "number" },
  { label: "Retail Amount", key: "retail_amount", kind: "number" },
  { label: "Total Quantity", key: "total_quantity", kind: "number" },
  { label: "Total Amount", key: "total_amount", kind: "number" },
  { label: "Barcode", key: "barcode", kind: "barcode" },
];

const csvTextCell = (value) => {
  const text = value == null ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
};

const csvPlainNumber = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return "0";
  }
  return String(number);
};

const csvBarcodeCell = (barcode) => {
  if (barcode == null || barcode === "") {
    return '""';
  }
  const text = String(barcode);
  const escaped = text.replaceAll('"', '""');
  if (/^\d+$/.test(text)) {
    return `"\t${escaped}"`;
  }
  return `"${escaped}"`;
};

const safeNumber = (value) => {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
};

export function mapProductsReportRows(products) {
  return (
    products?.map((product) => {
      const wholesaleQuantity =
        safeNumber(product.wholesale_quantity) + safeNumber(product.bill_quantity);
      const wholesaleAmount =
        safeNumber(product.wholesale_amount) + safeNumber(product.bill_amount);
      const retailQuantity = safeNumber(product.retail_quantity);
      const retailAmount = safeNumber(product.retail_amount);
      return {
        ...product,
        wholesale_quantity: wholesaleQuantity,
        wholesale_amount: wholesaleAmount,
        total_quantity: wholesaleQuantity + retailQuantity,
        total_amount: wholesaleAmount + retailAmount,
      };
    }) ?? []
  );
}

function cellValue(row, column) {
  if (column.key === "total_quantity") {
    return (
      row.total_quantity ??
      Number(row.wholesale_quantity) + Number(row.retail_quantity)
    );
  }
  if (column.key === "total_amount") {
    return (
      row.total_amount ?? Number(row.wholesale_amount) + Number(row.retail_amount)
    );
  }
  return row[column.key];
}

export function buildProductsReportCsv(rows) {
  const header = CSV_COLUMNS.map((column) => csvTextCell(column.label)).join(",");
  const body =
    rows?.map((row) =>
      CSV_COLUMNS.map((column) => {
        const value = cellValue(row, column);
        if (column.kind === "number") {
          return csvPlainNumber(value);
        }
        if (column.kind === "barcode") {
          return csvBarcodeCell(value);
        }
        return csvTextCell(value);
      }).join(",")
    ) ?? [];

  return [header, ...body].join("\n");
}

export function downloadProductsReportCsv(rows) {
  if (!rows?.length) {
    return;
  }
  const csv = buildProductsReportCsv(rows);
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = PRODUCTS_REPORT_CSV_FILENAME;
  link.click();
  URL.revokeObjectURL(url);
}