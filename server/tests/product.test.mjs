import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  assertProductMayBeNewlyChosen,
  copyProductsToCollection,
  createProduct,
  getProduct,
  listProducts,
  listProductsInDisplayOrder,
  reorderProductDisplayOrder,
  updateProduct,
} from "../services/product.js";
import {
  ProductDisplayOrderReorderError,
  ProductInactiveError,
  ProductTaxCodeCategoryMismatchError,
  ProductTaxCodeNotFoundError,
} from "../services/productErrors.js";
import {
  createProductWorld,
  validProductPayload,
} from "./helpers/productWorld.mjs";
import { sortProductsForSeed } from "../services/productDisplayOrder.js";

const collectionId = "c1";
const sourceCollectionId = "default-collection";
const targetCollectionId = "2026-collection";

describe("copyProductsToCollection", () => {
  it("copies Cotton as Product with the same HSN and with prices and stock at 0", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Cotton fabric",
    });
    world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Cotton",
      wholesale_price: 250,
      retail_price: 300,
      stock_in_hand: 40,
      total_stock: 100,
      is_labour: false,
      tax_code_id: hsn.tax_code_id,
    });

    const copied = await copyProductsToCollection(
      world.deps,
      sourceCollectionId,
      targetCollectionId
    );

    assert.equal(copied.length, 1);
    const cotton = copied[0];
    assert.equal(cotton.product_name, "Cotton");
    assert.equal(cotton.is_labour, false);
    assert.equal(cotton.tax_code_id, hsn.tax_code_id);
    assert.equal(cotton.tax_code_type, "HSN");
    assert.equal(cotton.tax_code_code, "5209");
    assert.equal(cotton.wholesale_price, 0);
    assert.equal(cotton.retail_price, 0);
    assert.equal(cotton.stock_in_hand, 0);
    assert.equal(cotton.total_stock, 0);
  });

  it("copies Stitching as Labour with the same SAC and with prices and stock at 0", async () => {
    const world = createProductWorld();
    const sac = world.insertTaxCode({
      type: "SAC",
      code: "998821",
      description: "Embroidery services",
    });
    world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Stitching",
      wholesale_price: 80,
      retail_price: 120,
      stock_in_hand: 5,
      total_stock: 5,
      is_labour: true,
      tax_code_id: sac.tax_code_id,
    });

    const copied = await copyProductsToCollection(
      world.deps,
      sourceCollectionId,
      targetCollectionId
    );

    assert.equal(copied.length, 1);
    const stitching = copied[0];
    assert.equal(stitching.is_labour, true);
    assert.equal(stitching.tax_code_id, sac.tax_code_id);
    assert.equal(stitching.tax_code_type, "SAC");
    assert.equal(stitching.tax_code_code, "998821");
    assert.equal(stitching.wholesale_price, 0);
    assert.equal(stitching.retail_price, 0);
    assert.equal(stitching.stock_in_hand, 0);
    assert.equal(stitching.total_stock, 0);
  });

  it("copies a product with no tax code without one", async () => {
    const world = createProductWorld();
    world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Legacy",
      tax_code_id: null,
    });

    const copied = await copyProductsToCollection(
      world.deps,
      sourceCollectionId,
      targetCollectionId
    );

    assert.equal(copied.length, 1);
    assert.equal(copied[0].tax_code_id, null);
    assert.equal(copied[0].tax_code_type, null);
    assert.equal(copied[0].tax_code_code, null);

    const { products } = await listProducts(world.deps, {
      collectionId: targetCollectionId,
      page: 1,
      limit: 10,
      search: "",
    });
    const legacy = products.find((p) => p.product_name === "Legacy");
    assert.equal(legacy.tax_code_code, null);
  });

  it("lets two products that share an HSN both keep it", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Cotton",
    });
    world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Cotton A",
      tax_code_id: hsn.tax_code_id,
    });
    world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Cotton B",
      tax_code_id: hsn.tax_code_id,
    });

    const copied = await copyProductsToCollection(
      world.deps,
      sourceCollectionId,
      targetCollectionId
    );

    assert.equal(copied.length, 2);
    assert.ok(copied.every((p) => p.tax_code_id === hsn.tax_code_id));
  });

  it("copies a name that contains a quote intact", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Cotton",
    });
    const quotedName = `Cotton "special", blend`;
    world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: quotedName,
      tax_code_id: hsn.tax_code_id,
    });

    const copied = await copyProductsToCollection(
      world.deps,
      sourceCollectionId,
      targetCollectionId
    );

    assert.equal(copied[0].product_name, quotedName);
  });

  it("leaves the source collection unchanged", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Cotton",
    });
    const source = world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Cotton",
      wholesale_price: 200,
      retail_price: 240,
      stock_in_hand: 15,
      total_stock: 50,
      is_labour: false,
      tax_code_id: hsn.tax_code_id,
    });

    await copyProductsToCollection(world.deps, sourceCollectionId, targetCollectionId);

    const unchanged = await getProduct(world.deps, source.product_id);
    assert.equal(unchanged.wholesale_price, 200);
    assert.equal(unchanged.retail_price, 240);
    assert.equal(unchanged.stock_in_hand, 15);
    assert.equal(unchanged.total_stock, 50);
    assert.equal(unchanged.is_labour, false);
    assert.equal(unchanged.tax_code_id, hsn.tax_code_id);
  });

  it("copies active products only and leaves an inactive product out, even when it has a tax code", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Cotton fabric",
    });
    const sac = world.insertTaxCode({
      type: "SAC",
      code: "998821",
      description: "Embroidery services",
    });
    const inactiveGoods = world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Old dye",
      wholesale_price: 90,
      retail_price: 110,
      stock_in_hand: 12,
      total_stock: 30,
      is_labour: false,
      is_active: false,
      tax_code_id: hsn.tax_code_id,
    });
    const inactiveLabour = world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Old stitching",
      wholesale_price: 70,
      retail_price: 95,
      stock_in_hand: 4,
      total_stock: 4,
      is_labour: true,
      is_active: false,
      tax_code_id: sac.tax_code_id,
    });
    const active = world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Plain cloth",
      wholesale_price: 40,
      retail_price: 55,
      stock_in_hand: 8,
      total_stock: 20,
      is_labour: false,
      is_active: true,
      tax_code_id: null,
    });

    const copied = await copyProductsToCollection(
      world.deps,
      sourceCollectionId,
      targetCollectionId
    );

    assert.equal(copied.length, 1);
    const plain = copied[0];
    assert.equal(plain.product_name, "Plain cloth");
    assert.equal(plain.is_active, true);
    assert.equal(plain.tax_code_id, null);
    assert.equal(plain.tax_code_type, null);
    assert.equal(plain.tax_code_code, null);
    assert.equal(plain.wholesale_price, 0);
    assert.equal(plain.retail_price, 0);
    assert.equal(plain.stock_in_hand, 0);
    assert.equal(plain.total_stock, 0);
    assert.ok(copied.every((product) => product.product_name !== "Old dye"));
    assert.ok(copied.every((product) => product.product_name !== "Old stitching"));

    const sourceGoods = await getProduct(world.deps, inactiveGoods.product_id);
    assert.equal(sourceGoods.is_active, false);
    assert.equal(sourceGoods.tax_code_id, hsn.tax_code_id);
    assert.equal(sourceGoods.tax_code_code, "5209");
    assert.equal(sourceGoods.wholesale_price, 90);
    assert.equal(sourceGoods.retail_price, 110);
    assert.equal(sourceGoods.stock_in_hand, 12);
    assert.equal(sourceGoods.total_stock, 30);

    const sourceLabour = await getProduct(world.deps, inactiveLabour.product_id);
    assert.equal(sourceLabour.is_active, false);
    assert.equal(sourceLabour.is_labour, true);
    assert.equal(sourceLabour.tax_code_id, sac.tax_code_id);
    assert.equal(sourceLabour.tax_code_code, "998821");

    const sourceActive = await getProduct(world.deps, active.product_id);
    assert.equal(sourceActive.is_active, true);
    assert.equal(sourceActive.tax_code_id, null);
    assert.equal(sourceActive.wholesale_price, 40);
    assert.equal(sourceActive.retail_price, 55);
    assert.equal(sourceActive.stock_in_hand, 8);
    assert.equal(sourceActive.total_stock, 20);
  });

  it("creates no products when the source collection is empty", async () => {
    const world = createProductWorld();

    const copied = await copyProductsToCollection(
      world.deps,
      sourceCollectionId,
      targetCollectionId
    );

    assert.equal(copied.length, 0);
    const { totalCount } = await listProducts(world.deps, {
      collectionId: targetCollectionId,
      page: 1,
      limit: 10,
      search: "",
    });
    assert.equal(totalCount, 0);
  });

  it("copies products and does not take a bill year", async () => {
    const world = createProductWorld();
    world.seedCollection({ collection_id: sourceCollectionId, bill_year: "2025" });
    world.seedCollection({ collection_id: targetCollectionId, bill_year: null });
    world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Cotton",
    });

    const copied = await copyProductsToCollection(
      world.deps,
      sourceCollectionId,
      targetCollectionId
    );

    assert.deepEqual(
      {
        products: copied.map((row) => row.product_name),
        bill_year: world.collectionsById.get(targetCollectionId).bill_year,
      },
      { products: ["Cotton"], bill_year: null }
    );
  });
});

