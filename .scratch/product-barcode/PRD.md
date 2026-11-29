Status: ready-for-agent

# Product barcode PRD

## Problem Statement

A physical Product is sold on a retail or wholesale Order by typing its quantity. The shop wants a sticker on the goods, and wants the same scanner gun that already reads an Order QR code to add that Product on the Order. Today a Product has no code of its own. The gun only understands an Order QR code. Scanning a sticker does nothing, and there is nowhere to print one.

## Solution

Each physical Product gets one **Product barcode**: a short code the system assigns, printed as a Code 128 sticker. Every sticker for that Product carries the same code. Scanning it again adds another 1. Labour gets no barcode.

On the add or edit retail or wholesale Order form, a scan adds 1 to the quantity of a Product that is already a row, including a row still at 0. If that Product is not a row, the form shows a short friendly message and stays unchanged. A scan on any other screen is ignored. The Order QR scan keeps working as it does now.

The operator prints from the products list. They type how many identical stickers, and choose one label per page or two labels side by side. Saving an Order still refuses a quantity above what stock in hand allows. The scan itself does not stop at that ceiling.

## User Stories

1. As an operator, I want a physical Product to receive a Product barcode when I create it, so that I can print stickers without inventing a code.
2. As an operator, I want that code chosen by the system, so that I never type a barcode on the product form.
3. As an operator, I want the code to be neither the product name nor the product id, so that a sticker is not the words "9/900 JAKKASH READY FIRKEE" and a scan is not mistaken for an Order QR code.
4. As an operator, I want every sticker for one physical Product to carry that same code, so that scanning the first piece and the second piece both add to the same row.
5. As an operator, I want a second scan of that same code to add 1 again, so that I can count pieces by scanning.
6. As an operator, I want Labour to get no Product barcode, so that a service row is not treated as a piece I can sticker.
7. As an operator, I want a physical Product that already exists to receive a Product barcode, so that I can print stickers for the catalogue I already have.
8. As an operator, I want existing Labour to stay without a barcode, so that the backfill does not invent stickers for services.
9. As an operator, I want editing the name, prices, tax code, or active state to leave the Product barcode unchanged, so that stickers already on the goods keep scanning.
10. As an operator, I want no way to regenerate a Product barcode, so that a printed sticker cannot be orphaned by a new code.
11. As an operator, I want two physical Products in one collection to have different codes, so that a scan hits one Product.
12. As an operator, I want a Product created only in a collection to get its own new code, so that it does not reuse another Product's sticker.
13. As an operator, I want copying a collection to keep each copied Product's barcode, so that a sticker already on the goods still scans in the new collection.
14. As an operator, I want that copy to still start prices and stock at zero, so that last year's prices and counted stock stay behind.
15. As an operator, I want an inactive product left out of that copy, so that collection copy still skips inactive products.
16. As an operator, I want a scan to look up the Product barcode in the active collection only, so that another collection's sticker does not add a row here unless this collection has that code.
17. As an operator, I want the copied Product in the active collection to be the one a shared code finds, so that the sticker follows the catalogue I am selling from.
18. As an operator, I want turning a physical Product into Labour to hide printing and to ignore scans of its old code, so that a service row does not gain quantity from a sticker.
19. As an operator, I want that stored code to remain if I turn it back into a physical Product, so that the old stickers still match.
20. As an operator, I want turning Labour into a physical Product to assign a Product barcode only when it has none, so that a Product which already has stickers keeps them.
21. As an operator, I want a Print barcode action on each physical Product in the products list, so that I can sticker that Product from the catalogue.
22. As an operator, I want no print action on Labour, so that the list does not offer a sticker for a service.
23. As an operator, I want to print an inactive physical Product, so that goods already made can still be stickered.
24. As an operator, I want the print dialog to ask how many stickers, starting at 1, so that I choose the count rather than printing one for every unit of stock in hand.
25. As an operator, I want a count that is not a whole number of at least 1 to be refused, so that I cannot print zero or a fraction of a sticker.
26. As an operator, I want the dialog to offer 1-up and 2-up, starting on 1-up, so that I can match a single 50 mm roll or a two-across roll.
27. As an operator, I want 1-up to print one 50 mm by 25 mm label on each page, so that one page is one sticker.
28. As an operator, I want 2-up to print two identical 50 mm by 25 mm labels side by side on a 100 mm by 25 mm page, so that one page is two stickers.
29. As an operator, I want an odd count in 2-up to leave the last page with one label, so that a count of 5 is two full pages and one single label.
30. As an operator, I want a count of 1 in 2-up to print one page with one label, so that the odd-page rule covers the smallest count.
31. As an operator, I want each label to show a Code 128 symbol of the Product barcode and the product name, so that the gun can read the code and I can see which Product the sticker is.
32. As an operator, I want a later print, after a rename, to show the current product name and the same code, so that the sticker text follows the catalogue and the scan does not.
33. As an operator, I want printing to open the browser print dialog, so that I choose the printer myself.
34. As an operator, I want the symbol to be Code 128 and not an EAN-13, so that the shop is not printing a made-up retail number.
35. As an operator, I want a scan on the add retail Order form to add 1 to that Product's quantity, so that I can build the Order from stickers.
36. As an operator, I want the same scan on the add wholesale Order form, so that wholesale uses the same stickers.
37. As an operator, I want the same scan on the edit retail Order form and the edit wholesale Order form, so that I can add pieces to an Order that already exists.
38. As an operator, I want a Product that is already a row at quantity 0 to go to 1 on the first scan, so that I do not have to type the first piece.
39. As an operator, I want a Product the Order form already lists to count as on the form, so that a row at 0 is enough and the scan does not wait for me to add a line.
40. As an operator, I want a scan of a Product that is not a row to show "That product is not on this order." and leave the form unchanged, so that I am told why nothing was added.
41. As an operator, I want that same message for an unknown code, a code from another collection, a Product with no price for this retail or wholesale Order, and an inactive product that is not already on the Order, so that every miss reads the same way.
42. As an operator, I want the scan not to add a row, so that a miss cannot put a Product on the Order that the form would not offer.
43. As an operator, I want an inactive product that is already on the Order being edited to take the +1, so that a row I can already edit can also be scanned.
44. As an operator, I want a Labour row on the Order to be unchanged by a scan, so that quantity for a service is still typed.
45. As an operator, I want a scan of a code that is not a Product barcode and not an Order QR code to do nothing, so that ordinary typing is left alone.
46. As an operator, I want an Order QR scan to keep finding the Order, including while the Order form is open, so that this feature does not take over the gun's existing job.
47. As an operator, I want a Product barcode scan on the products list, the Orders list, a Bill, or any other screen to do nothing and show no message, so that the gun is quiet until I am on the Order form.
48. As an operator, I want a scan that takes quantity past stock in hand to still add 1, so that I can count the pieces now and sort the stock out before I save.
49. As an operator, I want saving to still refuse a quantity above stock in hand, so that the stock check I already have is unchanged.
50. As an operator, I want an Order being edited to keep today's higher ceiling, stock in hand plus the quantity already saved on that Order, so that putting pieces back on the Order still saves.
51. As an operator, I want a scan past that ceiling to still add 1, and the save to still refuse it, so that the scan and the save follow the same split as typing the quantity.
52. As an operator, I want a scan to update that line's total, the sub total, and the total due the same way typing the quantity does, so that the money matches the new count.
53. As an operator, I want Total firki to stay as it is until I press Calculate, so that a scan does not pretend I pressed that button.
54. As an operator, I want a scan on an Order that cannot be edited because WhatsApp order delivery is in progress to show the existing lock message and leave the quantity unchanged, so that the gun cannot bypass that lock.
55. As an operator, I want a scan while the add-stock dialog is open to do nothing, so that a sticker does not change the Order behind the dialog.
56. As an operator, I want the characters the gun types to be taken back out of whatever field was focused, so that a scan does not leave the code sitting in the quantity, the name, or the notes.
57. As an operator, I want the products list to keep its own sorting, so that printing a barcode does not turn the catalogue into a barcode index.
58. As an operator, I want the product form to stay free of a barcode field, so that the code is assigned and printed, not edited.
59. As an operator, I want a Bill left unchanged, so that a GST document is not filled by scanning stickers.
60. As an operator, I want stock-in, purchases, and the products report left unchanged, so that a Product barcode is for stickers and the Order form.
61. As an operator, I want the glossary to name Product barcode, so that we do not call it the product name, the product id, a code per piece, or an EAN-13.
62. As an operator, I want a decision record that one Code 128 code per physical Product, kept when the Product is copied, replaced both a per-piece serial and an EAN-13, so that the next reader knows why the sticker is not the product id.

