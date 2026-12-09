import { body, param, validationResult } from "express-validator";
import { assertProductMayBeNewlyChosen } from "../services/product.js";
import { query } from "../utils/query.js";

function toDateOnlyString(value) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed.toISOString().slice(0, 10);
}

function assertDeliveryDateNotBeforeOrderDate(deliveryDate, { req }) {
  const orderDay = toDateOnlyString(req.body.order_date);
  const deliveryDay = toDateOnlyString(deliveryDate);
  if (orderDay && deliveryDay && deliveryDay < orderDay) {
    throw new Error("delivery_date cannot be before order_date");
  }
  return true;
}

export const validateCreateOrder = [
  param("collection_id")
    .notEmpty()
    .withMessage("collection_id is required")
    .custom(async (value, { req }) => {
      if (!value) {
        throw new Error("collection_id is required");
      }
      const [collection] = await query(
        "SELECT * FROM collections WHERE collection_id = $1",
        [value]
      );
      if (!collection) {
        throw new Error("collection not found");
      }
      req.collection = collection;
      return true;
    }),
  body("order_type")
    .notEmpty()
    .withMessage("order_type is required")
    .isIn(["retail", "wholesale"])
    .withMessage("order_type must be either retail or wholesale"),
  body("order_no")
    .notEmpty()
    .withMessage("order_no is required")
    .isInt({ min: 1 })
    .withMessage("order_no must be an positive integer")
    .custom(async (value, { req }) => {
      if (!value) {
        throw new Error("order_no is required");
      }
      const [bill] = await query(
        "SELECT * FROM orders WHERE order_no = $1 and order_type = $2 and collection_id = $3",
        [value, req.body.order_type, req.body.collection_id]
      );
      if (bill) {
        throw new Error("Order with this order_no already exists");
      }
      return true;
    }),
  body("order_items")
    .isArray({ min: 1 })
    .withMessage("order_items must be an array"),
  body("order_items")
    .isArray({ min: 1 })
    .withMessage("order_items must be an array")
    .custom((billItems, { req }) => {
      const productIds = billItems.map((item) => item.product_id);
      const uniqueProductIds = new Set(productIds);
      if (productIds.length !== uniqueProductIds.size) {
        throw new Error("Each order_item must have a unique product_id");
      }
      return true;
    }),
  body("order_items.*.product_id")
    .notEmpty()
    .withMessage("product_id is required for each order_item")
    .custom(async (value, { req }) => {
      const order_items = req.body.order_items;
      const currProd = order_items.find((item) => item.product_id === value);
      const priceKey = req.body.order_type + "_price";
      if (!value) {
        throw new Error("product_id is required for each order_item");
      }
      const [product] = await query(
        "SELECT * FROM products WHERE product_id =$1 and collection_id =$2",
        [value, req.params.collection_id]
      );
      if (!product) {
        throw new Error(`product not found in collection`);
      }
      assertProductMayBeNewlyChosen(product);
      if (product.stock_in_hand < currProd.quantity) {
        throw new Error("Insufficient stock in hand for product_id");
      }
      if (product[priceKey] <= 0) {
        throw new Error("price says product is not for this order_type");
      }
      if (!req.products) {
        req.products = [product];
      } else {
        req.products.push(product);
      }

      return true;
    }),
  body("order_items.*.quantity")
    .notEmpty()
    .withMessage("quantity is required for each order_item")
    .isInt({ gt: 0 })
    .withMessage("quantity must be a positive integer"),
  body("mobile")
    .notEmpty()
    .withMessage("mobile is required")
    .isString()
    .withMessage("mobile must be a string")
    .isLength({ min: 10, max: 10 })
    .withMessage("mobile must be 10 digits long"),
  body("name")
    .notEmpty()
    .withMessage("name is required")
    .isString()
    .withMessage("name must be a string"),
  body("address")
    .notEmpty()
    .withMessage("address is required")
    .isString()
    .withMessage("address must be a string"),
  body("order_date")
    .notEmpty()
    .withMessage("order_date is required")
    .isISO8601()
    .withMessage("order_date must be a valid date in ISO 8601 format"),
  body("delivery_date")
    .notEmpty()
    .withMessage("delivery_date is required")
    .isISO8601()
    .withMessage("order_date must be a valid date in ISO 8601 format")
    .custom(assertDeliveryDateNotBeforeOrderDate),
  body("notes").isString().withMessage("notes must be a string"),
  body("total_firki")
    .notEmpty()
    .withMessage("total_firki is required")
    .isInt({ min: 0 })
    .withMessage("total_firki must be a non-negative integer"),
  body("sub_total")
    .notEmpty()
    .withMessage("sub_total is required")
    .isFloat({ gt: -1 })
    .withMessage("sub_total must be a positive float")
    .custom((value, { req }) => {
      const products = req.products;
      const items = req.body.order_items;
      const sub_total = items.reduce((acc, item) => {
        const prod = products.find(prod => prod.product_id === item.product_id);
        const price = prod[`${req.body.order_type}_price`];
        return acc + item.quantity * price;
      }, 0);
      if (value !== sub_total) {
        throw new Error(`sub_total must be ${sub_total}`);
      }
      return true;
    }),
  body("discount")
    .notEmpty()
    .withMessage("discount is required")
    .isFloat({ gt: -1 })
    .withMessage("discount must be a number")
    .custom((value, { req }) => {
      const sub_total = parseFloat(req.body.sub_total);
      const advance = parseFloat(req.body.advance);
      const total_due = parseFloat(req.body.total_due);
      if ((value + advance + total_due) !== sub_total) {
        throw new Error(
          "discount + advance + total_due should be equal to sub_total"
        );
      }
      return true;
    }),
  body("advance")
    .notEmpty()
    .withMessage("advance is required")
    .isFloat({ gt: -1 })
    .withMessage("advance must be a positive float")
    .custom((value, { req }) => {
      const sub_total = parseFloat(req.body.sub_total);
      const discount = parseFloat(req.body.discount);
      const total_due = parseFloat(req.body.total_due);

      if (value + discount + total_due !== sub_total) {
        throw new Error(
          "discount + advance + total_due should be equal to sub_total"
        );
      }
      return true;
    }),
  body("total_due")
    .notEmpty()
    .withMessage("total_due is required")
    .isFloat({ gt: -1 })
    .withMessage("total_due must be a positive float")
    .custom((value, { req }) => {
      const sub_total = parseFloat(req.body.sub_total);
      const discount = parseFloat(req.body.discount);
      const advance = parseFloat(req.body.advance);
      const total_due = sub_total - discount - advance;
      if (value !== total_due) {
        throw new Error(`total_due should be ${total_due}`);
      }
      return true;
    }),
  body("send_order_on_whatsapp")
    .optional()
    .isBoolean()
    .withMessage("send_order_on_whatsapp must be a boolean"),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
];
export const validateUpdateOrderById = [
  param("collection_id")
    .notEmpty()
    .withMessage("collection_id is required")
    .custom(async (value, { req }) => {
      if (!value) {
        throw new Error("collection_id is required");
      }
      const [collection] = await query(
        "SELECT * FROM collections WHERE collection_id = $1",
        [value]
      );
      if (!collection) {
        throw new Error("collection not found");
      }
      req.collection = collection;
      return true;
    }),
  body("order_type")
    .notEmpty()
    .withMessage("order_type is required")
    .isIn(["retail", "wholesale"])
    .withMessage("order_type must be either retail or wholesale"),
  body("order_no")
    .notEmpty()
    .withMessage("order_no is required")
    .isInt({ min: 1 })
    .withMessage("order_no must be an positive integer")
    .custom(async (value, { req }) => {
      if (!value) {
        throw new Error("order_no is required");
      }
      const [bill] = await query(
        "SELECT * FROM orders WHERE order_no = $1 and order_type = $2 and collection_id = $3",
        [value, req.body.order_type, req.body.collection_id]
      );
      if (bill) {
        throw new Error("Order with this order_no already exists");
      }
      return true;
    }),
  body("order_items")
    .isArray({ min: 1 })
    .withMessage("order_items must be an array"),
  body("order_items")
    .isArray({ min: 1 })
    .withMessage("order_items must be an array")
    .custom((billItems, { req }) => {
      const productIds = billItems.map((item) => item.product_id);
      const uniqueProductIds = new Set(productIds);
      if (productIds.length !== uniqueProductIds.size) {
        throw new Error("Each order_item must have a unique product_id");
      }
      return true;
    }),
  body("order_items.*.product_id")
    .notEmpty()
    .withMessage("product_id is required for each order_item")
    .custom(async (value, { req }) => {
      const order_items = req.body.order_items;
      const currProd = order_items.find((item) => item.product_id === value);
      const priceKey = req.body.order_type + "_price";
      if (!value) {
        throw new Error("product_id is required for each order_item");
      }
      const [product] = await query(
        "SELECT * FROM products WHERE product_id =$1 and collection_id =$2",
        [value, req.params.collection_id]
      );
      if (!product) {
        throw new Error(`product not found in collection`);
      }
      const [billItem] = await query(`SELECT * FROM order_items WHERE product_id = $1 and order_id = $2`, [value, req.params.order_id]);
      assertProductMayBeNewlyChosen(product, { alreadyOnDocument: Boolean(billItem) });

      if (billItem) {
        if (product.stock_in_hand + billItem.quantity < currProd.quantity) {
          throw new Error("Insufficient stock in hand for product_id");
        }
      } else {
        if (product.stock_in_hand < currProd.quantity) {
          throw new Error("Insufficient stock in hand for product_id");
        }
      }
      if (product[priceKey] <= 0) {
        throw new Error("price says product is not for this order_type");
      }
      if (!req.products) {
        req.products = [product];
      } else {
        req.products.push(product);
      }

      return true;
    }),
  body("order_items.*.quantity")
    .notEmpty()
    .withMessage("quantity is required for each order_item")
    .isInt({ gt: 0 })
    .withMessage("quantity must be a positive integer"),
  body("mobile")
    .notEmpty()
    .withMessage("mobile is required")
    .isString()
    .withMessage("mobile must be a string")
    .isLength({ min: 10, max: 10 })
    .withMessage("mobile must be 10 digits long"),
  body("name")
    .notEmpty()
    .withMessage("name is required")
    .isString()
    .withMessage("name must be a string"),
  body("address")
    .notEmpty()
    .withMessage("address is required")
    .isString()
    .withMessage("address must be a string"),
  body("order_date")
    .notEmpty()
    .withMessage("order_date is required")
    .isISO8601()
    .withMessage("order_date must be a valid date in ISO 8601 format"),
  body("delivery_date")
    .notEmpty()
    .withMessage("delivery_date is required")
    .isISO8601()
    .withMessage("order_date must be a valid date in ISO 8601 format")
    .custom(assertDeliveryDateNotBeforeOrderDate),
  body("notes").isString().withMessage("notes must be a string"),
  body("total_firki")
    .notEmpty()
    .withMessage("total_firki is required")
    .isInt({ min: 0 })
    .withMessage("total_firki must be a non-negative integer"),
  body("sub_total")
    .notEmpty()
    .withMessage("sub_total is required")
    .isFloat({ gt: -1 })
    .withMessage("sub_total must be a positive float")
    .custom((value, { req }) => {
      const products = req.products;
      const items = req.body.order_items;
      const sub_total = items.reduce((acc, item) => {
        const prod = products.find(prod => prod.product_id === item.product_id);
        const price = prod[`${req.body.order_type}_price`];
        return acc + item.quantity * price;
      }, 0);
      if (value !== sub_total) {
        throw new Error(`sub_total must be ${sub_total}`);
      }
      return true;
    }),
  body("discount")
    .notEmpty()
    .withMessage("discount is required")
    .isFloat({ gt: -1 })
    .withMessage("discount must be a number")
    .custom((value, { req }) => {
      const sub_total = parseFloat(req.body.sub_total);
      const advance = parseFloat(req.body.advance);
      const total_due = parseFloat(req.body.total_due);
      if ((value + advance + total_due) !== sub_total) {
        throw new Error(
          "discount + advance + total_due should be equal to sub_total"
        );
      }
      return true;
    }),
  body("advance")
    .notEmpty()
    .withMessage("advance is required")
    .isFloat({ gt: -1 })
    .withMessage("advance must be a positive float")
    .custom((value, { req }) => {
      const sub_total = parseFloat(req.body.sub_total);
      const discount = parseFloat(req.body.discount);
      const total_due = parseFloat(req.body.total_due);

      if (value + discount + total_due !== sub_total) {
        throw new Error(
          "discount + advance + total_due should be equal to sub_total"
        );
      }
      return true;
    }),
  body("total_due")
    .notEmpty()
    .withMessage("total_due is required")
    .isFloat({ gt: -1 })
    .withMessage("total_due must be a positive float")
    .custom((value, { req }) => {
      const sub_total = parseFloat(req.body.sub_total);
      const discount = parseFloat(req.body.discount);
      const advance = parseFloat(req.body.advance);
      const total_due = sub_total - discount - advance;
      if (value !== total_due) {
        throw new Error(`total_due should be ${total_due}`);
      }
      return true;
    }),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
];

