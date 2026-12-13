Status: ready-for-agent

# Products report Bill columns and scanner Mark as paid

## Problem Statement

The Products report lists each Product's wholesale and retail quantity and amount, then a total of those two pairs. Bills for the same Products are missing, so the report cannot show how much of a Product was sold on a Bill, or the money after tax.

The scanned-order dialog offers Mark ready for pickup, Mark as paid, and Mark as delivered. At the counter, Mark as paid should settle the Order and hand it over in one press. Mark ready for pickup is the action that sends a Pickup message, and that message should not go out from this dialog.

## Solution

The Products report, on the PDF and on the CSV download, gains Bill Quantity and Bill Amount after the retail pair. Bill Quantity is how many of that Product were on Bills in the open collection. Bill Amount is those Bill lines' price plus tax. Total Quantity and Total Amount add the bill pair to wholesale and retail. Wholesale and retail stay order line prices.

On the scanned-order dialog, an Order that still has a balance shows only Mark as paid, plus Close. That press asks with the existing deliver confirmation, then performs the Delivered handover: the balance is folded into the advance, the Order is Delivered, Ready for pickup is set when it was empty, and no Pickup message is sent. An Order that is already Paid and not Delivered shows only Mark as delivered, which keeps today's handover. An Order that is already Delivered shows only Close. Mark ready for pickup is not on this dialog.

## User Stories

