import { query } from "../utils/query.js";

export async function persistPickupWhatsAppMetadata({ billId, collectionId, metadata }) {
  const [updatedBill] = await query(
    `UPDATE orders
     SET pickup_whatsapp_metadata = $1::jsonb
     WHERE order_id = $2 AND collection_id = $3
     RETURNING *`,
    [JSON.stringify(metadata), billId, collectionId]
  );

  if (!updatedBill) {
    throw new Error("Failed to persist pickup WhatsApp delivery metadata");
  }

  return updatedBill;
}

export async function persistPickupWhatsAppDeliveryOutcome({
  billId,
  collectionId,
  metadata,
  jobId,
}) {
  const [updatedBill] = await query(
    `UPDATE orders
     SET pickup_whatsapp_metadata = $1::jsonb
     WHERE order_id = $2
       AND collection_id = $3
       AND pickup_whatsapp_metadata->>'queue_job_id' = $4
       AND COALESCE((pickup_whatsapp_metadata->>'cancel_requested')::boolean, false) = false
       AND pickup_whatsapp_metadata->>'status' <> 'canceled'
     RETURNING *`,
    [JSON.stringify(metadata), billId, collectionId, jobId]
  );

  return { persisted: Boolean(updatedBill), bill: updatedBill || null };
}

export async function persistPickupWhatsAppDeliveryCancellation({
  billId,
  collectionId,
  metadata,
  jobId,
  allowedStatuses,
}) {
  const [updatedBill] = await query(
    `UPDATE orders
     SET pickup_whatsapp_metadata = $1::jsonb
     WHERE order_id = $2
       AND collection_id = $3
       AND pickup_whatsapp_metadata->>'queue_job_id' IS NOT DISTINCT FROM $4
       AND pickup_whatsapp_metadata->>'status' = ANY($5::text[])
     RETURNING *`,
    [JSON.stringify(metadata), billId, collectionId, jobId, allowedStatuses]
  );

  return { persisted: Boolean(updatedBill), bill: updatedBill || null };
}