## Implementation Decisions

- A Product barcode is one code on a physical Product. Every sticker for that Product carries it. Scanning the same code adds 1 each time. Labour has none. The code is not the product name and not the product id.
- The products table gains a nullable barcode, unique within one collection. Labour is stored as empty. The same code may exist in another collection when a Product was copied. A code is 8 characters from Crockford base32, so it cannot be read as an Order id.
- Creating a physical Product assigns a code. Creating Labour does not. A one-time migration assigns a code to every existing physical Product that lacks one, and leaves Labour empty. After that, the code is not replaced. There is no regenerate action and no field for the operator to type or edit the code.
- Editing the name, prices, tax code, or active state leaves the code as it is. Turning a physical Product into Labour keeps the stored code, hides print, and makes a scan of that code a miss. Turning Labour into a physical Product assigns a code only when the stored code is empty.
- Copying a collection copies the barcode with the name, the category, and the tax code. Prices and stock on the copy still start at zero. An inactive product is still left out. The new collection is empty before the copy, so the copied codes stay unique inside it.
- A scan is recognized only while the add or edit retail or wholesale Order form is open, using the same fast-keys-then-Enter recognition as the Order QR gun. A burst that is an Order id is left for the Order QR scan. A burst that is neither an Order id nor a Product barcode is ignored, and ordinary typing stays. When the form handles a scan, those characters are removed from the focused field.
- The form adds 1 only when the code matches a physical Product in the active collection and that Product is already a row. A row at quantity 0 counts. An inactive product already on the Order being edited counts. The line total, the sub total, and the total due update the same way they do when the quantity is typed. Total firki is not recalculated. The scan does not stop at stock in hand, and it does not change the save rule that quantity must be within stock in hand, or within stock in hand plus the quantity already saved when the Order is being edited.
- Any other barcode-shaped scan on that form shows "That product is not on this order." and does not add a row. That covers an unknown code, a code from another collection, Labour, a Product with no price for this order type, and an inactive product that is not already on the Order. A scan while the Order cannot be edited because WhatsApp order delivery is in progress shows the existing lock message and does not change quantity. A scan while the add-stock dialog is open is ignored. No other screen listens, and none of them shows a message.
- Print lives on the products list, on each physical Product, including an inactive one. Labour has no action. The dialog asks for a whole-number count of at least 1, default 1, and a layout, default 1-up. 1-up is a 50 mm by 25 mm page with one label. 2-up is a 100 mm by 25 mm page with two identical labels side by side. An odd count leaves the last page with one label. Each label is a Code 128 of the Product barcode plus the current product name. Printing opens the browser print dialog. There is no thermal-printer driver and no EAN-13.
- The glossary gains Product barcode: the one scannable code on a physical Product. Every sticker for that Product carries the same code. Labour has none. Avoid the product name, the product id, a code per piece, and an EAN-13.
- A short decision record states that the shop prints one Code 128 code per physical Product and keeps that code when the Product is copied, because a code per piece, an EAN-13, and using the product id were rejected. The product id is already what an Order QR code contains.

