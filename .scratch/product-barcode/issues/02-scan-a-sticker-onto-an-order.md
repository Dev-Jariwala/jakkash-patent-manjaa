Status: ready-for-agent

## Parent

[Product barcode PRD](../PRD.md)

## What to build

The scanner gun that already reads an Order QR code can add a physical Product on an Order. This happens only on the add or edit retail or wholesale Order form. A scan of that Product's barcode adds 1 to the row already on the form, including a row still at quantity 0. Scanning the same code again adds another 1. The scan looks up the code in the active collection only, so a sticker copied with the Product matches the Product in the collection being sold.

The line total, the sub total, and the total due update the same way they do when the quantity is typed. Total firki stays as it is until the operator presses Calculate. A scan may take the quantity past stock in hand. Saving still refuses a quantity above stock in hand, and on an Order being edited still uses today's higher ceiling of stock in hand plus the quantity already saved.

A scan that does not match a row shows "That product is not on this order." and leaves the form unchanged. That covers an unknown code, a code from another collection, Labour, a Product with no price for this retail or wholesale Order, and an inactive product that is not already on the Order. The scan does not add a row. An inactive product that is already on the Order being edited does take the +1. A code stored on a Product that has been turned into Labour does not add to that Labour row.

A burst that is an Order id is left for the Order QR scan, including while the Order form is open. A burst that is neither an Order id nor a Product barcode is ignored, so ordinary typing stays. When the form handles a scan, the characters the gun typed are removed from whatever field was focused.

A Product barcode scan on any other screen, including the products list, the Orders list, and a Bill, does nothing and shows no message. A scan while the Order cannot be edited because WhatsApp order delivery is in progress shows the existing lock message and does not change the quantity. A scan while the add-stock dialog is open does nothing.

Stock-in, purchases, and the products report stay as they are. This slice adds no test suite. The Order form behavior is verified by using it.

## Acceptance criteria

- [ ] On an add or edit retail Order, and on an add or edit wholesale Order, scanning a Product barcode adds 1 to that Product's row, including a row at 0
- [ ] Scanning the same code again adds another 1
- [ ] The scan matches the Product in the active collection, including a Product whose code was kept by a collection copy
- [ ] The line total, the sub total, and the total due follow the quantity, and Total firki changes only when Calculate is pressed
- [ ] A scan past stock in hand still adds 1, and saving still refuses a quantity the Order form would not save today
- [ ] A code that is not a row shows "That product is not on this order." and does not add a row or change a quantity
- [ ] An inactive product already on the Order being edited takes the +1, and a Labour row does not
- [ ] An Order QR scan still finds the Order, including while the Order form is open
- [ ] A Product barcode scan off the Order form does nothing and shows no message
- [ ] An Order locked because WhatsApp order delivery is in progress shows the existing lock message and does not change quantity
- [ ] A scan while the add-stock dialog is open does nothing
- [ ] The gun's characters do not remain in the focused field
- [ ] A Bill, stock-in, purchases, and the products report are unchanged
- [ ] No new test suite covers this scan

## Blocked by

- [01 — Print a Product barcode sticker](01-print-a-product-barcode-sticker.md)
