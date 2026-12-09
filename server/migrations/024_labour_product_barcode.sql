-- Labour Product barcode: same 8-character Code 128 as category Product, unique within a collection.

-- migrate:up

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
        WHERE COALESCE(is_labour, false) = true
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

-- migrate:down
-- No rollback: assigned Labour barcodes are not cleared.