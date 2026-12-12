-- One-time alignment: receiver name on each Bill follows the client with the same mobile.

-- migrate:up

UPDATE gst_bills AS b
SET receiver_name = c.name
FROM clients AS c
WHERE b.receiver_mobile = c.mobile
  AND b.receiver_name IS DISTINCT FROM c.name;

-- migrate:down