export const validateUpdateOrderDeliveryStatus = [
  param("collection_id")
    .notEmpty()
    .withMessage("collection_id is required")
    .custom(async (value, { req }) => {
      if (!value) {
        throw new Error("collection_id is required");
      }
      const [collection] = await query(
        "SELECT * FROM collections WHERE collection_id = $1",
        [value]
      );
      if (!collection) {
        throw new Error("collection not found");
      }
      req.collection = collection;
      return true;
    }),
  param("order_id")
    .notEmpty()
    .withMessage("order_id is required")
    .custom(async (value, { req }) => {
      if (!value) {
        throw new Error("order_id is required");
      }
      const [bill] = await query(
        "SELECT * FROM orders WHERE order_id = $1 and collection_id = $2",
        [value, req.collection.collection_id]
      );
      if (!bill) {
        throw new Error("order not found");
      }
      req.bill = bill;
      return true;
    }),
  body("is_delivered")
    .notEmpty()
    .withMessage("is_delivered is required")
    .isBoolean()
    .withMessage("is_delivered must be a boolean"),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
]

export const validateResendOrderWhatsAppDelivery = [
  param("collection_id")
    .notEmpty()
    .withMessage("collection_id is required")
    .custom(async (value, { req }) => {
      const [collection] = await query(
        "SELECT * FROM collections WHERE collection_id = $1",
        [value]
      );
      if (!collection) {
        throw new Error("collection not found");
      }
      req.collection = collection;
      return true;
    }),
  param("order_id")
    .notEmpty()
    .withMessage("order_id is required")
    .isUUID()
    .withMessage("order_id must be a valid UUID"),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
];

