Status: ready-for-agent

## Parent

[Labour Product barcode and Products Report CSV](../PRD.md)

## What to build

The scanner gun that already reads an Order QR code can add a Labour row on an Order, using that row's Product barcode. This happens only on the add or edit retail or wholesale Order form. A scan adds 1 to the row already on the form, including a row still at quantity 0. Scanning the same code again adds another 1. The scan looks up the code in the active collection only.

Labour is no longer a miss just because it is Labour. The line total, the sub total, and the total due update the same way they do when the quantity is typed. Total firki stays as it is until the operator presses Calculate. A scan may take the quantity past stock in hand. Saving still refuses a quantity above stock in hand, and on an Order being edited still uses today's higher ceiling of stock in hand plus the quantity already saved.

A scan that does not match a row shows "That product is not on this order." and leaves the form unchanged. That covers an unknown code, a code from another collection, a Product with no price for this retail or wholesale Order, and an inactive product that is not already on the Order. The scan does not add a row. An inactive Labour row that is already on the Order being edited does take the +1.

A burst that is an Order id is left for the Order QR scan, including while the Order form is open. The empty lines barcode still clears quantities and money on an open Order. A burst that is neither an Order id nor a Product barcode is ignored, so ordinary typing stays. When the form handles a scan, the characters the gun typed are removed from whatever field was focused.

A Product barcode scan on any other screen, including the products list, the Orders list, a Bill, and the Products Report, does nothing and shows no message. A scan while the Order cannot be edited because WhatsApp order delivery is in progress shows the existing lock message and does not change the quantity. A scan while the add-stock dialog is open does nothing. Stock-in and purchases stay as they are.

The Order scan tests that today skip Labour are rewritten in place so a Labour sticker adds quantity the same way a category Product sticker does. This slice does not add a new harness.

## Acceptance criteria

- [ ] On an add or edit retail Order, and on an add or edit wholesale Order, scanning a Labour Product barcode adds 1 to that row, including a row at 0
- [ ] Scanning the same code again adds another 1, and the scan matches the Labour row in the active collection
- [ ] The line total, the sub total, and the total due follow the quantity, and Total firki changes only when Calculate is pressed
- [ ] A scan past stock in hand still adds 1, and saving still refuses a quantity the Order form would not save today
- [ ] A code that is not a row shows "That product is not on this order." and does not add a row or change a quantity
- [ ] An inactive Labour row already on the Order being edited takes the +1
- [ ] An Order QR scan still finds the Order, and the empty lines barcode still clears quantities and money
- [ ] A scan on any other screen, including a Bill, does nothing and shows no message
- [ ] A scan during the WhatsApp order-delivery lock shows the existing lock message and does not change the quantity
- [ ] A scan while the add-stock dialog is open does nothing
- [ ] The rewritten Order scan tests pass

## Blocked by

- [Give Labour a Product barcode](./01-give-labour-a-product-barcode.md)
