export { filterOrderReportPdfRows } from "../../shared/order-report/filterOrderReportRows.js";

import { parseWhatsAppMetadata } from "./whatsappBillDeliveryErrors.js";
import {
  orderHasPickupWhatsAppAttempt,
  WHATSAPP_DELIVERY_STATUS,
} from "./whatsappBillMetadata.js";

export function shapeOrderReportRows(orders) {
  return (orders ?? []).map((order) => {
    const pickupMetadata =
      parseWhatsAppMetadata(order.pickup_whatsapp_metadata) || null;
    return {
      order_id: order.order_id,
      order_no: order.order_no,
      name: order.name,
      total_firki: order.total_firki,
      ready_for_pickup_at: order.ready_for_pickup_at,
      delivered_at: order.delivered_at,
      pickup_whatsapp_status:
        pickupMetadata?.status ?? WHATSAPP_DELIVERY_STATUS.NO,
      pickup_whatsapp_has_attempt: orderHasPickupWhatsAppAttempt(
        order.pickup_whatsapp_metadata
      ),
      pickup_whatsapp_metadata: pickupMetadata,
    };
  });
}