describe("Product barcode", () => {
  it("assigns one Product barcode to a new physical Product", async () => {
    const world = createProductWorld();

    const saved = await createProduct(world.deps, collectionId, {
      ...validProductPayload({ product_name: "9/900 READY FIRKI" }),
      barcode: "TYPED-BY-OPERATOR",
    });

    assert.match(saved.barcode, /^[0-9A-HJ-KMNP-TV-Z]{8}$/);
    assert.notEqual(saved.barcode, saved.product_name);
    assert.notEqual(saved.barcode, saved.product_id);
    assert.notEqual(saved.barcode, "TYPED-BY-OPERATOR");
    assert.doesNotMatch(saved.barcode, /^\d{13}$/);
  });

  it("assigns one Product barcode to a new Labour Product and ignores a typed code", async () => {
    const world = createProductWorld();

    const saved = await createProduct(world.deps, collectionId, {
      ...validProductPayload({ product_name: "Stitching" }),
      is_labour: 1,
      barcode: "TYPED-BY-OPERATOR",
    });

    assert.match(saved.barcode, /^[0-9A-HJ-KMNP-TV-Z]{8}$/);
    assert.notEqual(saved.barcode, saved.product_name);
    assert.notEqual(saved.barcode, saved.product_id);
    assert.notEqual(saved.barcode, "TYPED-BY-OPERATOR");
    assert.doesNotMatch(saved.barcode, /^\d{13}$/);
    assert.equal(saved.is_labour, true);
  });

  it("leaves the Product barcode unchanged when the name, prices, tax code, or active state change", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Cotton fabric",
    });
    const otherHsn = world.insertTaxCode({
      type: "HSN",
      code: "5210",
      description: "Other cotton",
    });

    const created = await createProduct(world.deps, collectionId, {
      ...validProductPayload({
        product_name: "Cotton",
        tax_code_id: hsn.tax_code_id,
        wholesale_price: 100,
        retail_price: 120,
      }),
      is_active: 1,
    });

    const updated = await updateProduct(world.deps, created.product_id, {
      product_name: "Cotton renamed",
      wholesale_price: 10,
      retail_price: 12,
      tax_code_id: otherHsn.tax_code_id,
      is_labour: 0,
      is_active: 0,
      barcode: "REGENERATED",
    });

    assert.equal(updated.barcode, created.barcode);
    assert.equal(updated.product_name, "Cotton renamed");
    assert.equal(updated.wholesale_price, 10);
    assert.equal(updated.retail_price, 12);
    assert.equal(updated.tax_code_id, otherHsn.tax_code_id);
    assert.equal(updated.is_active, false);
  });

  it("keeps the Product barcode when a collection is copied, starts prices and stock at zero, and leaves an inactive product out", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Cotton fabric",
    });
    world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Cotton",
      wholesale_price: 250,
      retail_price: 300,
      stock_in_hand: 40,
      total_stock: 100,
      is_labour: false,
      is_active: true,
      tax_code_id: hsn.tax_code_id,
      barcode: "C0TT0N01",
    });
    world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Old Cotton",
      wholesale_price: 80,
      retail_price: 90,
      stock_in_hand: 4,
      total_stock: 4,
      is_labour: false,
      is_active: false,
      tax_code_id: hsn.tax_code_id,
      barcode: "0LDC0TTN",
    });

    const copied = await copyProductsToCollection(
      world.deps,
      sourceCollectionId,
      targetCollectionId
    );

    assert.equal(copied.length, 1);
    assert.equal(copied[0].product_name, "Cotton");
    assert.equal(copied[0].barcode, "C0TT0N01");
    assert.equal(copied[0].wholesale_price, 0);
    assert.equal(copied[0].retail_price, 0);
    assert.equal(copied[0].stock_in_hand, 0);
    assert.equal(copied[0].total_stock, 0);

    const { products } = await listProducts(world.deps, {
      collectionId: targetCollectionId,
      page: 1,
      limit: 10,
      search: "",
      status: "all",
    });
    assert.equal(products.some((product) => product.product_name === "Old Cotton"), false);
  });

  it("gives two physical Products in one collection different Product barcodes", async () => {
    const world = createProductWorld();

    const first = await createProduct(world.deps, collectionId, {
      ...validProductPayload({ product_name: "Cotton A" }),
    });
    const second = await createProduct(world.deps, collectionId, {
      ...validProductPayload({ product_name: "Cotton B" }),
    });

    assert.notEqual(first.barcode, second.barcode);
    assert.match(first.barcode, /^[0-9A-HJ-KMNP-TV-Z]{8}$/);
    assert.match(second.barcode, /^[0-9A-HJ-KMNP-TV-Z]{8}$/);
  });

  it("keeps the stored Product barcode when a physical Product becomes Labour", async () => {
    const world = createProductWorld();
    const sac = world.insertTaxCode({
      type: "SAC",
      code: "998821",
      description: "Embroidery services",
    });
    const created = await createProduct(world.deps, collectionId, validProductPayload());

    const updated = await updateProduct(world.deps, created.product_id, {
      ...validProductPayload({
        product_name: "Stitching",
        tax_code_id: sac.tax_code_id,
      }),
      is_labour: 1,
    });

    assert.equal(updated.is_labour, true);
    assert.equal(updated.barcode, created.barcode);
  });

  it("assigns a Product barcode when a saved row still has none, whether Labour or category Product", async () => {
    const world = createProductWorld();
    const sac = world.insertTaxCode({
      type: "SAC",
      code: "998821",
      description: "Embroidery services",
    });
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Cotton fabric",
    });
    const blankLabour = world.seedProduct({
      collection_id: collectionId,
      product_name: "Old Stitching",
      wholesale_price: 50,
      retail_price: 60,
      is_labour: true,
      is_active: false,
      tax_code_id: sac.tax_code_id,
      barcode: null,
    });
    const blankProduct = world.seedProduct({
      collection_id: collectionId,
      product_name: "Mystery Cotton",
      wholesale_price: 10,
      retail_price: 12,
      is_labour: false,
      is_active: true,
      tax_code_id: hsn.tax_code_id,
      barcode: null,
    });

    const labourFilled = await updateProduct(world.deps, blankLabour.product_id, {
      ...validProductPayload({
        product_name: "Old Stitching",
        tax_code_id: sac.tax_code_id,
        wholesale_price: 50,
        retail_price: 60,
      }),
      is_labour: 1,
      is_active: 0,
    });
    assert.match(labourFilled.barcode, /^[0-9A-HJ-KMNP-TV-Z]{8}$/);

    const productFilled = await updateProduct(world.deps, blankProduct.product_id, {
      ...validProductPayload({
        product_name: "Mystery Cotton",
        tax_code_id: hsn.tax_code_id,
      }),
      is_labour: 0,
    });
    assert.match(productFilled.barcode, /^[0-9A-HJ-KMNP-TV-Z]{8}$/);

    const labourToProduct = await updateProduct(world.deps, labourFilled.product_id, {
      ...validProductPayload({
        product_name: "Cotton service",
        tax_code_id: hsn.tax_code_id,
      }),
      is_labour: 0,
    });
    assert.equal(labourToProduct.barcode, labourFilled.barcode);

    const productToLabour = await updateProduct(world.deps, productFilled.product_id, {
      ...validProductPayload({
        product_name: "Stitching service",
        tax_code_id: sac.tax_code_id,
      }),
      is_labour: 1,
    });
    assert.equal(productToLabour.barcode, productFilled.barcode);
  });

  it("gives two Labour Products in one collection different Product barcodes", async () => {
    const world = createProductWorld();

    const first = await createProduct(world.deps, collectionId, {
      ...validProductPayload({ product_name: "Stitching A" }),
      is_labour: 1,
    });
    const second = await createProduct(world.deps, collectionId, {
      ...validProductPayload({ product_name: "Stitching B" }),
      is_labour: 1,
    });

    assert.notEqual(first.barcode, second.barcode);
    assert.match(first.barcode, /^[0-9A-HJ-KMNP-TV-Z]{8}$/);
    assert.match(second.barcode, /^[0-9A-HJ-KMNP-TV-Z]{8}$/);
  });

  it("keeps a Labour Product barcode on copy while prices and stock start at zero", async () => {
    const world = createProductWorld();
    const sac = world.insertTaxCode({
      type: "SAC",
      code: "998821",
      description: "Embroidery services",
    });
    world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Stitching",
      wholesale_price: 80,
      retail_price: 100,
      stock_in_hand: 3,
      total_stock: 3,
      is_labour: true,
      is_active: true,
      tax_code_id: sac.tax_code_id,
      barcode: "L4B0UR01",
    });
    world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Retired Stitching",
      wholesale_price: 40,
      retail_price: 50,
      stock_in_hand: 1,
      total_stock: 1,
      is_labour: true,
      is_active: false,
      tax_code_id: sac.tax_code_id,
      barcode: "0LDL4B02",
    });

    const copied = await copyProductsToCollection(
      world.deps,
      sourceCollectionId,
      targetCollectionId
    );

    assert.equal(copied.length, 1);
    assert.equal(copied[0].product_name, "Stitching");
    assert.equal(copied[0].is_labour, true);
    assert.equal(copied[0].barcode, "L4B0UR01");
    assert.equal(copied[0].wholesale_price, 0);
    assert.equal(copied[0].retail_price, 0);
    assert.equal(copied[0].stock_in_hand, 0);
    assert.equal(copied[0].total_stock, 0);
  });
});

