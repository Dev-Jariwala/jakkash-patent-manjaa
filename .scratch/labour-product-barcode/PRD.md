Status: ready-for-agent

# Labour Product barcode and Products Report CSV

## Problem Statement

A Product barcode is only assigned when the category is Product. Labour is created with none, existing Labour was left blank, the products list hides Print barcode and Copy barcode for Labour, and an Order scan ignores a Labour row even if a code were stored. The shop now wants to sticker and scan Labour the same way.

The Products Report is a PDF only. It lists every Product in the collection, including Labour and rows with no sales, in product display order, with wholesale and retail quantity and amount plus totals. There is no file the operator can open in a spreadsheet, and the PDF has no barcode column.

## Solution

Labour gets the same Product barcode as a Product whose category is Product: one 8-character Code 128, unique in the collection, chosen by the system. Existing Labour rows that have no code receive one. The code stays when the row is edited, when the category switches either way, and when a collection is copied. The products list can print and copy it. Scanning it on an Order adds quantity the same way a category-Product scan does.

The Products Report PDF stays as it is. The report page also downloads one CSV of those same rows. The file matches the PDF columns, in the same order, then Barcode last. Quantity and amount cells are plain numbers. The barcode cell is the code as text.

## User Stories

1. As an operator, I want a new Labour row to receive a Product barcode when I create it, so that I can sticker a service the same way I sticker a category Product.
2. As an operator, I want that code chosen by the system, so that I never type a barcode on the product form.
3. As an operator, I want a typed barcode on create or edit to be ignored, so that I cannot replace the assigned code.
4. As an operator, I want the code to be neither the product name nor the product id, so that a sticker is not the service name and a scan is not mistaken for an Order QR code.
5. As an operator, I want the code to be 8 characters from the same alphabet a category Product already uses, so that Labour stickers are the same kind of Code 128.
6. As an operator, I want the code not to be an EAN-13, so that the shop is not printing a made-up retail number.
7. As an operator, I want every sticker for one Labour row to carry that same code, so that scanning the first sticker and the second sticker both add to the same row.
8. As an operator, I want two Labour rows in one collection to have different codes, so that a scan hits one Product.
9. As an operator, I want two category Products in one collection to keep receiving different codes, so that giving Labour a code does not loosen uniqueness.
10. As an operator, I want a Labour row that already exists and has no code to receive one, so that I can sticker the catalogue I already have.
11. As an operator, I want that backfill to include inactive Labour, so that a service I turned off is not left without a code.
12. As an operator, I want a Labour row that already has a code to keep it during the backfill, so that a code stored when the row was a category Product is not replaced.
13. As an operator, I want each empty Labour row to receive its own code, so that a Labour row copied before it had a code is not left blank and is not forced to share a code that never existed.
14. As an operator, I want editing the name, prices, tax code, or active state to leave the Product barcode unchanged, so that stickers already printed keep scanning.
15. As an operator, I want no way to regenerate a Product barcode, so that a printed sticker cannot be orphaned by a new code.
16. As an operator, I want switching Labour to category Product to keep the same code, so that stickers already on the service still match.
17. As an operator, I want switching a category Product to Labour to keep the same code, so that the old stickers still match after the category change.
18. As an operator, I want printing and scanning to follow the row after either switch, so that a Labour row is no longer hidden from the sticker and the gun.
19. As an operator, I want a Labour row that still has no code, and is then saved, to receive a code whether it stays Labour or becomes a category Product, so that a save fills a blank the backfill has not reached yet.
20. As an operator, I want copying a collection to keep each copied Labour row's barcode, so that a sticker already printed still scans in the new collection.
21. As an operator, I want that copy to still start prices and stock at zero, so that last year's prices and counted stock stay behind.
22. As an operator, I want an inactive product left out of that copy, so that collection copy still skips inactive products.
23. As an operator, I want a Product created only in a collection to get its own new code, whether it is Labour or not, so that it does not reuse another Product's sticker.
24. As an operator, I want a scan to look up the Product barcode in the active collection only, so that another collection's sticker does not add a row here unless this collection has that code.
25. As an operator, I want a Print barcode action on a Labour row in the products list, so that I can sticker it from the catalogue.
26. As an operator, I want a Copy barcode action on a Labour row that has a code, so that I can copy the code the same way I copy a category Product's code.
27. As an operator, I want to print an inactive Labour row, so that a sticker is still available after I turn the row off.
28. As an operator, I want the existing print dialog, count, and layout, so that a Labour sticker is the same kind of sticker as a category Product.
29. As an operator, I want each label to show a Code 128 of the Product barcode and the current product name, so that the gun can read the code and I can see which row the sticker is.
30. As an operator, I want a scan on the add retail Order form to add 1 to that Labour row's quantity, so that I can build the Order from a Labour sticker.
31. As an operator, I want the same scan on the add wholesale Order form, so that wholesale uses the same stickers.
32. As an operator, I want the same scan on the edit retail Order form and the edit wholesale Order form, so that I can add to an Order that already exists.
33. As an operator, I want a Labour row that is already on the form at quantity 0 to go to 1 on the first scan, so that I do not have to type the first unit.
34. As an operator, I want a scan of a Labour row that is not on the Order to show "That product is not on this order." and leave the form unchanged, so that a miss still reads the same way.
35. As an operator, I want that same message for an unknown code, a code from another collection, a Product with no price for this retail or wholesale Order, and an inactive product that is not already on the Order, so that those misses are unchanged.
36. As an operator, I want the scan not to add a row, so that a miss cannot put a Product on the Order that the form would not offer.
37. As an operator, I want an inactive Labour row that is already on the Order being edited to take the +1, so that a row I can already edit can also be scanned.
38. As an operator, I want a scan of a code that is not a Product barcode and not an Order QR code to do nothing, so that ordinary typing is left alone.
39. As an operator, I want an Order QR scan to keep finding the Order, including while the Order form is open, so that this feature does not take over the gun's existing job.
40. As an operator, I want the empty lines barcode to keep clearing quantities and money on an open Order, so that the shop barcode is unchanged.
41. As an operator, I want a Product barcode scan on the products list, the Orders list, a Bill, the Products Report, or any other screen to do nothing and show no message, so that the gun is quiet until I am on the Order form.
42. As an operator, I want a scan that takes quantity past stock in hand to still add 1, so that I can count now and sort the stock out before I save.
43. As an operator, I want saving to still refuse a quantity above stock in hand, so that the stock check I already have is unchanged.
44. As an operator, I want an Order being edited to keep today's higher ceiling, stock in hand plus the quantity already saved on that Order, so that putting units back on the Order still saves.
45. As an operator, I want a scan to update that line's total, the sub total, and the total due the same way typing the quantity does, so that the money matches the new count.
46. As an operator, I want Total firki to stay as it is until I press Calculate, so that a scan does not pretend I pressed that button.
47. As an operator, I want a scan on an Order that cannot be edited because WhatsApp order delivery is in progress to show the existing lock message and leave the quantity unchanged, so that the gun cannot bypass that lock.
48. As an operator, I want a scan while the add-stock dialog is open to do nothing, so that a sticker does not change the Order behind the dialog.
49. As an operator, I want the characters the gun types to be taken back out of whatever field was focused, so that a scan does not leave the code sitting in the quantity, the name, or the notes.
50. As an operator, I want a Bill left unchanged, so that a GST document is not filled by scanning stickers.
51. As an operator, I want stock-in and purchases left unchanged, so that a Product barcode is still not a stock-in scan.
52. As an operator, I want the Products Report PDF to keep its current columns, so that the printed report does not grow a barcode column.
53. As an operator, I want those PDF amounts to stay grouped the Indian way, with no rupee sign, so that the PDF looks as it does today.
54. As an operator, I want a CSV download on the Products Report page when the report has rows, so that I can open the same report in a spreadsheet.
55. As an operator, I want no CSV when the report has no rows, so that an empty report does not download an empty file.
56. As an operator, I want one CSV, not an Excel workbook, so that the download matches the other spreadsheet files in the shop.
57. As an operator, I want the file named so I can tell it is the Products Report, so that it does not sit in my downloads as an unnamed export.
58. As an operator, I want the CSV to list the same rows as the PDF, in the same product display order, so that the spreadsheet is that report and not a different cut of the catalogue.
59. As an operator, I want those rows to include Labour, inactive products, and products with no sales, so that the file does not drop rows the PDF still shows.
60. As an operator, I want the columns to be Product Name, Wholesale Quantity, Wholesale Amount, Retail Quantity, Retail Amount, Total Quantity, Total Amount, and Barcode, in that order, so that the PDF columns stay put and the code is the extra column at the end.
61. As an operator, I want no category column, so that the file does not add a field the PDF does not have.
62. As an operator, I want quantities and the three amounts as plain numbers, so that Excel can sum them.
63. As an operator, I want 100000 in an amount cell rather than 1,00,000, so that grouping does not stop a sum.
64. As an operator, I want the total quantity and total amount to be the same sums the PDF uses, so that the spreadsheet totals match the report.
65. As an operator, I want the Barcode cell to be the code itself, such as AB12CD34, so that I read the code and not a picture of the bars.
66. As an operator, I want an all-digit code to stay the full 8 characters when Excel opens the file, so that a code made only of digits is not shortened.
67. As an operator, I want an empty barcode cell when a row has no code, so that a blank is blank and not a placeholder word.
68. As an operator, I want the glossary to say a Product barcode belongs to a Product whether its category is Product or Labour, so that we stop saying Labour has none.
69. As an operator, I want the glossary to say a Product sticker is printed for that Product, including Labour, so that the tag is not described as category Product only.
70. As an operator, I want a decision record that Labour carries the same Product barcode, so that a later reader knows why Labour is no longer left blank.

