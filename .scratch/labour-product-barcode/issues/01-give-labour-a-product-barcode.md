Status: ready-for-agent

## Parent

[Labour Product barcode and Products Report CSV](../PRD.md)

## What to build

A Product whose category is Labour gets the same Product barcode as a category Product. The system assigns one 8-character Code 128, unique in the collection. The operator never types it, and nothing regenerates it. The code is not the product name, not the product id, and not an EAN-13.

A Labour row created from now on receives a code. Every existing Labour row whose barcode is empty receives one, including inactive Labour. A Labour row that already has a code keeps it. Two empty Labour rows, including a pair copied before Labour had a code, each receive their own code. A save of a row that still has no code assigns one, whether it stays Labour or becomes a category Product.

Editing the name, the prices, the tax code, the active state, or the category leaves a stored code unchanged. Switching Labour to category Product, or a category Product to Labour, keeps that code, and Print barcode stays available on the row either way. Copying a collection keeps the barcode. Prices and stock on the copy still start at zero. An inactive product is still left out.

The products list shows Print barcode and Copy barcode on a Labour row the same way it does on a category Product, including an inactive row. Copy copies the code text. The print dialog, the count, the layout, and the label (a Code 128 of the code plus the current product name) stay as they are. The product form gains no barcode field.

The glossary says a Product barcode is the one scannable code on a Product, whether its category is Product or Labour, and that every sticker for that Product carries the same code. Product sticker no longer says Labour has none.

A short decision record states that Labour carries the same Product barcode, because a code that existed only in a spreadsheet was rejected. The earlier record that Labour has none is what this replaces.

Tests call create, update, and copy through the existing in-memory product world. They cover a Labour create that receives a code and ignores a typed one, an edit and a category switch that keep the code, a save that assigns a code when none is stored, a copy that keeps a Labour code while prices and stock start at zero and an inactive product is left out, and two Labour rows in one collection receiving different codes. The products list tests that today hide Print barcode and Copy barcode for Labour are rewritten so a Labour row can be printed and copied. The backfill migration is not run in the suite. Tests do not boot HTTP or render the Products Report.

## Acceptance criteria

- [ ] A new Labour row has one Product barcode, chosen by the system, and a typed code is ignored
- [ ] The code is 8 characters from the existing alphabet, unique in the collection, and is neither the product name, the product id, nor an EAN-13
- [ ] Two Labour rows in one collection have different codes, and two category Products still do
- [ ] Every existing Labour row with no code receives one, including inactive Labour, and a Labour row that already has a code keeps it
- [ ] Editing the name, prices, tax code, active state, or category leaves a stored code unchanged
- [ ] A save of a row that has no code assigns one, whether the category stays Labour or becomes Product
- [ ] Copying a collection keeps a Labour code, starts prices and stock at zero, and leaves an inactive product out
- [ ] The products list offers Print barcode and Copy barcode on a Labour row, including an inactive one, using the existing sticker dialog
- [ ] The product form still has no barcode field, and there is no regenerate action
- [ ] The glossary and the decision record say Labour carries a Product barcode
- [ ] The product suite and the rewritten products list tests pass without running the backfill migration

## Blocked by

None - can start immediately