describe("createProduct", () => {
  it("saves a Product with an HSN", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Woven fabrics of cotton",
    });

    const saved = await createProduct(world.deps, collectionId, {
      ...validProductPayload({ tax_code_id: hsn.tax_code_id }),
      is_labour: 0,
    });

    assert.equal(saved.tax_code_id, hsn.tax_code_id);
    assert.equal(saved.tax_code_type, "HSN");
    assert.equal(saved.tax_code_code, "5209");
    assert.equal(saved.tax_code_description, "Woven fabrics of cotton");
    assert.equal(saved.is_labour, false);
  });

  it("saves Labour with a SAC", async () => {
    const world = createProductWorld();
    const sac = world.insertTaxCode({
      type: "SAC",
      code: "998821",
      description: "Embroidery services",
    });

    const saved = await createProduct(world.deps, collectionId, {
      ...validProductPayload({
        product_name: "Stitching",
        tax_code_id: sac.tax_code_id,
      }),
      is_labour: 1,
    });

    assert.equal(saved.tax_code_type, "SAC");
    assert.equal(saved.tax_code_code, "998821");
    assert.equal(saved.is_labour, true);
  });

  it("saves a Product with no HSN", async () => {
    const world = createProductWorld();

    const saved = await createProduct(world.deps, collectionId, {
      product_name: "Cotton",
      wholesale_price: 100,
      retail_price: 120,
      is_labour: 0,
    });

    assert.equal(saved.tax_code_id, null);
    assert.equal(saved.tax_code_type, null);
    assert.equal(saved.tax_code_code, null);
    assert.equal(saved.tax_code_description, null);
    assert.equal(saved.is_labour, false);

    const loaded = await getProduct(world.deps, saved.product_id);
    assert.equal(loaded.tax_code_id, null);
    assert.equal(loaded.tax_code_type, null);
    assert.equal(loaded.tax_code_code, null);
  });

  it("saves Labour with no SAC", async () => {
    const world = createProductWorld();

    const saved = await createProduct(world.deps, collectionId, {
      product_name: "Stitching",
      wholesale_price: 80,
      retail_price: 120,
      is_labour: 1,
      tax_code_id: "",
    });

    assert.equal(saved.tax_code_id, null);
    assert.equal(saved.tax_code_type, null);
    assert.equal(saved.tax_code_code, null);
    assert.equal(saved.is_labour, true);

    const loaded = await getProduct(world.deps, saved.product_id);
    assert.equal(loaded.tax_code_id, null);
    assert.equal(loaded.is_labour, true);
  });

  it("rejects an unknown tax code", async () => {
    const world = createProductWorld();
    await assert.rejects(
      () =>
        createProduct(world.deps, collectionId, {
          ...validProductPayload({ tax_code_id: "missing-id" }),
        }),
      ProductTaxCodeNotFoundError
    );
  });

  it("rejects a SAC on a Product", async () => {
    const world = createProductWorld();
    const sac = world.insertTaxCode({
      type: "SAC",
      code: "998821",
      description: "Embroidery services",
    });

    await assert.rejects(
      () =>
        createProduct(world.deps, collectionId, {
          ...validProductPayload({ tax_code_id: sac.tax_code_id }),
          is_labour: 0,
        }),
      (error) => {
        assert.ok(error instanceof ProductTaxCodeCategoryMismatchError);
        assert.match(error.message, /product must use an HSN or labour must use a SAC/i);
        return true;
      }
    );
  });

  it("rejects an HSN on Labour", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Cotton",
    });

    await assert.rejects(
      () =>
        createProduct(world.deps, collectionId, {
          ...validProductPayload({ tax_code_id: hsn.tax_code_id }),
          is_labour: 1,
        }),
      ProductTaxCodeCategoryMismatchError
    );
  });

  it("allows two products to name the same tax code", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Cotton",
    });

    await createProduct(world.deps, collectionId, {
      ...validProductPayload({ product_name: "Cotton A", tax_code_id: hsn.tax_code_id }),
    });
    const second = await createProduct(world.deps, collectionId, {
      ...validProductPayload({ product_name: "Cotton B", tax_code_id: hsn.tax_code_id }),
    });

    assert.equal(second.tax_code_id, hsn.tax_code_id);
  });
});

