Status: ready-for-agent

## Parent

[Order report pickup PRD](../PRD.md)

## What to build

The Order report gains Mark ready for pickup beside Generate Report. It acts only on the Orders currently on the PDF. It is disabled when that list is empty or the action is in flight. One click opens the status modal, with no second confirmation. The modal lists every Order that was on the PDF, in that same order, with order number, name, and one outcome, as soon as the action finishes. It does not wait for WhatsApp.

The server reloads those Orders for the open collection and the open order type, and ignores any other id. It does not trust the PDF's copy of the pickup status. The report decision is separate from the orders-list mark, and it does not call pickup send-again.

An Order that is not Delivered and not Ready is marked Ready for pickup. When the WhatsApp Service Toggle is on and the pickup template is configured, it is queued for the same Pickup message the orders list already sends, and the modal says Sending. The orders list still shows that send as Processing. With the toggle off, the Order is still marked Ready, a not-sent pickup attempt is recorded, and the modal says Not sent because WhatsApp is off. A missing pickup template marks the Order Ready, fails the pickup attempt, and the modal says Not sent because the send failed. A queue rejection is the same Not sent. The Order Delivery Template is never sent in its place.

An Order that is already Ready, not Delivered, and whose last Pickup message failed, was canceled, or never went out is queued again, and its Ready for pickup time stays. That includes an Order that became Ready only because it was Delivered and was then marked not Delivered, so the Pickup WhatsApp cell was empty. An Order whose Pickup message already succeeded is left alone and the modal says Sent. An Order whose Pickup message is still Processing is left alone and the modal says Already sending. A Delivered Order is left alone, including one that is still not Ready, and the modal says Not sent because it is Delivered.

When the toggle is off, an already-Ready Order is not queued. A failed or canceled attempt is left as it is. An already-Ready Order with no pickup attempt records a not-sent attempt without changing the Ready time. One Order's failure does not stop the others. The button is not refused as a whole when WhatsApp is off.

After the response, the same checkboxes run on the updated rows, so with both unchecked an Order that just became Ready leaves the PDF. The modal still lists it. A second click while that send is Processing says Already sending and does not queue another. A second click after a failure can queue that Order again. An Order that was Delivered, or marked Ready and already sent, between Generate and the click is skipped from the reloaded Order, as Not sent or Sent.

The orders list's Mark ready for pickup, including the page action, still skips every already-Ready Order and still confirms the count. Pickup send-again on the list still allows a successful Pickup message, with the existing warning. The scanner's Mark ready for pickup stays the one-Order mark. Creating an Order, Send Order on WhatsApp, and Send the updated order on WhatsApp keep the Order Delivery Template. Bills and Export stay unchanged.

The glossary says a Pickup message is sent when an operator marks Ready for pickup on an Order that is not Delivered, or when the Order report sends it for a not-Delivered Order whose last Pickup message failed, was canceled, or never went out, and it is not sent once the Order is Delivered. The decision record says why the Order report may queue that message while the orders list still skips every already-Ready Order.

The pure Order report decision reports each displayed Order's outcome: mark and queue, mark and record not sent, mark and fail the attempt, queue again without changing the Ready time, or leave it as Sent, Already sending, or Not sent. The cases include Delivered while still not Ready, success, Processing, failed, canceled, never sent, the service off, a missing template, and an Order outside the collection or the order type. One skipped or failed Order does not remove an eligible Order from the same request. No database, no HTTP, and no rendered screen.

## Acceptance criteria

- [ ] Mark ready for pickup is disabled when the PDF has no Orders, and one click opens the modal with no second confirmation
- [ ] The modal lists every Order that was on the PDF, in that order, with order number, name, and Sending, Sent, Already sending, or Not sent, without waiting for WhatsApp
- [ ] An Order that is not Ready and not Delivered is marked Ready, and is queued only when WhatsApp is on and the pickup template is configured
- [ ] With WhatsApp off, that Order is still marked Ready, a not-sent attempt is recorded, and the modal says Not sent because WhatsApp is off
- [ ] A missing template or a queue rejection marks the Order Ready, fails the pickup attempt, and the modal says Not sent because the send failed
- [ ] An already-Ready Order whose last Pickup message failed, was canceled, or never went out is queued again without changing its Ready time
- [ ] An Order that is Ready only because it was Delivered, then marked not Delivered, can be queued from the report
- [ ] Success is left as Sent, Processing is left as Already sending, and Delivered is left as Not sent, including an old Delivered Order that is still not Ready
- [ ] With WhatsApp off, an already-Ready failed or canceled attempt is left as it is, and an already-Ready Order with no attempt records not sent without changing the Ready time
- [ ] One Order's failure does not stop the others, and an Order outside the open collection or order type is ignored
- [ ] After the action the same checkboxes run again, and a second click does not queue an Order that is already Processing
- [ ] An Order Delivered or already sent between Generate and the click is skipped from the reloaded Order
- [ ] The orders list, its page confirmation, pickup send-again after success, the scanner's one-Order mark, create-time WhatsApp, Bills, and Export stay as they are
- [ ] The glossary and the decision record state that only the Order report sends again for a failed, canceled, or never-sent Pickup message
- [ ] The pure decision covers those outcomes without a database, HTTP, or a rendered screen

## Blocked by

- [02 — Filter the Order report](02-filter-the-order-report.md)
