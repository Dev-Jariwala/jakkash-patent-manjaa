import { randomInt } from "node:crypto";
import {
  ProductDisplayOrderReorderError,
  ProductInactiveError,
  ProductNotFoundError,
  ProductTaxCodeCategoryMismatchError,
  ProductTaxCodeNotFoundError,
  ProductValidationError,
} from "./productErrors.js";

const PRODUCT_BARCODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function generateProductBarcode() {
  let code = "";
  for (let i = 0; i < 8; i += 1) {
    code += PRODUCT_BARCODE_ALPHABET[randomInt(PRODUCT_BARCODE_ALPHABET.length)];
  }
  return code;
}

async function assignProductBarcode(deps, collectionId) {
  const rows = await deps.listProductsForCollectionCopy(collectionId);
  const taken = new Set(rows.map((row) => (row.barcode ? String(row.barcode) : null)).filter(Boolean));
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = generateProductBarcode();
    if (!taken.has(code)) {
      return code;
    }
  }
  throw new ProductValidationError("Could not assign a Product barcode");
}

export const PRODUCT_SORT_FIELDS = {
  sr_no: "sr_no",
  display_position: "display_position",
  product_name: "product_name",
  wholesale_price: "wholesale_price",
  retail_price: "retail_price",
  stock_in_hand: "stock_in_hand",
  total_stock: "total_stock",
  is_labour: "is_labour",
  created_at: "created_at",
  updated_at: "updated_at",
};

const DEFAULT_PRODUCT_SORT_FIELD = "sr_no";
const PRODUCT_LIST_STATUSES = new Set(["active", "inactive", "all"]);

export function resolveProductListStatus(status) {
  if (status === undefined || status === null || String(status).trim() === "") {
    return "active";
  }
  const value = String(status).trim().toLowerCase();
  return PRODUCT_LIST_STATUSES.has(value) ? value : "active";
}

export function resolveProductsListOrdering({ sortField, sortOrder }) {
  const column = Object.hasOwn(PRODUCT_SORT_FIELDS, String(sortField ?? ""))
    ? PRODUCT_SORT_FIELDS[sortField]
    : DEFAULT_PRODUCT_SORT_FIELD;

  return {
    column,
    direction: String(sortOrder ?? "asc").toLowerCase() === "asc" ? "ASC" : "DESC",
  };
}

export function resolveProductsListPagination({ page, limit }) {
  const parsedPage = Number.parseInt(page, 10);
  if (parsedPage === -1) {
    return { unpaged: true, page: -1, limit: null, offset: null };
  }

  const safePage = Math.max(1, parsedPage || 1);
  const safeLimit = Math.max(1, Number.parseInt(limit, 10) || 10);

  return {
    unpaged: false,
    page: safePage,
    limit: safeLimit,
    offset: (safePage - 1) * safeLimit,
  };
}

function parseIsLabour(raw) {
  if (raw === true || raw === 1 || raw === "1") {
    return true;
  }
  if (raw === false || raw === 0 || raw === "0") {
    return false;
  }
  throw new ProductValidationError("is_labour must be 0 or 1");
}

function parseProductName(raw) {
  if (raw === undefined || raw === null || String(raw).trim().length === 0) {
    throw new ProductValidationError("Product name is required");
  }
  return String(raw).trim();
}

function parsePrice(raw, label) {
  if (raw === undefined || raw === null || raw === "") {
    throw new ProductValidationError(`${label} is required`);
  }
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    throw new ProductValidationError(`${label} must be a positive number`);
  }
  return value;
}

function parseTaxCodeId(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === "") {
    return null;
  }
  return String(raw).trim();
}

function expectedTaxCodeType(isLabour) {
  return isLabour ? "SAC" : "HSN";
}

export function productIsActive(product) {
  const value = product?.is_active;
  if (value === undefined || value === null || value === "") {
    return true;
  }
  return !(value === false || value === 0 || value === "0" || value === "false");
}

function parseIsActive(raw) {
  if (raw === undefined || raw === null || raw === "") {
    return true;
  }
  if (raw === true || raw === 1 || raw === "1" || raw === "true") {
    return true;
  }
  if (raw === false || raw === 0 || raw === "0" || raw === "false") {
    return false;
  }
  throw new ProductValidationError("is_active must be 0 or 1");
}

export function assertProductMayBeNewlyChosen(product, { alreadyOnDocument = false } = {}) {
  if (alreadyOnDocument) {
    return;
  }
  if (!productIsActive(product)) {
    throw new ProductInactiveError();
  }
}