## Implementation Decisions

- A Product barcode is one code on a Product, whether the category is Product or Labour. Every sticker for that Product carries it. Scanning the same code adds 1 each time. The code is not the product name and not the product id.
- Creating a Product assigns a code for both categories. An operator-typed code is ignored. The code stays 8 characters from the existing alphabet, unique within one collection. The same code may exist in another collection when a Product was copied.
- A one-time migration assigns a code to every existing Labour row whose barcode is empty, including inactive Labour. A Labour row that already has a code keeps it. Two empty Labour rows, including a pair produced by a collection copy from before Labour had codes, each receive their own code. The uniqueness rule already on the catalogue is unchanged.
- Editing the name, prices, tax code, active state, or category leaves a stored code as it is. A save of a row that still has no code assigns one, for Labour and for category Product. There is no regenerate action and no barcode field on the product form.
- Copying a collection copies the barcode with the name, the category, and the tax code. Prices and stock on the copy still start at zero. An inactive product is still left out.
- The products list shows Print barcode and Copy barcode for Labour the same way it does for a category Product, including an inactive row. Copy still copies the code text. The print dialog, the count, the layout, and the Code 128 label with the current product name are unchanged.
- A scan is still recognized only while the add or edit retail or wholesale Order form is open. Labour is no longer treated as a miss just because it is Labour. The form adds 1 only when the code matches a Product in the active collection and that Product is already a row. A row at quantity 0 counts. An inactive product already on the Order being edited counts. The line total, the sub total, and the total due update the same way they do when the quantity is typed. Total firki is not recalculated. The scan does not stop at stock in hand, and it does not change the save rule.
- Any other barcode-shaped scan on that form still shows "That product is not on this order." and does not add a row. That covers an unknown code, a code from another collection, a Product with no price for this order type, and an inactive product that is not already on the Order. The WhatsApp order-delivery lock, the add-stock dialog, the empty lines barcode, and Order QR scanning stay as they are. No other screen listens.
- The Products Report PDF is unchanged: same columns, same rows, same product display order, same grouped amounts with no rupee sign. It does not show a barcode.
- The report payload includes each row's barcode. The report page, when it has rows, downloads one CSV named as the Products Report. It does not download an Excel workbook. There is no download when the report has no rows. The download is built in the browser from the rows already loaded for the PDF.
- CSV columns, in order, are Product Name, Wholesale Quantity, Wholesale Amount, Retail Quantity, Retail Amount, Total Quantity, Total Amount, and Barcode. Rows match the PDF, including Labour, inactive products, and products with no sales. Quantities and the three amounts are plain numbers, and the two totals are the same sums the PDF shows. The barcode cell is the code as text, written so a spreadsheet does not shorten an all-digit code (a leading tab inside the quoted field). A row with no code has an empty barcode cell. There is no category column.
- The glossary Product barcode becomes: the one scannable code on a Product, whether its category is Product or Labour. Every sticker for that Product carries the same code. Product sticker drops the line that Labour has none.
- A short decision record states that Labour carries the same Product barcode, because a code that existed only in the spreadsheet was rejected. The earlier record that Labour has none is what this replaces.

