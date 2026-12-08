Status: ready-for-agent

## Parent

[Ready for pickup PRD](../PRD.md)

## What to build

An operator can mark one retail or wholesale Order Ready for pickup from the orders list. The Ready for pickup column and the Pickup WhatsApp column are visible without turning columns on. An Order that is not Delivered and not ready asks for confirmation first. The confirmation says the step is recorded, and that the Pickup message and the order PDF are sent when WhatsApp is on. After it is marked, the column shows the date and time in the same form as Delivered.

While the Order is not Delivered, clicking that date asks “Clear ready for pickup?” and says any Pickup message already sent stays with the Client. Confirming clears the date; the cell shows Not ready and can be marked ready again with the same confirmation. When WhatsApp is on, marking ready again sends the Pickup message again. Clear is refused while the Pickup message is Processing and after Delivered. A Delivered Order that was never ready shows Not ready and neither cell opens a dialog. A Delivered Order that was ready keeps that date and time without a dialog.

Orders saved before this step show Not ready, and only the ones that are not Delivered can be marked. The mark affects only the open collection. The order form does not gain a control. Creating an Order already Delivered leaves it not ready. Bills are unchanged.

The step is recorded whether or not the message goes out. When the WhatsApp Service Toggle is off, nothing is sent and the pickup status stays not sent, but the mark records a not-sent pickup attempt. When it is on, the Client receives template `jakkash_order_ready_for_pickup` with the order PDF, the name on the Order, and the order number. The PDF is the order PDF already generated for WhatsApp Order Delivery. A failed send leaves the Order Ready for pickup and records failed on the pickup status only. A missing pickup template name does the same, and does not send the Order Delivery Template instead.

Clearing Ready for pickup does not change create-time WhatsApp Metadata or pickup status. The Pickup WhatsApp cell is empty before any mark-ready attempt; the database default of status `no` is not an attempt. After a mark it shows not sent, Processing, sent, failed, or canceled, and stays on the last attempt after a clear. The Processing Timer applies while Processing. Marking ready is allowed while the create-time send is still Processing, and it does not change that send. A create-time send already queued still finishes on the Order Delivery Template and the existing column. Send the updated order on WhatsApp and Resend Order still send the Order Delivery Template.

The glossary adds Delivered, Ready for pickup, and Pickup message. Delivered is the handover, and any balance due has been folded into the advance. It is not a WhatsApp send. Ready for pickup is the Order prepared and waiting at the shop. It can be skipped. It can be cleared while the Order is not Delivered; clearing does not recall the Pickup message. It cannot be cleared after Delivered. It is not Delivered. Pickup message is template `jakkash_order_ready_for_pickup` plus the order PDF, sent when an Order is marked Ready for pickup. It is not WhatsApp Order Delivery. Order Delivery Template stays the create-time template. A short decision record says the Pickup message has its own status, because writing it over the create-time WhatsApp Metadata would lose that send, and because the operator marks the shelf step while the create-time send is still Processing.

This slice marks one Order and clears ready for one Order. The current page, the deliver-anyway warning, the scanner, pickup send-again, and force cancel are later slices.

Tests assert what an operator would notice, at two seams, with no database, no HTTP, and no rendered screen. The mark-ready and clear-ready decisions for one Order report what was marked or cleared and whether a Pickup message was queued. The existing WhatsApp worker sends a pickup job with the pickup template and records the outcome on the pickup status only. A job with no kind still uses the Order Delivery Template and the create-time status.

## Acceptance criteria

- [ ] Retail and wholesale lists show Ready for pickup and Pickup WhatsApp without turning columns on
- [ ] An Order that is not Delivered and not ready can be marked from the column only after a confirmation that names the Pickup message and the order PDF
- [ ] Once marked, the column shows the date and time in the same form as Delivered
- [ ] Clicking the ready date on an Order that is not Delivered clears ready after a confirmation that names that the Pickup message already sent stays with the Client; clear is refused while Pickup is Processing and after Delivered
- [ ] After clear, the cell shows Not ready and can be marked again; marking again uses the same confirmation and sends the Pickup message again when WhatsApp is on
- [ ] A Delivered Order that was never ready shows Not ready with no dialog. One that was ready keeps the date with no dialog
- [ ] With the WhatsApp Service Toggle off, the Order becomes Ready for pickup, nothing is sent, pickup status stays not sent, and a not-sent attempt is recorded for the Pickup column
- [ ] With the toggle on, the Client is sent `jakkash_order_ready_for_pickup` with the order PDF, the name on the Order, and the order number
- [ ] A failed send, or a missing pickup template name, leaves the Order ready and records failed on the pickup status only. The Order Delivery Template is not used instead
- [ ] The existing WhatsApp column still shows the create-time send. A job already queued still finishes on that template and that column
- [ ] The Pickup WhatsApp cell is empty before any mark attempt; afterwards it shows the last attempt, including after clear, with the Processing Timer while Processing
- [ ] Clearing does not change create-time WhatsApp Metadata or pickup status
- [ ] Marking ready is allowed while the create-time send is Processing, and that send's status is unchanged
- [ ] Send the updated order on WhatsApp and Resend Order still send the Order Delivery Template
- [ ] The order form has no Ready for pickup control. An Order created already Delivered is not ready. Older Orders show Not ready. Another collection is left alone. Bills are unchanged
- [ ] The glossary records Delivered, Ready for pickup, and Pickup message, and a decision record says the Pickup message has its own status
- [ ] The mark-ready and clear-ready decisions and the WhatsApp worker cover one Order and a pickup job, without a database, HTTP, or a rendered screen

## Blocked by

None - can start immediately