function assertTaxCodeMatchesCategory(isLabour, taxCodeType) {
  if (taxCodeType !== expectedTaxCodeType(isLabour)) {
    throw new ProductTaxCodeCategoryMismatchError();
  }
}

async function resolveTaxCode(deps, taxCodeId) {
  const taxCode = await deps.getTaxCodeById(taxCodeId);
  if (!taxCode) {
    throw new ProductTaxCodeNotFoundError();
  }
  return taxCode;
}

async function resolveOptionalTaxCode(deps, isLabour, rawTaxCodeId) {
  const taxCodeId = parseTaxCodeId(rawTaxCodeId);
  if (!taxCodeId) {
    return { taxCodeId: null, taxCode: null };
  }
  const taxCode = await resolveTaxCode(deps, taxCodeId);
  assertTaxCodeMatchesCategory(isLabour, taxCode.type);
  return { taxCodeId, taxCode };
}

export function formatProductRow(row, taxCode = null) {
  const type = taxCode?.type ?? row.tax_code_type ?? null;
  const code = taxCode?.code ?? row.tax_code_code ?? null;
  const description = taxCode?.description ?? row.tax_code_description ?? null;

  return {
    sr_no: row.sr_no,
    display_position: row.display_position != null ? Number(row.display_position) : null,
    product_id: row.product_id,
    collection_id: row.collection_id,
    product_name: row.product_name,
    wholesale_price: row.wholesale_price != null ? Number(row.wholesale_price) : null,
    retail_price: row.retail_price != null ? Number(row.retail_price) : null,
    stock_in_hand: row.stock_in_hand,
    total_stock: row.total_stock,
    is_labour: Boolean(row.is_labour),
    is_active: productIsActive(row),
    is_delete: Boolean(row.is_delete),
    created_at: row.created_at,
    updated_at: row.updated_at,
    tax_code_id: row.tax_code_id ?? null,
    tax_code_type: row.tax_code_id ? type : null,
    tax_code_code: row.tax_code_id ? code : null,
    tax_code_description: row.tax_code_id ? description : null,
    barcode: row.barcode ? String(row.barcode) : null,
  };
}

async function formatProductWithTaxCode(deps, row) {
  if (!row?.tax_code_id) {
    return formatProductRow(row);
  }
  const taxCode = await deps.getTaxCodeById(row.tax_code_id);
  return formatProductRow(row, taxCode);
}

export async function createProduct(deps, collectionId, rawInput) {
  const productName = parseProductName(rawInput?.product_name);
  const wholesalePrice = parsePrice(rawInput?.wholesale_price, "Wholesale price");
  const retailPrice = parsePrice(rawInput?.retail_price, "Retail price");
  const isLabour = parseIsLabour(rawInput?.is_labour);
  const isActive = parseIsActive(rawInput?.is_active);
  const { taxCodeId, taxCode } = await resolveOptionalTaxCode(
    deps,
    isLabour,
    rawInput?.tax_code_id
  );

  const displayPosition = await deps.getNextDisplayPosition(collectionId);
  const barcode = isLabour ? null : await assignProductBarcode(deps, collectionId);

  const row = await deps.insertProduct({
    collection_id: collectionId,
    product_name: productName,
    wholesale_price: wholesalePrice,
    retail_price: retailPrice,
    is_labour: isLabour,
    is_active: isActive,
    tax_code_id: taxCodeId,
    stock_in_hand: 0,
    total_stock: 0,
    display_position: displayPosition,
    barcode,
  });

  return formatProductRow(row, taxCode);
}

export async function updateProduct(deps, productId, rawInput) {
  const id = String(productId ?? "").trim();
  if (!id) {
    throw new ProductValidationError("product_id is required");
  }

  const existing = await deps.getProductById(id);
  if (!existing) {
    throw new ProductNotFoundError();
  }

  const productName = parseProductName(rawInput?.product_name);
  const wholesalePrice = parsePrice(rawInput?.wholesale_price, "Wholesale price");
  const retailPrice = parsePrice(rawInput?.retail_price, "Retail price");
  const isLabour = parseIsLabour(rawInput?.is_labour);
  const isActive = parseIsActive(rawInput?.is_active);
  const { taxCodeId, taxCode } = await resolveOptionalTaxCode(
    deps,
    isLabour,
    rawInput?.tax_code_id
  );
  const storedBarcode = existing.barcode ? String(existing.barcode) : null;
  const barcode =
    isLabour || storedBarcode
      ? storedBarcode
      : await assignProductBarcode(deps, existing.collection_id);

  const row = await deps.updateProduct(id, {
    product_name: productName,
    wholesale_price: wholesalePrice,
    retail_price: retailPrice,
    is_labour: isLabour,
    is_active: isActive,
    tax_code_id: taxCodeId,
    barcode,
  });

  return formatProductRow(row, taxCode);
}