## Testing Decisions

- A good test asserts what an operator would notice: a new Labour row has a Product barcode, editing it or switching its category leaves that code unchanged, a collection copy keeps it and still starts prices and stock at zero, and the CSV has the PDF columns plus Barcode, with plain amounts and the code as text. It does not assert SQL text, private helpers, HTTP status lines, or React state.
- There are two seams. The product module is tested by calling create, update, and copy through the in-memory stand-in already used for products. The CSV is tested as a pure function from report rows to CSV text. Tests do not open a database, boot HTTP, render the PDF, or open Excel.
- The product suite covers a Labour create that receives a code and ignores a typed one, an edit and a category switch that keep the code, a save that assigns a code when the stored code is missing, a copy that keeps a Labour code while prices and stock start at zero and an inactive product is skipped, and two Labour rows in one collection receiving different codes.
- The CSV builder covers column order, the same totals the PDF sums, plain amounts such as 100000 rather than 1,00,000, a barcode cell whose visible code is the full 8 characters including an all-digit code, and an empty barcode cell when the row has no code.
- The products list tests and the Order scan tests already lock the old rule that Labour has no sticker and a scan skips it. Those tests are rewritten in place so a Labour row can be printed, copied, and scanned. They are not a new harness. The backfill of existing Labour is a migration and this suite does not run it.
- Prior art for the product module is the product suite: node:test with the in-memory product world. Prior art for the file is the clients CSV download, which is built in the browser and is not itself under test. No new screen suite, and no HTTP or live-database harness.

