Status: ready-for-agent

## Parent

[Product barcode PRD](../PRD.md)

## What to build

A physical Product has one Product barcode. The system assigns it. Every sticker for that Product carries the same code. The code is not the product name and not the product id, and it is not an EAN-13. It is a Code 128 payload that cannot be mistaken for an Order QR code. Labour has no barcode. The operator never types the code, and nothing regenerates it.

A physical Product created from now on receives a code. Every physical Product that already exists receives one. Existing Labour stays without one. Editing the name, the prices, the tax code, or whether the Product is active leaves the code unchanged. Two physical Products in one collection never share a code. A Product created only in a collection gets its own code.

Copying a collection keeps the barcode of each Product that is copied. Prices and stock on the copy still start at zero. An inactive product is still left out.

Turning a physical Product into Labour keeps the stored code but removes the print action. Turning Labour into a physical Product assigns a code only when it has none, and otherwise keeps the code it already had.

The products list gains a Print barcode action on each physical Product, including an inactive one. Labour has no action. The list's own sorting stays as it is. The product form gains no barcode field. Stock-in, purchases, and the products report stay as they are.

The print dialog asks for a whole-number count of at least 1, starting at 1, and a layout, starting on 1-up. 1-up prints one 50 mm by 25 mm label on each page. 2-up prints two identical 50 mm by 25 mm labels side by side on a 100 mm by 25 mm page. An odd count, including a count of 1, leaves the last page with one label. Each label shows a Code 128 of the Product barcode and the current product name, so a rename changes the next print and does not change the code. Printing opens the browser print dialog. There is no thermal-printer driver.

The glossary adds Product barcode: the one scannable code on a physical Product. Every sticker for that Product carries the same code. Labour has none. Avoid the product name, the product id, a code per piece, and an EAN-13.

A short decision record states that the shop prints one Code 128 code per physical Product and keeps that code when the Product is copied, because a code per piece, an EAN-13, and using the product id were rejected. The product id is already what an Order QR code contains.

Tests call create, update, and copy through the existing in-memory product world. They cover a physical Product receiving a code, Labour receiving none, an edit leaving the code unchanged, a copy keeping the code while prices and stock start at zero and an inactive product is left out, and a second physical Product in the same collection receiving a different code. They do not run the backfill migration, boot HTTP, or render a screen.

## Acceptance criteria

- [ ] A new physical Product has one Product barcode, and a new Labour Product has none
- [ ] The operator cannot type, edit, or regenerate that code, and it is neither the product name nor the product id
- [ ] Every existing physical Product receives a code, and existing Labour stays without one
- [ ] Editing the name, prices, tax code, or active state leaves the code unchanged
- [ ] Two physical Products in one collection have different codes
- [ ] Copying a collection keeps the code, starts prices and stock at zero, and leaves an inactive product out
- [ ] Turning a physical Product into Labour hides print and keeps the stored code
- [ ] Turning Labour into a physical Product assigns a code only when it has none
- [ ] The products list prints a physical Product, including an inactive one, and offers no print action for Labour
- [ ] The dialog takes a whole-number count of at least 1, default 1, and a layout, default 1-up
- [ ] 1-up is one 50 mm by 25 mm Code 128 label per page, with the current product name
- [ ] 2-up is two identical labels on a 100 mm by 25 mm page, and an odd count leaves one label on the last page
- [ ] A rename shows the new name on the next print and keeps the same code
- [ ] Printing opens the browser print dialog
- [ ] The products list sorting, the product form, stock-in, purchases, and the products report stay as they are
- [ ] Tests on the product module cover create, Labour, a kept code on edit, copy, and uniqueness within a collection
- [ ] The glossary records Product barcode, and a decision record states why the code is one Code 128 per physical Product, kept on copy

## Blocked by

None - can start immediately