## Testing Decisions

- A good test asserts what an operator would notice about the stored code: a new physical Product has a barcode, a new Labour Product has none, editing the Product leaves the code unchanged, a collection copy keeps the code and still starts prices and stock at zero, an inactive product is left out of that copy, and two physical Products in one collection do not share a code. It does not assert SQL text, private helpers, HTTP status lines, or React state.
- There is one seam. The product module is tested by calling create, update, copy, and list through the in-memory stand-in already used for products. Tests do not open a database, boot HTTP, or render a screen.
- The product suite covers a physical create, a Labour create, an update that keeps the code, a copy that keeps the code while prices and stock start at zero and an inactive product is skipped, and a second physical Product in the same collection receiving a different code.
- The backfill of existing products is a migration. This suite does not run it. The Order form scan, the friendly message, the lock, the stock ceiling, and the sticker print are specified above and are not given a test seam.
- Prior art is the product suite: node:test with the in-memory product world. No new frontend suite, and no HTTP or live-database harness.

## Out of Scope

- A distinct barcode for each physical piece, so that the first piece of a Product and the second piece would scan as different codes.
- An operator-typed barcode, an editable barcode, or a regenerate action.
- An EAN-13, including a made-up 13-digit retail number.
- A barcode, a print action, or a scan that adds quantity for Labour.
- Listening for a Product barcode on any screen other than the add or edit retail or wholesale Order form.
- A message when a Product barcode is scanned off that form.
- Adding a Product row that the Order form did not already list.
- Stopping a scan at stock in hand, or changing the save-time stock check.
- Recalculating Total firki on a scan.
- Changing Order QR scanning.
- Scanning or printing on a Bill.
- Changing stock-in, purchases, or the products report.
- Printing a count equal to stock in hand, an A4 sheet of labels to cut apart, or a thermal-printer driver.
- A barcode column or field the operator edits.
- A screen test, an HTTP test, or a database test of the backfill migration.

## Further Notes

- This PRD is published in the local issue tracker. `Status: ready-for-agent` is the triage label.
- The add and edit Order form already lists every Product it offers, including rows at quantity 0. "On the form" means that row is present. A Product is offered when its price for that retail or wholesale Order is above zero and it is active, or when it is inactive and already on the Order being edited.
- The scanner gun is the one that already reads an Order QR code. That QR code is the Order's id. A Product barcode must not be shaped like that id, or the gun's existing scan will try to open an Order.
- Collection copy still takes the name, the category, and the tax code, and still starts prices and stock at zero. This feature adds the Product barcode to what is copied. An inactive product stays left out.
- The glossary entry and the decision record are part of this work, not a precondition already on disk.