describe("updateProduct", () => {
  it("changes which tax code the product names", async () => {
    const world = createProductWorld();
    const hsnA = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Cotton A",
    });
    const hsnB = world.insertTaxCode({
      type: "HSN",
      code: "5210",
      description: "Cotton B",
    });

    const created = await createProduct(world.deps, collectionId, {
      ...validProductPayload({ tax_code_id: hsnA.tax_code_id }),
    });

    const updated = await updateProduct(world.deps, created.product_id, {
      ...validProductPayload({ tax_code_id: hsnB.tax_code_id }),
    });

    assert.equal(updated.tax_code_id, hsnB.tax_code_id);
    assert.equal(updated.tax_code_code, "5210");
  });

  it("clears an existing HSN and reads the product back with no tax code", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Cotton",
    });
    const seeded = world.seedProduct({
      collection_id: collectionId,
      product_name: "Cotton",
      wholesale_price: 250,
      retail_price: 300,
      stock_in_hand: 40,
      total_stock: 100,
      is_labour: false,
      tax_code_id: hsn.tax_code_id,
    });

    const updated = await updateProduct(world.deps, seeded.product_id, {
      product_name: "Cotton",
      wholesale_price: 250,
      retail_price: 300,
      is_labour: 0,
      tax_code_id: "",
    });

    assert.equal(updated.tax_code_id, null);
    assert.equal(updated.tax_code_type, null);
    assert.equal(updated.tax_code_code, null);
    assert.equal(updated.tax_code_description, null);
    assert.equal(updated.product_name, "Cotton");
    assert.equal(updated.wholesale_price, 250);
    assert.equal(updated.retail_price, 300);
    assert.equal(updated.is_labour, false);
    assert.equal(updated.stock_in_hand, 40);
    assert.equal(updated.total_stock, 100);

    const loaded = await getProduct(world.deps, seeded.product_id);
    assert.equal(loaded.tax_code_id, null);
    assert.equal(loaded.tax_code_type, null);
    assert.equal(loaded.tax_code_code, null);
  });

  it("clears an existing SAC and reads the labour back with no tax code", async () => {
    const world = createProductWorld();
    const sac = world.insertTaxCode({
      type: "SAC",
      code: "998821",
      description: "Embroidery services",
    });
    const created = await createProduct(world.deps, collectionId, {
      ...validProductPayload({
        product_name: "Stitching",
        tax_code_id: sac.tax_code_id,
      }),
      is_labour: 1,
    });

    const updated = await updateProduct(world.deps, created.product_id, {
      product_name: "Stitching",
      wholesale_price: 100,
      retail_price: 120,
      is_labour: 1,
      tax_code_id: null,
    });

    assert.equal(updated.tax_code_id, null);
    assert.equal(updated.is_labour, true);

    const loaded = await getProduct(world.deps, created.product_id);
    assert.equal(loaded.tax_code_id, null);
    assert.equal(loaded.tax_code_type, null);
    assert.equal(loaded.tax_code_code, null);
  });
});

