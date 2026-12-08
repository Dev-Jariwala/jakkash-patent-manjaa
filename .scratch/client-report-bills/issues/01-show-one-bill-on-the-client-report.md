Status: ready-for-agent

## Parent

[Client report Bills PRD](../PRD.md)

## What to build

The eye on the clients list still opens the Client report for that Client's mobile in the open collection. The heading stays the Client as they are on the clients screen today, including N/A for GST not applicable and a blank GST when GST is blank. The copied name and address on a Bill are not the heading. Retail Orders stay off. The order table stays as it is, and a Bill is never a row in it.

When this Client has a Bill in the open collection, the report shows a BILL TABLE under the order table and folds that Bill's lines into the products table. Wholesale product rows stay in their current order. The same Product at the same rate, including 100 and 100.00, is one products row: quantities added, and the Bill's stored before-tax price added. A different rate is its own row. A Product that appears only on the Bill is a new row at the bottom, named with today's product name. The products row keeps today's name when the Bill line still has the older name. Total Firki and G.Total include the Bill quantities and the before-tax amounts. The words G.Total stay. Tax is not in G.Total, and that total is not Wholesale Sales.

The Bill block shows the Bill number once, in the first column of the first product row, and the date once in the next column of that same row, written day-month-year. Later product rows leave those two cells blank. The Bill number column fits the full number. Product rows follow the Bill's line order and use the product name stored on the Bill line. Each row shows quantity, rate, and the before-tax line price, printed as a plain number, with paise kept. The block ends with Total Firki and Total Taxable Value. It does not show the tax code, CGST, SGST, IGST, Total bill, the bank block, the amount in words, the terms, discount, advance, paid, or due.

A checkable Bill is a wholesale line of 10 at rate 100 plus a Bill line of 4 at rate 100 with a before-tax price of 400. The products row is quantity 14 and amount 1400. The Bill block is quantity 4 and Total Taxable Value 400. The 72 of tax and the 472 Total bill appear nowhere.

A Client with no Bill in the open collection sees today's report, with no Bill table. A Client with a Bill and no wholesale Orders still sees the products table, an empty order table, and the Bill table. The Bills loaded are an exact mobile match in the open collection, with no date window and no status filter. A Bill saved under an older mobile stays on that older mobile. An edited Bill shows its current lines, name, and total value. The response must not call this list `bills`, because the report already uses that word for the wholesale Orders. The list carries the Bill number, the bill date, the total value, and the lines in line order with the stored product name, the product id, quantity, rate, the before-tax price, and today's product name. Tax amounts, Total bill, the tax code, and the bank block are not on the payload.

The glossary names Client report: one Client's wholesale Orders and Bills in one collection, with Bill money before tax. It avoids a retail Order list, a reprint of the Bill, and Wholesale Sales. No decision record.

Tests call the client-report assembly with stand-in wholesale Orders and one stand-in Bill, or with no Bills. They cover the products merge, 100 and 100.00 as one rate, a second rate, a Bill-only product at the bottom, the stored name on the Bill block, the checkable 10-and-4 example with 72 and 472 absent, paise kept, and a Bill with no wholesale Orders. They do not boot HTTP, open a database, or render the PDF. The existing handler test is adjusted only so it does not forbid the new list.

Several Bills, their season order, and the rule that two Bills stay two blocks are the next slice.

## Acceptance criteria

- [ ] The eye still opens this Client's wholesale Orders in the open collection, and retail Orders stay off
- [ ] The heading stays the Client as they are today, including N/A and blank GST, and ignores the copy stored on a Bill
- [ ] The order table is unchanged, and a Bill is not a row in it
- [ ] One Bill in the open collection appears as a BILL TABLE under the order table
- [ ] That Bill's lines fold into the products table: same Product and same rate is one row, a different rate is a second row, and a Bill-only Product is appended under today's name
- [ ] 100 and 100.00 are the same rate, and the amount added is the stored before-tax price
- [ ] The Bill block uses the stored product name, the Bill's line order, the Bill number and the day-month-year date on the first product row only, and plain numbers with paise kept
- [ ] The block ends with Total Firki and Total Taxable Value, and does not show tax, Total bill, the tax code, the bank block, words, terms, or Order payment lines
- [ ] A wholesale line of 10 at 100 plus a Bill line of 4 at 100 with price 400 shows products quantity 14 and amount 1400, and a Bill block of quantity 4 and Total Taxable Value 400, with 72 and 472 absent
- [ ] No Bill leaves the report as it is today, with no Bill table
- [ ] A Bill and no wholesale Orders still shows the products table, an empty order table, and the Bill table
- [ ] The loaded Bills are an exact mobile match in the open collection, including an edited Bill's current contents, and the list is not named `bills`
- [ ] G.Total keeps its wording, includes the before-tax Bill amount, and is not Wholesale Sales
- [ ] The glossary names Client report and avoids a retail Order list, a reprint of the Bill, and Wholesale Sales
- [ ] Tests call the assembly with stand-in data and do not boot HTTP, open a database, or render the PDF

## Blocked by

None - can start immediately
