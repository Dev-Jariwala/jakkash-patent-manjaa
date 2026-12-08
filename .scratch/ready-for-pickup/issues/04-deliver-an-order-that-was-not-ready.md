Status: ready-for-agent

## Parent

[Ready for pickup PRD](../PRD.md)

## What to build

The orders list and the scanner both warn before marking an Order Delivered when it is not Ready for pickup. The warning says “This order was not marked ready for pickup. Deliver anyway?” and it says that delivering does not mark the Order ready and does not send the Pickup message. Confirming marks it Delivered through the existing deliver action, leaves Ready for pickup unset, and sends no Pickup message. The balance still folds into the advance. Delivered still does not send WhatsApp. Cancelling leaves the Order not Delivered.

An Order that is already Ready for pickup keeps today's deliver confirmation. Clearing Delivered still works as it does today, and leaves Ready for pickup set when it was set.

The scanner offers Mark ready for pickup when the scanned Order is not Delivered and not ready. That action uses the same one-Order confirmation and the same mark as the list, including the Pickup message. The action is hidden when the Order is already ready or already Delivered. A scanned Order that is already Delivered keeps today's dialog. Mark as paid stays as it is.

This slice adds no test seam. The list and the scanner are not rendered. The deliver action is the one that already exists, and it does not call the mark-ready decision.

## Acceptance criteria

- [ ] The list and the scanner warn with “This order was not marked ready for pickup. Deliver anyway?” when the Order is not ready, and the warning says the Pickup message will not be sent
- [ ] Confirming marks the Order Delivered, leaves Ready for pickup unset, folds the balance into the advance, and sends no WhatsApp
- [ ] Cancelling the warning leaves the Order not Delivered
- [ ] An Order that is already Ready for pickup keeps today's deliver confirmation
- [ ] Clearing Delivered still works, and leaves Ready for pickup set when it was set
- [ ] The scanner offers Mark ready for pickup, with the same confirmation and the same Pickup message, only when the Order is not Delivered and not ready
- [ ] That action is hidden when the Order is already ready or already Delivered, and an already Delivered scan keeps today's dialog
- [ ] Mark as paid is unchanged
- [ ] No browser test, HTTP test, or database test is added for the warning or the scanner

## Blocked by

- [01 — Mark one order Ready for pickup](01-mark-one-order-ready-for-pickup.md)
