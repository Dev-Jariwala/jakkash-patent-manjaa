Status: ready-for-agent

## Parent

[Ready for pickup PRD](../PRD.md)

## What to build

The Pickup WhatsApp column can send the Pickup message again, and it can force-cancel one that is stuck. Send-again is available when the pickup status is not sent, sent, failed, or canceled. It queues only the Pickup message: template `jakkash_order_ready_for_pickup` and the order PDF. It does not repeat WhatsApp Order Delivery. After a successful Pickup message, the operator is warned that the Client already has one, and confirming sends another copy. Send-again is refused while a Pickup message is Processing. When the WhatsApp Service Toggle is off, send-again shows the Disabled Service Reason and queues nothing.

Force Cancel Delivery appears only while the Pickup message is Processing. Canceling it leaves the pickup status canceled and unlocks the Order.

Editing an Order, and marking it Delivered, is refused while either the create-time send or the Pickup message is Processing. The existing lock explanation covers both. Marking Ready for pickup stays allowed while the create-time send is Processing.

The edit lock is the existing eligibility check, now given both statuses. Processing on either side blocks an edit. Not sent, sent, failed, and canceled on both sides do not. The mark-ready decision does not consult that check. Tests stay on that check, with no database, no HTTP, and no rendered screen.

## Acceptance criteria

- [ ] Send-again from not sent, failed, or canceled queues only the Pickup message
- [ ] Send-again after a success warns that the Client already has the Pickup message, then sends another copy
- [ ] Send-again is refused while the Pickup message is Processing
- [ ] Send-again while the WhatsApp Service Toggle is off shows the Disabled Service Reason and queues nothing
- [ ] Force cancel is available only while the Pickup message is Processing, and afterward the pickup status is canceled and the Order can be edited
- [ ] Editing an Order, and marking it Delivered, is refused while either send is Processing, with the existing lock explanation
- [ ] Marking Ready for pickup stays allowed while the create-time send is Processing
- [ ] The eligibility check blocks an edit when either status is Processing, and allows it when both are settled. The mark-ready decision does not consult that check

## Blocked by

- [01 — Mark one order Ready for pickup](01-mark-one-order-ready-for-pickup.md)
