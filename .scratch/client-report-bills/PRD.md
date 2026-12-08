Status: ready-for-agent

# Client report Bills PRD

## Problem Statement

The client report, opened from the eye on the clients list, shows one Client's wholesale Orders in the open collection. It does not show that Client's Bills. An operator who sold to the same Client on a tax invoice cannot see those products, quantities, or the amount before tax next to the wholesale Orders. Retail Orders are not the gap. The printed tax invoice, Export, and Wholesale Sales are not the gap.

## Solution

The client report keeps the wholesale Orders and the client heading as they are today. When this Client has one or more Bills in the open collection, a Bill table is added under the order table. Each Bill is listed with its Bill number, date, and Bill lines. The money shown for a Bill is the amount before tax: each line's price, and the Bill's total value under the words Total Taxable Value. CGST, SGST, IGST, and Total bill are not shown.

Bill lines are also folded into the products table. The same Product at the same rate is one row. Quantities are added, and the amount added is the before-tax price. The products row uses today's product name. The Bill table uses the product name stored on the Bill line. A Client with no Bills in the open collection sees the report exactly as it is today. The glossary names the Client report.

## User Stories

1. As an operator, I want the eye on the clients list to open the Client report for that Client's mobile in the open collection, so that I am still looking at one Client in one collection.
2. As an operator, I want the heading to keep the Client's name, mobile, address, and client profile as they are on the clients screen today, so that a later edit of the Client is what I see at the top.
3. As an operator, I want the heading to ignore the name and address copied onto a Bill, so that the report is not a reprint of an old tax invoice.
4. As an operator, I want a Client marked GST not applicable to keep showing N/A on the report, so that the GST mark on the clients screen is unchanged.
5. As an operator, I want a Client whose GST is blank to keep a blank GST on the report, so that blank and N/A stay different.
6. As an operator, I want wholesale Orders to stay on the report, so that the order table I already use is still there.
7. As an operator, I want retail Orders left off the report, so that the eye still means wholesale.
8. As an operator, I want the order table's columns and footers left as they are, including Total Firki, the order total, discount, advance, paid, and due, so that a wholesale Order reads the same way it does today.
9. As an operator, I want a Bill never to appear as a row in the order table, so that a tax invoice is not mistaken for a wholesale Order.
10. As an operator, I want the products table to keep listing wholesale Order products first, in the order it already lists them, so that adding Bills does not shuffle the rows I already know.
11. As an operator, I want each Bill line's quantity and before-tax price added into the products table, so that what was sold on a tax invoice is in the same product list.
12. As an operator, I want the same Product at the same rate, whether it came from a wholesale Order or a Bill, to be one products row, so that I see one quantity and one amount.
13. As an operator, I want a rate of 100 and a rate of 100.00 to count as the same rate, so that a Bill and an Order for the same price join.
14. As an operator, I want a different rate for the same Product to stay a second products row, so that two prices are not mixed.
15. As an operator, I want the products row to show today's product name, so that a rename on the products screen is the name on that table.
16. As an operator, I want a Product that appears only on a Bill to be a new products row at the bottom, so that it does not push the wholesale rows around.
17. As an operator, I want the products row's amount for a Bill line to be that line's before-tax price, so that paise already rounded on the Bill are not recalculated.
18. As an operator, I want the products table's Total Firki to include Bill quantities, so that the quantity footer matches the rows.
19. As an operator, I want the products table's G.Total to include those before-tax Bill amounts, so that the money footer matches the rows.
20. As an operator, I want G.Total to keep the words G.Total, so that the products table is not relabeled.
21. As an operator, I want tax left out of G.Total, so that the products total is not the amount the Client was charged after GST.
22. As an operator, I want G.Total not to be read as Wholesale Sales, so that this report and the analytics card are not expected to match.
23. As an operator, I want a Bill table under the order table when this Client has at least one Bill in the open collection, so that each tax invoice has its own place.
24. As an operator, I want the Bill table left off the page when this Client has no Bill in the open collection, so that a wholesale-only Client sees today's report.
25. As an operator, I want a Client with Bills and no wholesale Orders to still see the products table, an empty order table, and the Bill table, so that the tax invoices are not dropped.
26. As an operator, I want only Bills whose receiver mobile is this Client's mobile, so that another Client's tax invoices stay off the page.
27. As an operator, I want only Bills in the open collection, so that another collection's tax invoices stay off the page.
28. As an operator, I want a Bill saved under an older mobile to stay on that older mobile's report, so that the report follows the mobile the same way wholesale Orders do.
29. As an operator, I want every saved Bill for that mobile and collection included, so that there is no date window and no hidden status filter.
30. As an operator, I want an edited Bill to show its current lines, names, and total value, so that a correction replaces what the report used to show.
31. As an operator, I want Bills listed oldest date first, so that I read the collection from the start.
32. As an operator, I want two Bills on the same date ordered by series name, then bill year, then numeric serial, so that serial 9 comes before 10 and serial 99 comes before 100.
33. As an operator, I want each Bill to show its Bill number, the number printed on the tax invoice, so that I can match the report to that paper.
34. As an operator, I want the Bill number in the first column, on the first product row only, so that it sits the way an order number sits.
35. As an operator, I want the date in the next column, on that same first row only, so that the date sits beside the Bill number.
36. As an operator, I want later product rows of that Bill to leave the Bill number and the date blank, so that the number is not repeated down the page.
37. As an operator, I want the date written day-month-year, so that it matches the date on the tax invoice.
38. As an operator, I want the full Bill number visible, so that the series, year, and serial are not cut off.
39. As an operator, I want the Bill's product rows in the Bill's own line order, so that they follow the tax invoice.
40. As an operator, I want each Bill row to show the product name stored on the Bill line, so that a later rename does not change the name on that paper's block.
41. As an operator, I want Red manja on a saved Bill, later renamed Red manja 60m, to stay Red manja on the Bill table and become Red manja 60m on the products table, so that the paper and the products list each keep their own name.
42. As an operator, I want those two names to still add their quantities into one products row when the rate matches, so that the rename does not split the count.
43. As an operator, I want each Bill row to show quantity, rate, and the before-tax line price, so that the row matches the Total column of the tax invoice.
44. As an operator, I want the HSN left off the Bill table, so that the report does not grow a code column the other tables do not have.
45. As an operator, I want each Bill to end with Total Firki for the quantities on that Bill, so that the quantity footer matches the order table's words.
46. As an operator, I want each Bill to end with Total Taxable Value for that Bill's total value, so that the money footer matches the words on the tax invoice.
47. As an operator, I want CGST, SGST, and IGST left off, so that the tax amount is not on this report.
48. As an operator, I want Total bill left off, so that the final amount after tax is not on this report.
49. As an operator, I want the bank block, the amount in words, and the terms left off, so that the Bill table is not a second copy of the tax invoice.
50. As an operator, I want no discount, advance, paid, or due on a Bill block, so that Order payment lines are not invented for a Bill.
51. As an operator, I want no line that adds every Bill's total value together, so that the only combined money figure is G.Total on the products table.
52. As an operator, I want Bill amounts printed as plain numbers, the way the order table prints them, so that the page uses one way of writing rupees.
53. As an operator, I want paise kept when the Bill has them, so that 100.50 is not shown as 100.
54. As an operator, I want a wholesale line of 10 at rate 100 and a Bill line of 4 at rate 100, with a before-tax price of 400, to show one products row of quantity 14 and amount 1400, and a Bill block of quantity 4 and Total Taxable Value 400, so that the example is checkable.
55. As an operator, I want the 72 of tax and the 472 Total bill in that example to appear nowhere on the report, so that the exclusion is checkable.
56. As an operator, I want two Bills for the same Product at the same rate to stay two Bill blocks and one products row, so that the papers stay separate while the product list adds them.
57. As an operator, I want the glossary to name Client report as one Client's wholesale Orders and Bills in one collection, with Bill money before tax, so that the page has a canonical meaning.
58. As an operator, I want the glossary to tell a reader to avoid calling the Client report a retail Order list, a reprint of the Bill, or Wholesale Sales, so that those three stay different.
59. As an operator, I want no new decision record, so that the glossary is the place that holds this boundary.

