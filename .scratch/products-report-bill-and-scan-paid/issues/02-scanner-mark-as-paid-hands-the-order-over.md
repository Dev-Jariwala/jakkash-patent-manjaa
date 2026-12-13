Status: ready-for-agent

## Parent

[Products report Bill columns and scanner Mark as paid](../PRD.md)

## What to build

The scanned-order dialog chooses its buttons from Paid and Delivered. Paid means nothing remaining due. The title stays Update scanned order status. Mark ready for pickup is absent in every state.

An Order that still has a balance and is not Delivered offers Mark as paid and Close. The sentence says Mark as paid settles the balance and marks this order delivered, that Ready for pickup is set when it was empty, and that no Pickup message is sent. Mark as delivered is hidden.

An Order that is already Paid and not Delivered offers Mark as delivered and Close. The existing sentence stays: the Order is already paid and can be marked delivered from here. Mark as paid is hidden.

An Order that is already Delivered offers only Close, even if a balance were still stored. The existing sentence stays: the Order is already delivered and settled.

Mark as paid and Mark as delivered both open the existing deliver confirmation. When Ready for pickup is empty, that confirmation says the Order will be marked Delivered and Ready for pickup and that no Pickup message is sent. When Ready for pickup is already set, it stays the short delivered confirmation. Cancel writes nothing.

Continue is the existing Delivered save, once. It folds a remaining balance into the advance, leaves nothing due, sets Delivered, sets Ready for pickup when it was empty, keeps an existing Ready for pickup time, sends no Pickup message, and writes no pickup status. The dialog does not call a payment-only update first, and it does not call Mark ready for pickup, whether the WhatsApp Service Toggle is on or off. A failed save leaves the Order as it was. The success message is that save's existing message. The dialog stays open on the returned Order, which is then Paid and Delivered, so only Close remains.

Both buttons stay disabled while WhatsApp Order Delivery or a Pickup message is Processing.

The orders list keeps its own Mark ready for pickup and Mark as delivered. The Order report's Mark ready for pickup still sends a Pickup message for an Order that is not Delivered. A payment-only settlement outside this dialog still makes an Order Paid without marking it Delivered.

The glossary names Paid: an Order with nothing remaining due, because the balance was folded into the advance. An Order can be Paid and not Delivered. Avoid Delivered. There is no new decision record. The Delivered save is already the record that a handover sets Ready for pickup and sends no Pickup message.

The test is a pure dialog choice beside the existing deliver confirmation. It is given Paid, Delivered, and whether Ready for pickup is set, and it reports the buttons, the sentence, the confirmation, and that Continue is the Delivered handover. The cases are a balance remaining and not Delivered (including when already Ready), Paid and not Delivered (including when not Ready), and Delivered (including when a balance is still stored). It does not open a database, boot HTTP, or render the dialog. The existing Delivered decision tests stay as they are.

## Acceptance criteria

- [ ] An Order with a balance that is not Delivered offers only Mark as paid and Close, and the sentence describes the settlement, Delivered, Ready for pickup when empty, and no Pickup message
- [ ] An Order that is Paid and not Delivered offers only Mark as delivered and Close, with today's already-paid sentence
- [ ] A Delivered Order offers only Close, with today's delivered sentence, even if a balance is still stored
- [ ] Mark ready for pickup is absent in every state
- [ ] Both buttons open the existing deliver confirmation, the long copy only when Ready for pickup is empty, and Cancel writes nothing
- [ ] Continue is one Delivered save: balance folded in, nothing due, Delivered, Ready for pickup set only when it was empty, no Pickup message, and no pickup status written
- [ ] A failed save leaves the Order unpaid and not Delivered, and a success leaves the dialog open on that Paid, Delivered Order with only Close
- [ ] The buttons stay disabled while WhatsApp Order Delivery or a Pickup message is Processing
- [ ] The orders list, the Order report's Mark ready for pickup, and a payment-only settlement outside this dialog are unchanged
- [ ] The glossary names Paid as specified, and there is no new decision record
- [ ] The pure dialog choice covers those cases without a database, HTTP, or a rendered dialog

## Blocked by

None - can start immediately