export const validateOrderReportMarkReadyForPickup = [
  param("collection_id")
    .notEmpty()
    .withMessage("collection_id is required")
    .custom(async (value, { req }) => {
      const [collection] = await query(
        "SELECT * FROM collections WHERE collection_id = $1",
        [value]
      );
      if (!collection) {
        throw new Error("collection not found");
      }
      req.collection = collection;
      return true;
    }),
  param("order_type")
    .notEmpty()
    .withMessage("order_type is required")
    .isIn(["retail", "wholesale"])
    .withMessage("order_type must be either retail or wholesale"),
  body("order_ids")
    .isArray({ min: 1 })
    .withMessage("order_ids must be a non-empty array"),
  body("order_ids.*").isUUID().withMessage("each order_id must be a valid UUID"),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
];

export const validateMarkOrdersReadyForPickup = [
  param("collection_id")
    .notEmpty()
    .withMessage("collection_id is required")
    .custom(async (value, { req }) => {
      const [collection] = await query(
        "SELECT * FROM collections WHERE collection_id = $1",
        [value]
      );
      if (!collection) {
        throw new Error("collection not found");
      }
      req.collection = collection;
      return true;
    }),
  body("order_ids")
    .isArray({ min: 1 })
    .withMessage("order_ids must be a non-empty array"),
  body("order_ids.*").isUUID().withMessage("each order_id must be a valid UUID"),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
];

