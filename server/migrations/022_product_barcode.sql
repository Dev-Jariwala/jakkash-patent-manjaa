-- Product barcode: one code per physical Product, unique within a collection.
-- Labour stays empty. The same code may exist in another collection after a copy.

-- migrate:up

ALTER TABLE products
    ADD COLUMN IF NOT EXISTS barcode TEXT;

DO $$
DECLARE
    product_row record;
    candidate text;
    alphabet text := '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    i int;
BEGIN
    FOR product_row IN
        SELECT product_id, collection_id
        FROM products
        WHERE COALESCE(is_labour, false) = false
          AND (barcode IS NULL OR btrim(barcode) = '')
        ORDER BY collection_id, sr_no
    LOOP
        LOOP
            candidate := '';
            FOR i IN 1..8 LOOP
                candidate := candidate || substr(alphabet, 1 + floor(random() * 32)::int, 1);
            END LOOP;
            EXIT WHEN NOT EXISTS (
                SELECT 1
                FROM products
                WHERE collection_id = product_row.collection_id
                  AND barcode = candidate
            );
        END LOOP;

        UPDATE products
        SET barcode = candidate
        WHERE product_id = product_row.product_id;
    END LOOP;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS products_collection_barcode_idx
    ON products (collection_id, barcode)
    WHERE barcode IS NOT NULL AND btrim(barcode) <> '';

-- migrate:down

DROP INDEX IF EXISTS products_collection_barcode_idx;

ALTER TABLE products
    DROP COLUMN IF EXISTS barcode;