1. As an operator, I want the Products report PDF to show Bill Quantity and Bill Amount for each Product, so that Bill sales sit beside wholesale and retail.
2. As an operator, I want those two columns after Retail Amount and before Total Quantity, so that the three pairs read wholesale, retail, then Bill, and the totals come last.
3. As an operator, I want Bill Quantity to be the quantities of that Product on Bills in the open collection, so that I see how many were billed here.
4. As an operator, I want several Bill lines for one Product, including lines at different rates and lines on different Bills, to add into one Bill Quantity, so that the Product is one row.
5. As an operator, I want Bill Amount to be the sum of those lines' price plus tax, so that the column is the money after tax.
6. As an operator, I want a within-state line and an interstate line to contribute the tax that line already stored, so that CGST and SGST or IGST are both the saved tax.
7. As an operator, I want a Bill line with no tax to contribute its price as Bill Amount, so that an exempt line is still money on the report.
8. As an operator, I want Bill Amount to use the amounts stored on the Bill, so that a later change to a tax code does not rewrite the report.
9. As an operator, I want a Product with no Bills to show Bill Quantity 0 and Bill Amount 0, so that the columns are present on every row.
10. As an operator, I want a Product that is only on Bills, with no Orders, to stay on the report with wholesale and retail at 0 and the bill pair filled, so that a Bill-only Product is not dropped.
11. As an operator, I want Wholesale Quantity and Wholesale Amount to stay the wholesale Order line quantities and line prices, so that Bill money is not folded into wholesale.
12. As an operator, I want Retail Quantity and Retail Amount to stay the retail Order line quantities and line prices, so that Bill money is not folded into retail.
13. As an operator, I want a Product that is on both Orders and Bills to show the order sums and the bill sums side by side, so that the two kinds of sale are not multiplied together.
14. As an operator, I want Total Quantity to be wholesale quantity plus retail quantity plus Bill Quantity, so that the total counts every pair on the row.
15. As an operator, I want Total Amount to be wholesale amount plus retail amount plus Bill Amount, so that the total includes the bill money after tax.
16. As an operator, I want the CSV download to use that same column order, so that the file matches the PDF.
17. As an operator, I want CSV quantities and amounts to stay plain numbers, so that a spreadsheet does not receive a grouped rupee figure.
18. As an operator, I want Barcode to stay the last column, so that the code is still at the end of the row.
19. As an operator, I want an all-digit barcode to stay text in the CSV, so that a spreadsheet does not shorten it.
20. As an operator, I want a Product with no barcode to keep an empty barcode cell, so that a missing code is blank.
21. As an operator, I want the report to keep every Product in the open collection, in product display order, including Labour, inactive Products, and Products with no sales, so that the new columns do not change which rows appear.
22. As an operator, I want a Bill in another collection to leave this report's bill pair unchanged, so that I am looking at the open collection.
23. As an operator, I want the Products report PDF wide enough to read Bill Quantity and Bill Amount, so that the new headers are not crushed.
24. As an operator, I want the Order report, the purchases report, and the stocks report to keep their portrait pages, so that only the Products report widens.
25. As an operator, I want the Products report title to stay Products Report, so that the page is still that report.
26. As an operator, I want a collection with no Products to keep today's empty report, so that the new columns do not invent a row.
27. As an operator, I want the scanned-order dialog, for an Order that still has a balance and is not Delivered, to offer Mark as paid and Close, so that one button settles and hands the Order over.
28. As an operator, I want that same dialog to hide Mark as delivered and Mark ready for pickup, so that I do not pick a second action while a balance remains.
29. As an operator, I want the dialog to say that Mark as paid settles the balance and marks the Order Delivered, that Ready for pickup is set when it was empty, and that no Pickup message is sent, so that I know the press before I choose it.
30. As an operator, I want the dialog title to stay Update scanned order status, so that a scan is still that dialog.
31. As an operator, I want Mark as paid to ask with the existing deliver confirmation before anything is saved, so that I can stop.
32. As an operator, I want that confirmation, when the Order is not Ready for pickup, to say the Order will be marked Delivered and Ready for pickup and that no Pickup message is sent, so that the handover wording I already know still appears.
33. As an operator, I want that confirmation, when the Order is already Ready for pickup, to stay the short delivered confirmation, so that the extra ready wording appears only when Ready for pickup will be set.
34. As an operator, I want Cancel to leave the Order unpaid, not Delivered, and with Ready for pickup unchanged, so that backing out saves nothing.
35. As an operator, I want Continue to fold the balance into the advance and leave nothing due, so that the Order is Paid.
36. As an operator, I want Continue to mark the Order Delivered in that same save, so that the handover is one save with the settlement.
37. As an operator, I want Continue to set Ready for pickup when it was empty, and to keep the existing time when the Order was already Ready for pickup, so that the shelf step matches a Delivered handover.
38. As an operator, I want Continue to send no Pickup message, so that the Client is not asked to collect an Order I just handed over.
39. As an operator, I want that save to leave the Pickup WhatsApp cell empty when Ready for pickup was set only by the handover, so that an Order with no pickup attempt does not look like a failed message.
40. As an operator, I want the WhatsApp Service Toggle, on or off, to make no difference to this press, so that the dialog never queues a Pickup message.
41. As an operator, I want a failed save to leave the Order unpaid and not Delivered, so that a failure does not stop halfway as Paid only.
42. As an operator, I want the dialog to stay open after a successful handover and show the Order Paid and Delivered, with only Close, so that I can see the result and scan the next Order.
43. As an operator, I want an Order that is already Paid and not Delivered to offer Mark as delivered and Close, so that I can still hand over an Order that was settled earlier.
44. As an operator, I want that dialog to hide Mark as paid and Mark ready for pickup, so that a Paid Order has one handover button.
45. As an operator, I want that dialog to keep the sentence that the Order is already paid and can be marked delivered from here, so that the already-paid case still reads as it does today.
46. As an operator, I want Mark as delivered on that Order to keep today's deliver confirmation and today's Delivered save, so that an already-Paid handover is unchanged.
47. As an operator, I want an already-Paid Order that is not Ready for pickup to become Ready for pickup on that save, with no Pickup message, so that the handover still sets the shelf step.
48. As an operator, I want an already-Paid Order that is already Ready for pickup to keep that time and to get no second Pickup message, so that the handover does not look like a new shelf step.
49. As an operator, I want an Order that is already Delivered to offer only Close, so that a finished Order is not settled or handed over again.
50. As an operator, I want that dialog to keep the sentence that the Order is already delivered and settled, so that I close it and continue scanning.
51. As an operator, I want a Delivered Order to offer only Close even if a balance were still stored, so that Delivered wins over Mark as paid.
52. As an operator, I want Mark as paid and Mark as delivered to stay disabled while WhatsApp Order Delivery or a Pickup message is Processing, so that the balance is not folded while that PDF is being made.
53. As an operator, I want the orders list to keep its own Mark ready for pickup and Mark as delivered, so that this dialog does not change the list.
54. As an operator, I want the Order report's Mark ready for pickup to keep sending a Pickup message for an Order that is not Delivered, so that the report is still where that message is sent.
55. As an operator, I want Mark ready for pickup on the orders list to keep sending a Pickup message, so that I can still tell a Client to collect when I am not using this dialog.
56. As an operator, I want a payment-only settlement, where it still exists apart from this dialog, to make the Order Paid without marking it Delivered, so that Paid and Delivered stay different facts.
57. As an operator, I want the Client report, Wholesale Sales, and Export left unchanged, so that this report's bill pair is not those numbers.
58. As an operator, I want the glossary to name Paid as an Order with nothing remaining due, which can be true without Delivered, so that the scanner's button is not a second meaning of Delivered.
59. As an operator, I want the glossary to name the Products report as every Product in one collection, in product display order, with wholesale, retail, and Bill quantity and amount, Bill amount being price plus tax, and the totals adding the three pairs, so that Wholesale Sales and the Client report stay different reports.

