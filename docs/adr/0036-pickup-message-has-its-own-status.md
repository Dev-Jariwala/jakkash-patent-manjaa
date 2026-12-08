# Pickup message has its own status

The Pickup message is stored in `pickup_whatsapp_metadata` on the Order, separate from create-time WhatsApp Metadata on the same row. The orders list shows a Pickup WhatsApp column beside the existing WhatsApp column that still reflects WhatsApp Order Delivery only.

Writing a pickup attempt over create-time WhatsApp Metadata was rejected because the WhatsApp column would lose the create-time send, and Resend Order would no longer know to use the Order Delivery Template.

Blocking Ready for pickup until the create-time send finished was rejected because the operator records the shelf step while WhatsApp Order Delivery is still Processing; that send keeps its own job, template, and status until it completes.

Clearing Ready for pickup only nulls `ready_for_pickup_at`. It does not change create-time WhatsApp Metadata or `pickup_whatsapp_metadata`, so the Pickup WhatsApp column keeps the last attempt and a Pickup message already sent is not recalled.