describe("getProduct and listProducts", () => {
  it("lists type and code, and a blank when the product has none", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Cotton",
    });
    await createProduct(world.deps, collectionId, {
      ...validProductPayload({ tax_code_id: hsn.tax_code_id }),
    });
    await createProduct(world.deps, collectionId, {
      product_name: "Plain",
      wholesale_price: 10,
      retail_price: 12,
      is_labour: 0,
    });
    world.seedProduct({
      collection_id: collectionId,
      product_name: "Legacy",
      tax_code_id: null,
    });

    const { products } = await listProducts(world.deps, {
      collectionId,
      page: 1,
      limit: 10,
      search: "",
    });

    const withCode = products.find((p) => p.product_name === "Cotton");
    const plain = products.find((p) => p.product_name === "Plain");
    const legacy = products.find((p) => p.product_name === "Legacy");

    assert.equal(withCode.tax_code_type, "HSN");
    assert.equal(withCode.tax_code_code, "5209");
    assert.equal(plain.tax_code_id, null);
    assert.equal(plain.tax_code_type, null);
    assert.equal(plain.tax_code_code, null);
    assert.equal(legacy.tax_code_id, null);
    assert.equal(legacy.tax_code_type, null);
    assert.equal(legacy.tax_code_code, null);
  });

  it("shows the code currently on the Masters row after that row's code is edited", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Cotton",
    });
    const created = await createProduct(world.deps, collectionId, {
      ...validProductPayload({ tax_code_id: hsn.tax_code_id }),
    });

    world.updateTaxCode(hsn.tax_code_id, {
      code: "5211",
      description: "Cotton revised",
    });

    const loaded = await getProduct(world.deps, created.product_id);
    assert.equal(loaded.tax_code_code, "5211");
    assert.equal(loaded.tax_code_description, "Cotton revised");
  });

  it("returns every product when page is -1", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Cotton",
    });
    for (let i = 0; i < 12; i += 1) {
      await createProduct(world.deps, collectionId, {
        ...validProductPayload({
          product_name: `Bulk ${i}`,
          tax_code_id: hsn.tax_code_id,
        }),
      });
    }

    const { products, totalCount } = await listProducts(world.deps, {
      collectionId,
      page: -1,
      limit: undefined,
      search: "",
    });

    assert.equal(totalCount, 12);
    assert.equal(products.length, 12);
  });

  it("still limits a normal paged request", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5210",
      description: "Cotton",
    });
    for (let i = 0; i < 8; i += 1) {
      await createProduct(world.deps, collectionId, {
        ...validProductPayload({
          product_name: `Page ${i}`,
          tax_code_id: hsn.tax_code_id,
        }),
      });
    }

    const { products, totalCount } = await listProducts(world.deps, {
      collectionId,
      page: 1,
      limit: 3,
      search: "",
    });

    assert.equal(totalCount, 8);
    assert.equal(products.length, 3);
  });

  it("lists by serial number lowest first, and stays in that order after a tax code is set", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5209",
      description: "Cotton",
    });
    const first = world.seedProduct({
      collection_id: collectionId,
      product_name: "Early serial",
      tax_code_id: hsn.tax_code_id,
      created_at: "2020-01-01T00:00:00.000Z",
    });
    const middle = world.seedProduct({
      collection_id: collectionId,
      product_name: "Edited serial",
      tax_code_id: null,
      created_at: "2024-06-01T00:00:00.000Z",
    });
    const last = world.seedProduct({
      collection_id: collectionId,
      product_name: "Late serial",
      tax_code_id: hsn.tax_code_id,
      created_at: "2022-01-01T00:00:00.000Z",
    });

    const before = await listProducts(world.deps, {
      collectionId,
      page: 1,
      limit: 10,
      search: "",
    });

    assert.equal(before.totalCount, 3);
    assert.deepEqual(
      before.products.map((product) => product.product_id),
      [first.product_id, middle.product_id, last.product_id]
    );
    assert.deepEqual(
      before.products.map((product) => product.sr_no),
      [first.sr_no, middle.sr_no, last.sr_no]
    );
    assert.ok(first.sr_no < middle.sr_no && middle.sr_no < last.sr_no);

    const updated = await updateProduct(world.deps, middle.product_id, {
      product_name: middle.product_name,
      wholesale_price: middle.wholesale_price,
      retail_price: middle.retail_price,
      is_labour: 0,
      tax_code_id: hsn.tax_code_id,
    });

    assert.equal(updated.sr_no, middle.sr_no);
    assert.equal(updated.tax_code_id, hsn.tax_code_id);

    const after = await listProducts(world.deps, {
      collectionId,
      page: 1,
      limit: 10,
      search: "",
    });

    assert.equal(after.totalCount, before.totalCount);
    assert.deepEqual(
      after.products.map((product) => product.product_id),
      [first.product_id, middle.product_id, last.product_id]
    );
    assert.equal(after.products[1].sr_no, middle.sr_no);
    assert.equal(after.products[1].tax_code_code, "5209");
  });

  it("falls back to serial number lowest first when sortField is not a real column", async () => {
    const world = createProductWorld();
    const hsn = world.insertTaxCode({
      type: "HSN",
      code: "5211",
      description: "Cotton",
    });

    const lowerSerial = world.seedProduct({
      collection_id: collectionId,
      product_name: "Lower serial",
      tax_code_id: hsn.tax_code_id,
      created_at: "2020-01-01T00:00:00.000Z",
    });
    const higherSerial = world.seedProduct({
      collection_id: collectionId,
      product_name: "Higher serial",
      tax_code_id: hsn.tax_code_id,
      created_at: "2024-01-01T00:00:00.000Z",
    });

    const { products } = await listProducts(world.deps, {
      collectionId,
      page: -1,
      search: "",
      sortField: "constructor",
    });

    assert.equal(products[0].product_id, lowerSerial.product_id);
    assert.equal(products[1].product_id, higherSerial.product_id);
  });

  it("keeps a product that already has no tax code valid", async () => {
    const world = createProductWorld();
    const legacy = world.seedProduct({
      collection_id: collectionId,
      product_name: "Legacy",
      wholesale_price: 100,
      retail_price: 120,
      stock_in_hand: 4,
      total_stock: 9,
      tax_code_id: null,
    });

    const loaded = await getProduct(world.deps, legacy.product_id);
    assert.equal(loaded.tax_code_id, null);
    assert.equal(loaded.product_name, "Legacy");

    const updated = await updateProduct(world.deps, legacy.product_id, {
      product_name: "Legacy",
      wholesale_price: 100,
      retail_price: 120,
      is_labour: 0,
      tax_code_id: "",
    });

    assert.equal(updated.tax_code_id, null);
    assert.equal(updated.tax_code_type, null);
    assert.equal(updated.tax_code_code, null);
    assert.equal(updated.stock_in_hand, 4);
    assert.equal(updated.total_stock, 9);
    assert.equal(updated.is_labour, false);
  });
});

