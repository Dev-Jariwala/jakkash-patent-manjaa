Status: ready-for-agent

## Parent

[Order report pickup PRD](../PRD.md)

## What to build

Marking an Order Delivered when it is not Ready for pickup sets Ready for pickup and sends no Pickup message. The orders list and the scanner both say that before the operator confirms: the Order will be marked Delivered and Ready for pickup, and no Pickup message is sent. Cancelling leaves the Order not Delivered and not Ready for pickup.

An Order that is already Ready for pickup keeps today's deliver confirmation, keeps its Ready for pickup time, and gets no second Pickup message. Delivered still folds a balance into the advance and still does not send WhatsApp Order Delivery. The Pickup WhatsApp cell stays empty when the handover was the only reason the Order became Ready, because no pickup attempt is written. Delivered stays blocked while WhatsApp Order Delivery or a Pickup message is Processing.

Marking the Order not Delivered clears only Delivered. Clearing Ready for pickup stays refused while the Order is Delivered, and is allowed again once it is not. That clear still does not recall a Pickup message already sent. Orders already Delivered and still not Ready for pickup are left as they are.

The glossary says Ready for pickup can be true together with Delivered, is set by marking Delivered when it was empty, and is not cleared by marking not Delivered. The decision record says why the handover sets Ready for pickup without a Pickup message, why old Delivered Orders are not backfilled, and why marking not Delivered does not clear Ready for pickup.

The pure Ready-for-pickup decision covers this case: marking Delivered on an Order that is not Ready sets Ready for pickup and queues nothing; marking Delivered on an Order that is already Ready leaves that time and queues nothing; marking not Delivered does not clear Ready for pickup. No database, no HTTP, and no rendered screen.

## Acceptance criteria

- [ ] The orders list and the scanner say that Delivered will also set Ready for pickup and that no Pickup message is sent, and only when the Order is not already Ready
- [ ] Confirming sets Ready for pickup when it was empty, folds the balance into the advance, sends no WhatsApp, and leaves the Pickup WhatsApp cell empty
- [ ] Cancelling leaves the Order not Delivered and not Ready for pickup
- [ ] An Order that is already Ready for pickup keeps today's deliver confirmation, keeps its Ready time, and gets no second Pickup message
- [ ] Delivered stays blocked while WhatsApp Order Delivery or a Pickup message is Processing
- [ ] Marking not Delivered clears only Delivered
- [ ] Clearing Ready for pickup stays refused while the Order is Delivered, and is allowed again once it is not, without recalling a Pickup message
- [ ] Orders already Delivered and still not Ready for pickup are left unchanged
- [ ] The glossary and the decision record state that Delivered sets Ready for pickup without a Pickup message
- [ ] The pure decision covers those cases without a database, HTTP, or a rendered screen

## Blocked by

None - can start immediately