## Implementation Decisions

- One assembly owns the report content. Its inputs are the wholesale Orders already loaded for this Client and the Bills for this Client. Its outputs are the products rows and the Bill blocks. The page draws those outputs. It does not decide the merge, the sort, the names, or whether the Bill table exists.
- Products rows are built from the wholesale Orders first, in the order the report already walks them. Each Order line still contributes quantity and price times quantity. Bill lines are folded in afterwards. A line matches a row when the product id is the same and the rate is the same number. The row keeps its place and its current name. The amount added from a Bill line is that line's stored before-tax price, not quantity times rate computed again, and not the line amount after tax. A Bill line with no matching row is appended, named with today's product name.
- Bill blocks are in ascending bill date, then series name, then bill year, then numeric serial. Lines inside a block stay in the Bill's line order. The block carries the Bill number once, the date once as day-month-year, the stored product name on each line, quantity, rate, and before-tax price, plus that Bill's quantity total and its total value. An empty Bill list produces no blocks.
- The drawing places the Bill number and the date only on the first product row of a block, leaves those cells blank on the rows under it, and gives the Bill number column enough width for the full number. The table title is BILL TABLE. The footers are the words Total Firki and Total Taxable Value. Amounts are printed the same plain way as Order amounts. When there are no blocks, the Bill table heading is not drawn. The order table heading is still drawn when there are no wholesale Orders.
- The existing client-report response gains the Bill list. The field must not be named `bills`, because the report already treats that name as another word for the wholesale Orders. Each Bill in the list carries its Bill number, bill date, and total value, and its lines in line order with the stored product name, product id, quantity, rate, before-tax price, and today's product name. Tax amounts, Total bill, the tax code, and the bank block are not on this payload. The mobile match is exact, and the collection is the open collection, the same pair the wholesale Orders already use.
- No schema change. The Order table, the client heading, the tax invoice PDF, Export, and Wholesale Sales stay as they are. Total bill remains the amount after tax and remains what Wholesale Sales adds.
- The glossary gains Client report, with the meaning in the user stories. No ADR.