export async function getProduct(deps, productId) {
  const id = String(productId ?? "").trim();
  if (!id) {
    throw new ProductValidationError("product_id is required");
  }
  const row = await deps.getProductById(id);
  if (!row) {
    return null;
  }
  return formatProductWithTaxCode(deps, row);
}

export async function copyProductsToCollection(deps, sourceCollectionId, targetCollectionId) {
  const sourceId = String(sourceCollectionId ?? "").trim();
  const targetId = String(targetCollectionId ?? "").trim();
  if (!sourceId) {
    throw new ProductValidationError("source collection_id is required");
  }
  if (!targetId) {
    throw new ProductValidationError("target collection_id is required");
  }

  const rows = await deps.listProductsForCollectionCopy(sourceId);
  const copied = [];
  let displayPosition = 0;

  for (const row of rows) {
    if (!productIsActive(row)) {
      continue;
    }
    displayPosition += 1;
    const inserted = await deps.insertProduct({
      collection_id: targetId,
      product_name: row.product_name,
      wholesale_price: 0,
      retail_price: 0,
      stock_in_hand: 0,
      total_stock: 0,
      is_labour: Boolean(row.is_labour),
      is_active: productIsActive(row),
      tax_code_id: row.tax_code_id ?? null,
      display_position: displayPosition,
      barcode: row.barcode ? String(row.barcode) : null,
    });
    copied.push(await formatProductWithTaxCode(deps, inserted));
  }

  return copied;
}

export async function listProducts(
  deps,
  { collectionId, page, limit, search, sortField, sortOrder, status }
) {
  const pagination = resolveProductsListPagination({ page, limit });
  const { column, direction } = resolveProductsListOrdering({ sortField, sortOrder });
  const listStatus = resolveProductListStatus(status);

  const { rows, totalCount } = await deps.listProducts({
    collectionId,
    search,
    sortColumn: column,
    sortDirection: direction,
    unpaged: pagination.unpaged,
    limit: pagination.limit,
    offset: pagination.offset,
    status: listStatus,
  });
  const products = await Promise.all(rows.map((row) => formatProductWithTaxCode(deps, row)));
  return { products, totalCount, pagination };
}

export async function listProductsInDisplayOrder(deps, collectionId, { status = "all" } = {}) {
  return listProducts(deps, {
    collectionId,
    page: -1,
    search: "",
    sortField: "display_position",
    sortOrder: "asc",
    status,
  });
}

function parseReorderProductIds(rawProductIds) {
  if (!Array.isArray(rawProductIds)) {
    throw new ProductValidationError("product_ids must be an array");
  }
  return rawProductIds.map((value, index) => {
    const id = String(value ?? "").trim();
    if (!id) {
      throw new ProductValidationError(`product_ids[${index}] is required`);
    }
    return id;
  });
}

function assertReorderMatchesCollection(collectionProductIds, requestedProductIds) {
  if (requestedProductIds.length !== collectionProductIds.length) {
    throw new ProductDisplayOrderReorderError();
  }

  const collectionSet = new Set(collectionProductIds);
  const seen = new Set();

  for (const productId of requestedProductIds) {
    if (!collectionSet.has(productId)) {
      throw new ProductDisplayOrderReorderError();
    }
    if (seen.has(productId)) {
      throw new ProductDisplayOrderReorderError();
    }
    seen.add(productId);
  }
}

export async function reorderProductDisplayOrder(deps, collectionId, rawProductIds) {
  const id = String(collectionId ?? "").trim();
  if (!id) {
    throw new ProductValidationError("collection_id is required");
  }

  const productIds = parseReorderProductIds(rawProductIds);
  const rows = await deps.listProductsForCollectionCopy(id);
  const collectionProductIds = rows.map((row) => row.product_id);

  assertReorderMatchesCollection(collectionProductIds, productIds);
  await deps.reorderProductDisplayOrder(id, productIds);

  return listProductsInDisplayOrder(deps, id);
}