describe("active choice", () => {
  it("saves a new product as active when the choice is omitted", async () => {
    const world = createProductWorld();

    const saved = await createProduct(world.deps, collectionId, {
      product_name: "Cotton",
      wholesale_price: 100,
      retail_price: 120,
      is_labour: 0,
    });

    assert.equal(saved.is_active, true);
    assert.equal(saved.is_delete, false);

    const loaded = await getProduct(world.deps, saved.product_id);
    assert.equal(loaded.is_active, true);
  });

  it("saves new labour as active when the choice is omitted", async () => {
    const world = createProductWorld();

    const saved = await createProduct(world.deps, collectionId, {
      product_name: "Stitching",
      wholesale_price: 80,
      retail_price: 120,
      is_labour: 1,
      tax_code_id: "",
    });

    assert.equal(saved.is_active, true);
    assert.equal(saved.is_labour, true);
  });

  it("saves a product or labour as inactive and can turn it active again", async () => {
    const world = createProductWorld();

    const product = await createProduct(world.deps, collectionId, {
      product_name: "Cotton",
      wholesale_price: 100,
      retail_price: 120,
      is_labour: 0,
      is_active: 0,
    });
    const labour = await createProduct(world.deps, collectionId, {
      product_name: "Stitching",
      wholesale_price: 80,
      retail_price: 120,
      is_labour: 1,
      is_active: "0",
    });

    assert.equal(product.is_active, false);
    assert.equal(product.is_labour, false);
    assert.equal(product.is_delete, false);
    assert.equal(labour.is_active, false);
    assert.equal(labour.is_labour, true);
    assert.equal(labour.is_delete, false);

    const restored = await updateProduct(world.deps, product.product_id, {
      product_name: "Cotton",
      wholesale_price: 100,
      retail_price: 120,
      is_labour: 0,
      is_active: 1,
    });

    assert.equal(restored.is_active, true);
    const loaded = await getProduct(world.deps, product.product_id);
    assert.equal(loaded.is_active, true);
    assert.equal(loaded.is_delete, false);
  });

  it("reads a product saved before the choice existed as active", async () => {
    const world = createProductWorld();
    const seeded = world.seedProduct({
      collection_id: collectionId,
      product_name: "Legacy",
    });

    const loaded = await getProduct(world.deps, seeded.product_id);
    assert.equal(loaded.is_active, true);
    assert.equal(loaded.is_delete, false);
  });

  it("lists active products by default, and an inactive product when asked for inactive or all", async () => {
    const world = createProductWorld();
    await createProduct(world.deps, collectionId, {
      product_name: "Cotton",
      wholesale_price: 100,
      retail_price: 120,
      is_labour: 0,
    });
    await createProduct(world.deps, collectionId, {
      product_name: "Old dye",
      wholesale_price: 40,
      retail_price: 50,
      is_labour: 0,
      is_active: false,
    });

    const activeOnly = await listProducts(world.deps, {
      collectionId,
      page: 1,
      limit: 10,
      search: "",
    });

    assert.equal(activeOnly.totalCount, 1);
    assert.equal(activeOnly.products.length, 1);
    assert.equal(activeOnly.products[0].product_name, "Cotton");
    assert.equal(activeOnly.products[0].is_active, true);

    const inactiveOnly = await listProducts(world.deps, {
      collectionId,
      page: 1,
      limit: 10,
      search: "",
      status: "inactive",
    });

    assert.equal(inactiveOnly.totalCount, 1);
    assert.equal(inactiveOnly.products[0].product_name, "Old dye");
    assert.equal(inactiveOnly.products[0].is_active, false);

    const all = await listProducts(world.deps, {
      collectionId,
      page: 1,
      limit: 10,
      search: "",
      status: "all",
    });

    assert.equal(all.totalCount, 2);
    const cotton = all.products.find((row) => row.product_name === "Cotton");
    const dye = all.products.find((row) => row.product_name === "Old dye");
    assert.equal(cotton.is_active, true);
    assert.equal(dye.is_active, false);

    const dyeInsideActive = await listProducts(world.deps, {
      collectionId,
      page: 1,
      limit: 10,
      search: "dye",
    });
    assert.equal(dyeInsideActive.totalCount, 0);

    const dyeInsideAll = await listProducts(world.deps, {
      collectionId,
      page: 1,
      limit: 10,
      search: "dye",
      status: "all",
    });
    assert.equal(dyeInsideAll.totalCount, 1);
    assert.equal(dyeInsideAll.products[0].product_name, "Old dye");
  });

  it("does not change stock in hand when a product is marked inactive", async () => {
    const world = createProductWorld();
    const seeded = world.seedProduct({
      collection_id: collectionId,
      product_name: "Cotton",
      wholesale_price: 250,
      retail_price: 300,
      stock_in_hand: 40,
      total_stock: 100,
      is_labour: false,
    });

    const updated = await updateProduct(world.deps, seeded.product_id, {
      product_name: "Cotton",
      wholesale_price: 250,
      retail_price: 300,
      is_labour: 0,
      is_active: 0,
    });

    assert.equal(updated.is_active, false);
    assert.equal(updated.stock_in_hand, 40);
    assert.equal(updated.total_stock, 100);
    assert.equal(updated.is_delete, false);
  });

  it("rejects a new choice of an inactive product and allows one already on the document", () => {
    const world = createProductWorld();
    const inactive = world.seedProduct({
      collection_id: collectionId,
      product_name: "Old dye",
      is_active: false,
    });
    const active = world.seedProduct({
      collection_id: collectionId,
      product_name: "Cotton",
      is_active: true,
    });
    const inactiveLabour = world.seedProduct({
      collection_id: collectionId,
      product_name: "Old stitching",
      is_labour: true,
      is_active: false,
    });

    assert.throws(
      () => assertProductMayBeNewlyChosen(inactive),
      (error) => {
        assert.ok(error instanceof ProductInactiveError);
        assert.match(error.message, /inactive/i);
        assert.doesNotMatch(error.message, /HSN|SAC|deleted/i);
        return true;
      }
    );
    assert.doesNotThrow(() =>
      assertProductMayBeNewlyChosen(inactive, { alreadyOnDocument: true })
    );
    assert.doesNotThrow(() => assertProductMayBeNewlyChosen(active));
    assert.throws(() => assertProductMayBeNewlyChosen(inactiveLabour), ProductInactiveError);
    assert.doesNotThrow(() =>
      assertProductMayBeNewlyChosen(inactiveLabour, { alreadyOnDocument: true })
    );
  });
});