## Out of Scope

- An Excel workbook (.xlsx), or a second download beside the CSV.
- A barcode column on the Products Report PDF, or changing the PDF's grouped amounts.
- A category column, a price column, or a stock column on the CSV.
- Changing which rows the Products Report includes, or changing product display order.
- A distinct barcode for each physical piece.
- An operator-typed barcode, an editable barcode, or a regenerate action.
- An EAN-13, including a made-up 13-digit retail number.
- A new sticker size, layout, or printer path. Labour uses the dialog a category Product already uses.
- Listening for a Product barcode on any screen other than the add or edit retail or wholesale Order form.
- Scanning or printing on a Bill, on stock-in, or on purchases.
- Changing the empty lines barcode or Order QR scanning.
- Adding a Product row that the Order form did not already list.
- Stopping a scan at stock in hand, or changing the save-time stock check.
- Recalculating Total firki on a scan.
- A screen test of the PDF viewer, an HTTP test, or a database test of the backfill migration.

## Further Notes

- This PRD is published in the local issue tracker. `Status: ready-for-agent` is the triage label.
- The glossary entries and the decision record are part of this work, not a precondition already on disk. Today the glossary and the earlier Product barcode decision still say Labour has none.
- A Labour row copied while its barcode was empty does not share a code with its source after the backfill, because there was no code to keep. A collection copy made after this change keeps the code.
- The add and edit Order form already lists every Product it offers, including rows at quantity 0. "On the form" means that row is present. A Product is offered when its price for that retail or wholesale Order is above zero and it is active, or when it is inactive and already on the Order being edited. Labour follows that same offer rule.
- The scanner gun is the one that already reads an Order QR code. A Product barcode must stay a shape that gun will not treat as an Order id.