export const validateMarkOrderReadyForPickup = [
  param("collection_id")
    .notEmpty()
    .withMessage("collection_id is required")
    .custom(async (value, { req }) => {
      const [collection] = await query(
        "SELECT * FROM collections WHERE collection_id = $1",
        [value]
      );
      if (!collection) {
        throw new Error("collection not found");
      }
      req.collection = collection;
      return true;
    }),
  param("order_id")
    .notEmpty()
    .withMessage("order_id is required")
    .isUUID()
    .withMessage("order_id must be a valid UUID"),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
];

export const validateForceCancelOrderWhatsAppDelivery = [
  param("collection_id")
    .notEmpty()
    .withMessage("collection_id is required")
    .custom(async (value, { req }) => {
      const [collection] = await query(
        "SELECT * FROM collections WHERE collection_id = $1",
        [value]
      );
      if (!collection) {
        throw new Error("collection not found");
      }
      req.collection = collection;
      return true;
    }),
  param("order_id")
    .notEmpty()
    .withMessage("order_id is required")
    .isUUID()
    .withMessage("order_id must be a valid UUID"),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
];

export const validateUpdateOrderPaymentStatus = [
  param("collection_id")
    .notEmpty()
    .withMessage("collection_id is required")
    .custom(async (value, { req }) => {
      if (!value) {
        throw new Error("collection_id is required");
      }

      const [collection] = await query(
        "SELECT * FROM collections WHERE collection_id = $1",
        [value]
      );

      if (!collection) {
        throw new Error("collection not found");
      }

      req.collection = collection;
      return true;
    }),
  param("order_id")
    .notEmpty()
    .withMessage("order_id is required")
    .isUUID()
    .withMessage("order_id must be a valid UUID")
    .custom(async (value, { req }) => {
      const [bill] = await query(
        "SELECT * FROM orders WHERE order_id = $1 and collection_id = $2",
        [value, req.params.collection_id]
      );

      if (!bill) {
        throw new Error("Order not found");
      }

      req.bill = bill;
      return true;
    }),
  body("mark_as_paid")
    .isBoolean()
    .withMessage("mark_as_paid must be a boolean")
    .custom((value) => {
      if (!value) {
        throw new Error("mark_as_paid must be true");
      }

      return true;
    }),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
];