describe("product display order", () => {
  it("orders an existing collection by the legacy name list, then by name with ties keeping sr_no", () => {
    const products = [
      { product_name: "Mango cloth", sr_no: 20 },
      { product_name: "ONLY FIRKI 1000", sr_no: 5 },
      { product_name: "BOX", sr_no: 9 },
      { product_name: "BOX", sr_no: 8 },
      { product_name: "Apple weave", sr_no: 3 },
    ];

    const sorted = sortProductsForSeed(products);

    assert.deepEqual(
      sorted.map((row) => row.product_name),
      ["ONLY FIRKI 1000", "BOX", "BOX", "Apple weave", "Mango cloth"]
    );
    assert.ok(sorted[1].sr_no < sorted[2].sr_no);
  });

  it("appends a later product whose name is on the legacy list at the end of the sequence", async () => {
    const world = createProductWorld();
    world.seedProduct({
      collection_id: collectionId,
      product_name: "Mango cloth",
      display_position: 1,
    });

    const created = await createProduct(world.deps, collectionId, {
      product_name: "ONLY FIRKI 1000",
      wholesale_price: 10,
      retail_price: 12,
      is_labour: 0,
    });

    assert.equal(created.display_position, 2);

    const { products } = await listProductsInDisplayOrder(world.deps, collectionId);
    assert.deepEqual(
      products.map((row) => row.product_name),
      ["Mango cloth", "ONLY FIRKI 1000"]
    );
  });

  it("appends a created product past the current end of the sequence", async () => {
    const world = createProductWorld();
    world.seedProduct({
      collection_id: collectionId,
      product_name: "Earlier",
      display_position: 1,
    });

    const created = await createProduct(world.deps, collectionId, {
      product_name: "Later",
      wholesale_price: 10,
      retail_price: 12,
      is_labour: 0,
    });

    assert.equal(created.display_position, 2);

    const { products } = await listProductsInDisplayOrder(world.deps, collectionId);
    assert.deepEqual(
      products.map((row) => row.product_name),
      ["Earlier", "Later"]
    );
  });

  it("appends two created products in creation order", async () => {
    const world = createProductWorld();

    const first = await createProduct(world.deps, collectionId, {
      product_name: "First new",
      wholesale_price: 10,
      retail_price: 12,
      is_labour: 0,
    });
    const second = await createProduct(world.deps, collectionId, {
      product_name: "Second new",
      wholesale_price: 11,
      retail_price: 13,
      is_labour: 0,
    });

    assert.equal(first.display_position, 1);
    assert.equal(second.display_position, 2);

    const { products } = await listProductsInDisplayOrder(world.deps, collectionId);
    assert.deepEqual(
      products.map((row) => row.product_name),
      ["First new", "Second new"]
    );
  });

  it("keeps copy sequence among active products, leaves inactive out, and starts prices and stock at zero", async () => {
    const world = createProductWorld();
    world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Alpha",
      display_position: 1,
      wholesale_price: 50,
      retail_price: 60,
      stock_in_hand: 9,
      total_stock: 20,
      is_active: true,
    });
    world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Old dye",
      display_position: 2,
      wholesale_price: 30,
      retail_price: 40,
      stock_in_hand: 4,
      total_stock: 4,
      is_active: false,
    });
    world.seedProduct({
      collection_id: sourceCollectionId,
      product_name: "Zebra",
      display_position: 3,
      wholesale_price: 70,
      retail_price: 80,
      stock_in_hand: 2,
      total_stock: 10,
      is_active: true,
    });

    const copied = await copyProductsToCollection(
      world.deps,
      sourceCollectionId,
      targetCollectionId
    );

    assert.deepEqual(
      copied.map((row) => row.product_name),
      ["Alpha", "Zebra"]
    );
    assert.deepEqual(
      copied.map((row) => row.display_position),
      [1, 2]
    );
    assert.ok(copied.every((row) => row.wholesale_price === 0 && row.retail_price === 0));
    assert.ok(copied.every((row) => row.stock_in_hand === 0 && row.total_stock === 0));

    const { products } = await listProductsInDisplayOrder(world.deps, targetCollectionId);
    assert.deepEqual(
      products.map((row) => row.product_name),
      ["Alpha", "Zebra"]
    );
  });

  it("leaves display position unchanged when a product is renamed", async () => {
    const world = createProductWorld();
    const seeded = world.seedProduct({
      collection_id: collectionId,
      product_name: "BOX",
      display_position: 5,
    });

    const updated = await updateProduct(world.deps, seeded.product_id, {
      product_name: "Custom box",
      wholesale_price: seeded.wholesale_price,
      retail_price: seeded.retail_price,
      is_labour: 0,
    });

    assert.equal(updated.display_position, 5);
    assert.equal(updated.product_name, "Custom box");
  });

  it("replaces the sequence when reorder lists every product in the collection once", async () => {
    const world = createProductWorld();
    const alpha = world.seedProduct({
      collection_id: collectionId,
      product_name: "Alpha",
      display_position: 1,
    });
    const beta = world.seedProduct({
      collection_id: collectionId,
      product_name: "Beta",
      display_position: 2,
    });
    const gamma = world.seedProduct({
      collection_id: collectionId,
      product_name: "Gamma",
      display_position: 3,
    });

    const { products } = await reorderProductDisplayOrder(world.deps, collectionId, [
      gamma.product_id,
      alpha.product_id,
      beta.product_id,
    ]);

    assert.deepEqual(
      products.map((row) => row.product_name),
      ["Gamma", "Alpha", "Beta"]
    );
    assert.deepEqual(
      products.map((row) => row.display_position),
      [1, 2, 3]
    );
  });

  it("leaves the sequence unchanged when reorder omits a product", async () => {
    const world = createProductWorld();
    const alpha = world.seedProduct({
      collection_id: collectionId,
      product_name: "Alpha",
      display_position: 1,
    });
    world.seedProduct({
      collection_id: collectionId,
      product_name: "Beta",
      display_position: 2,
    });

    await assert.rejects(
      () => reorderProductDisplayOrder(world.deps, collectionId, [alpha.product_id]),
      ProductDisplayOrderReorderError
    );

    const { products } = await listProductsInDisplayOrder(world.deps, collectionId);
    assert.deepEqual(
      products.map((row) => row.product_name),
      ["Alpha", "Beta"]
    );
  });

  it("leaves the sequence unchanged when reorder repeats a product", async () => {
    const world = createProductWorld();
    const alpha = world.seedProduct({
      collection_id: collectionId,
      product_name: "Alpha",
      display_position: 1,
    });
    world.seedProduct({
      collection_id: collectionId,
      product_name: "Beta",
      display_position: 2,
    });

    await assert.rejects(
      () =>
        reorderProductDisplayOrder(world.deps, collectionId, [
          alpha.product_id,
          alpha.product_id,
        ]),
      ProductDisplayOrderReorderError
    );

    const { products } = await listProductsInDisplayOrder(world.deps, collectionId);
    assert.deepEqual(
      products.map((row) => row.product_name),
      ["Alpha", "Beta"]
    );
  });

  it("leaves the sequence unchanged when reorder names a product outside the collection", async () => {
    const world = createProductWorld();
    const alpha = world.seedProduct({
      collection_id: collectionId,
      product_name: "Alpha",
      display_position: 1,
    });
    const beta = world.seedProduct({
      collection_id: collectionId,
      product_name: "Beta",
      display_position: 2,
    });
    const outsider = world.seedProduct({
      collection_id: "other-collection",
      product_name: "Outside",
      display_position: 1,
    });

    await assert.rejects(
      () =>
        reorderProductDisplayOrder(world.deps, collectionId, [
          beta.product_id,
          outsider.product_id,
        ]),
      ProductDisplayOrderReorderError
    );

    const { products } = await listProductsInDisplayOrder(world.deps, collectionId);
    assert.deepEqual(
      products.map((row) => row.product_name),
      ["Alpha", "Beta"]
    );
  });
});