## Implementation Decisions

- The Products report still lists every Product in the open collection, in product display order, including Labour, inactive Products, and Products with no sales. Wholesale quantity and amount remain the sums of wholesale Order line quantity and line price. Retail quantity and amount remain the same for retail Orders. Those order sums stay the population they are today.
- Bill Quantity is the sum of Bill line quantities for that Product on Bills in the open collection. Bill Amount is the sum of the stored line totals on those lines. A line total is the line price plus the tax stored on the line. The report does not recompute tax from the live tax code, and it does not add price and tax a second time in the page. A Product with no Bills contributes 0 and 0. A Bill in another collection contributes nothing.
- Order lines and Bill lines are aggregated separately and then attached to the Product. One combined sum across both detail tables would multiply a Product that appears on both. A Product on two wholesale lines and two Bill lines shows the order sum and the bill sum, not their product.
- The PDF and the CSV share one column order: Product Name, Wholesale Quantity, Wholesale Amount, Retail Quantity, Retail Amount, Bill Quantity, Bill Amount, Total Quantity, Total Amount, Barcode. Total Quantity is the three quantities added. Total Amount is the three amounts added. A missing bill figure is treated as 0 so a row cannot become a blank total. CSV number cells stay plain numbers. The barcode cell stays the existing text cell, including the all-digit form and the empty cell.
- The Products report page is landscape so the two new headers fit. The shared table used by the Order report, the purchases report, and the stocks report stays portrait. The title stays Products Report. An empty collection stays the empty report.
- Paid means nothing remaining due. The scanned-order dialog chooses buttons from Delivered and Paid only. Delivered: Close only, and the existing delivered sentence stays. A balance remaining and not Delivered: Mark as paid and Close. The sentence is: Mark as paid settles the balance and marks this order delivered. Ready for pickup is set when it was empty, and no Pickup message is sent. Paid and not Delivered: Mark as delivered and Close, and the existing already-paid sentence stays. The title stays Update scanned order status. Mark ready for pickup is absent in every state.
- Mark as paid and Mark as delivered both open the existing deliver confirmation. That copy already says Delivered and Ready for pickup, and that no Pickup message is sent, when Ready for pickup is empty. It stays the short delivered confirmation when Ready for pickup is already set. Cancel writes nothing.
- Continue is the existing Delivered save, once. That save folds a remaining balance into the advance, sets nothing due, sets Delivered, sets Ready for pickup when it was empty, keeps an existing Ready for pickup time, enqueues no Pickup message, and writes no pickup status. The dialog does not call a payment-only update first, and it does not call Mark ready for pickup. A failed save leaves the Order as it was. The success message is that save's existing message. The dialog stays open on the returned Order, which is then Paid and Delivered, so only Close remains.
- The existing edit lock still disables the button while WhatsApp Order Delivery or a Pickup message is Processing. The orders list, the Order report, and any payment-only settlement outside this dialog are unchanged.
- The glossary adds Paid: an Order with nothing remaining due, because the balance was folded into the advance. An Order can be Paid and not Delivered. Avoid Delivered. It adds Products report: every Product in one collection, in product display order, with wholesale, retail, and Bill quantity and amount. Wholesale and retail amounts are order line prices. Bill amount is each Bill line's price plus its tax. Total quantity and total amount add the three pairs. Avoid Wholesale Sales, Client report, and Order report. No new decision record. The Delivered save is already the record that a handover sets Ready for pickup and sends no Pickup message.

