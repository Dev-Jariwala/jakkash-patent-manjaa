Status: ready-for-agent

## Parent

[Show bill tax on the Client report, and trim the WhatsApp name](../PRD.md)

## What to build

The eye on the clients list still opens the Client report for that Client's mobile in the open collection. The heading, the order table, and the products table stay as they are. Retail Orders stay off. A Bill is never a row in the order table. G.Total keeps its words and the amount before tax, and is not Wholesale Sales.

A checkbox labeled Show bill tax sits above the PDF. It starts unticked every time the report is opened. It is not remembered, and it is not a shop setting. It stays on the page when this Client has no Bill. Ticking it then does not invent a Bill table.

While the checkbox is unticked, each Bill still ends with Total Firki and Total Taxable Value. Line prices stay the before-tax price. CGST, SGST, IGST, and Total bill are not on the page. Ticking the checkbox adds those rows on the report already open. Unticking removes them again. The report is not loaded a second time.

For a within-state Bill, the rows after Total Taxable Value are CGST, then SGST, then Total bill. IGST is not a row. CGST and SGST are printed even when the amount is 0. CGST is the sum of that Bill's stored line CGST amounts. SGST is the sum of the stored line SGST amounts. Total bill is the Total bill stored on the Bill, not Total Taxable Value plus tax added again. An edited Bill shows its current stored amounts. The words are CGST, SGST, and Total bill, not Final Amount. Amounts only, with no percent. Plain numbers, with paise kept, in the same footer place as Total Taxable Value.

A checkable case is a wholesale line of 10 at rate 100 plus a within-state Bill line of 4 at rate 100, before-tax price 400, CGST 36, SGST 36, Total bill 472. Products quantity is 14 and the amount is 1400. With Show bill tax on, the Bill block shows Total Taxable Value 400, CGST 36, SGST 36, and Total bill 472. The 72 of tax stays out of G.Total. The bank block, the amount in words, the terms, the tax code, discount, advance, paid, and due stay off. There is no line that adds every Bill's Total bill together.

The Bills loaded stay an exact mobile match in the open collection. The list must not be named `bills`. The response may carry the tax rows while the checkbox is off. The page hides them until the box is on.

The glossary calls the Client report one Client's wholesale Orders and Bills in one collection, with Bill line money and the products table before tax, and with Bill tax and Total bill on a Bill only for the viewing where the operator asks for them. It avoids a retail Order list, a reprint of the Bill, Wholesale Sales, and a shop setting. No decision record.

Interstate Bills, a Bill with no tax shape, a stray tax amount that the shape did not charge, and two Bills with different shapes are the next slice.

Tests call the client-report assembly with stand-in wholesale Orders and a stand-in within-state Bill. They cover the checkable 10-and-4 example, CGST and SGST of 0 still present, IGST absent, G.Total still 1400, and paise kept. They do not boot HTTP, open a database, render the PDF, or click the checkbox.

## Acceptance criteria

- [ ] The eye still opens this Client's wholesale Orders in the open collection, and retail Orders stay off
- [ ] The heading, the order table, and the products table stay as they are, and a Bill is not a row in the order table
- [ ] Show bill tax sits above the PDF, starts unticked on every open, is not remembered, and is not a shop setting
- [ ] With no Bill, the checkbox stays and ticking it does not add a Bill table
- [ ] Unticked, a within-state Bill still ends at Total Firki and Total Taxable Value, with CGST, SGST, IGST, and Total bill off the page
- [ ] Ticking shows CGST, SGST, and Total bill after Total Taxable Value on the report already open, and unticking removes them, without a second load
- [ ] CGST and SGST are the sums of the stored line amounts, including when an amount is 0, and IGST is not a row
- [ ] Total bill is the stored Total bill, not Total Taxable Value plus tax added again
- [ ] The words are CGST, SGST, and Total bill, amounts only, plain numbers, paise kept, placed like Total Taxable Value
- [ ] A wholesale line of 10 at 100 plus a within-state Bill line of 4 at 100 with price 400, CGST 36, SGST 36, and Total bill 472 shows products quantity 14 and amount 1400, and those Bill rows when the checkbox is on, with the 72 out of G.Total
- [ ] The bank block, words, terms, tax code, and Order payment lines stay off, and no line adds every Bill's Total bill
- [ ] The loaded Bills stay an exact mobile match in the open collection, an edited Bill shows its current stored amounts, and the list is not named `bills`
- [ ] The glossary names the Client report with Bill tax and Total bill only for the viewing where the operator asks, and avoids a retail Order list, a reprint of the Bill, Wholesale Sales, and a shop setting
- [ ] Tests call the assembly with stand-in data and do not boot HTTP, open a database, render the PDF, or click the checkbox

## Blocked by

None - can start immediately