## Testing Decisions

- A good test asserts the products rows and the Bill blocks an operator would read off the report: which rows exist, their names, quantities, rates, and before-tax amounts, the order of the Bills, and that tax and Total bill are absent.
- There is one seam: the client-report assembly. Tests call it with stand-in wholesale Orders and stand-in Bills. They do not boot HTTP, open a database, render the PDF, or read Wholesale Sales.
- Prior art is the analytics totals calculation, which takes stand-in sums and returns the amounts the page shows, and the Bill domain tests, which call a function with stand-in data and assert the outcome.
- The suite covers: a wholesale Order left unchanged when there are no Bills; no Bill blocks in that case; a Bill line folded into a matching product and rate; 100 and 100.00 as one rate; a second rate left as its own row; a Bill-only product appended at the bottom under today's name; the stored Bill-line name kept on the Bill block after a rename; the checkable example of 10 at 100 plus a Bill line of 4 at 100 with price 400, products quantity 14 and amount 1400, Bill quantity 4 and total value 400, with 72 and 472 absent; two Bills at the same rate remaining two blocks and one products row; oldest date first; the same date ordered so serial 9 precedes 10 and serial 99 precedes 100; a Bill in the input with a different rate not merged; paise on a before-tax price kept; an empty Order list with one Bill still producing products rows and one block.
- The query that selects this mobile and this collection, the PDF's column widths, and the decision to hide the heading when there are no blocks are outside this seam. The existing handler test is adjusted only so that it does not forbid the new list. It is not grown into a second suite.

## Out of Scope

- Retail Orders on the client report.
- Putting a Bill into the order table, or adding discount, advance, paid, or due to a Bill block.
- CGST, SGST, IGST, total tax, Total bill, the amount in words, the bank block, the terms, and the tax code on this report.
- A grand total of every Bill's total value.
- Changing Wholesale Sales, Total Profit, the products report, Export, or the tax invoice PDF.
- Relabeling G.Total or the order table.
- Reordering products to the product display order.
- Rewriting a saved Bill's copied name, address, or product name when the Client or the Product is edited later.
- Deduplicating a Product that was saved once as an Order and again as a Bill. Shop practice is one or the other. If both records exist, both appear, and the products table adds them.
- An ADR.

## Further Notes

- This PRD is published in the local issue tracker. `Status: ready-for-agent` is the triage label.
- Wholesale Order lines are before the Order's rupee discount. A Bill contributes its before-tax price and its total value. Wholesale Sales still adds Total bill, which is after tax. The Client report and the analytics card are supposed to differ.
- ADR-0026 records that a physical sale is an Order or a Bill, never both. The Client report does not enforce that. It shows the records that exist.
- ADR-0031 records that the client report shows N/A for GST not applicable and stays blank when GST is blank. This change does not alter that heading.