## Testing Decisions

- A good test asserts what an operator would notice: the Products report columns and totals, which buttons the scanned-order dialog offers, and that confirming a button is the Delivered handover. It does not assert SQL text, PDF markup, dialog markup, or React state.
- There are two seams. Neither opens a database, boots HTTP, or renders a screen.
- The Products report seam is the existing CSV builder. It is given rows that already carry wholesale, retail, and bill quantity and amount. It covers column order, Bill Amount included in Total Amount, Bill Quantity included in Total Quantity, a row with no Bills, plain amounts, the barcode cell, and a missing bill figure treated as 0. Prior art is that builder's tests. The rule that Bill Amount is the stored line total is specified in the stories and is not a query test.
- The scanner seam is a pure dialog choice beside the existing deliver confirmation. It is given whether the Order is Paid, whether it is Delivered, and whether Ready for pickup is set. It reports the buttons, the dialog sentence, the confirmation copy, and that Continue is the Delivered handover rather than a payment-only update or Mark ready for pickup. The cases are: a balance remaining and not Delivered, including when Ready for pickup is already set; Paid and not Delivered, including when Ready for pickup is empty; Delivered, including when a balance is still stored. Cancel is not a save. Prior art is the deliver confirmation tests.
- The existing Delivered decision tests stay as they are. They already show that the handover folds the balance, sets Ready for pickup when it was empty, and queues no Pickup message. They are not the seam for which button is on the dialog. The WhatsApp worker is not a seam. The orders list and the Order report are not retested.

## Out of Scope

- A date range, a paid filter, or a delivered filter on the Products report.
- Folding Bill Amount into Wholesale Amount or Retail Amount.
- Changing Wholesale Sales, the Client report, or Export.
- Recomputing Bill tax from the live tax code.
- A barcode column that is new, or a category column, or a stock column.
- Portrait layout for the Order report, the purchases report, or the stocks report.
- Mark ready for pickup on the scanned-order dialog, including a Pickup message from Mark as paid.
- Showing Mark as delivered while a balance remains.
- Changing the orders list, or the Order report's Mark ready for pickup.
- Changing the Delivered save itself, including backfilling Orders already Delivered and not Ready for pickup.
- Making a payment-only settlement also mark Delivered.
- A new decision record.
- A browser test, an HTTP test, or a database test of the report query, the dialog, or the confirmation.

## Further Notes

- This PRD is published in the local issue tracker. `Status: ready-for-agent` is the triage label.
- ADR-0038 is the Delivered save this dialog calls. This PRD chooses which button on the scanned-order dialog calls it. It does not change that save.
- ADR-0021 is why Bill Amount is the stored line total: price plus tax on the full price, with no discount. The report sums those stored totals.
- ADR-0005 is why the button stays disabled while WhatsApp Order Delivery or a Pickup message is Processing.
- Wholesale Sales remains retail's sibling that includes every Bill's Total bill in the collection. The Products report's wholesale amount stays order line prices, and its new Bill Amount is per Product, not that shop total.
