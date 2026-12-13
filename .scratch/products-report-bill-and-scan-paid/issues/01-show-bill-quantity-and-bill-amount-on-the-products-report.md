Status: ready-for-agent

## Parent

[Products report Bill columns and scanner Mark as paid](../PRD.md)

## What to build

The Products report for the open collection lists every Product in product display order, including Labour, inactive Products, and Products with no sales. After Retail Amount, and before the totals, it shows Bill Quantity and Bill Amount. The same columns appear on the PDF and on the CSV download.

Bill Quantity is the sum of that Product's Bill line quantities on Bills in the open collection. Bill Amount is the sum of the stored line totals on those lines: each line's price plus the tax stored on the line. A Product with no Bills shows 0 and 0. A Product that is only on Bills stays on the report with wholesale and retail at 0. Several lines, several rates, and several Bills for one Product add into one pair. A Bill in another collection adds nothing.

Wholesale Quantity, Wholesale Amount, Retail Quantity, and Retail Amount stay the Order line quantities and line prices they are today. Bill money is not folded into them. A Product that is on both Orders and Bills shows the order sums and the bill sums side by side, not a product of the two. Total Quantity is wholesale plus retail plus Bill Quantity. Total Amount is wholesale amount plus retail amount plus Bill Amount. A missing bill figure counts as 0.

CSV quantities and amounts stay plain numbers. Barcode stays the last column, including an all-digit code kept as text and an empty cell when there is no code. The title stays Products Report. A collection with no Products stays the empty report. The Products report page is landscape so the new headers fit. The Order report, the purchases report, and the stocks report stay portrait.

The Client report, Wholesale Sales, and Export are unchanged.

The glossary names the Products report: every Product in one collection, in product display order, with wholesale, retail, and Bill quantity and amount. Wholesale and retail amounts are order line prices. Bill amount is each Bill line's price plus its tax. Total quantity and total amount add the three pairs. Avoid Wholesale Sales, Client report, and Order report.

The CSV builder is the test. It is given rows that already carry wholesale, retail, and bill quantity and amount, and it checks column order, the totals, a row with no Bills, plain amounts, the barcode cell, and a missing bill figure treated as 0. It does not open a database, boot HTTP, or render the PDF. The rule that Bill Amount is the stored line total is the behavior above, not a query test.

## Acceptance criteria

- [ ] The PDF and the CSV show Bill Quantity and Bill Amount after Retail Amount and before Total Quantity, with Barcode last
- [ ] Bill Quantity is the open collection's Bill line quantities for that Product, and Bill Amount is the sum of the stored line totals (price plus the tax on the line)
- [ ] A Product with no Bills shows 0 and 0, and a Product that is only on Bills stays on the report with wholesale and retail at 0
- [ ] Several Bill lines, rates, and Bills for one Product add into one pair, and a Bill in another collection adds nothing
- [ ] Wholesale and retail stay Order line prices, and a Product on both Orders and Bills shows those sums beside the bill sums
- [ ] Total Quantity and Total Amount add the bill pair, and a missing bill figure counts as 0
- [ ] CSV amounts stay plain numbers, and the barcode cell stays text, including an all-digit code and an empty code
- [ ] Row membership and product display order are unchanged, including Labour, inactive Products, and Products with no sales
- [ ] The Products report page is landscape, and the Order report, purchases report, and stocks report stay portrait
- [ ] The Client report, Wholesale Sales, and Export are unchanged
- [ ] The glossary names the Products report as specified
- [ ] The CSV builder covers those cases without a database, HTTP, or a rendered PDF

## Blocked by

None - can start immediately
