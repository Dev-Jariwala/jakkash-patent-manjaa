Status: ready-for-agent

## Parent

[Client report Bills PRD](../PRD.md)

## What to build

The Client report already shows one Bill. This slice makes several Bills readable as the collection from the start.

Every saved Bill for this Client's mobile in the open collection is on the report. There is still no date window and no status filter. The blocks run oldest bill date first. Bills on the same date run by series name, then bill year, then numeric serial, so serial 9 comes before 10 and serial 99 comes before 100. Each block keeps the single-Bill layout: Bill number and date on the first product row only, stored product names, line order, before-tax prices, Total Firki, and Total Taxable Value. Nothing on a block gains tax or Total bill.

Two Bills for the same Product at the same rate stay two blocks. Their quantities and before-tax prices add into the one products row that already matches that Product and rate. There is no extra line that adds every Bill's total value together. G.Total on the products table remains the only combined money figure.

A Client with several Bills and no wholesale Orders still sees those blocks, the products rows they produce, and an empty order table.

Tests call the same client-report assembly with stand-in Bills. They cover oldest date first, serial 9 before 10, serial 99 before 100, two Bills at the same rate remaining two blocks and one products row, and no combined Bill total. They do not boot HTTP, open a database, or render the PDF.

## Acceptance criteria

- [ ] Every saved Bill for this mobile in the open collection is listed, with no date window and no status filter
- [ ] Bills are oldest date first
- [ ] Bills on the same date are ordered by series name, then bill year, then numeric serial, so 9 precedes 10 and 99 precedes 100
- [ ] Each block still shows only that Bill's before-tax lines, Total Firki, and Total Taxable Value
- [ ] Two Bills for the same Product at the same rate stay two blocks and one products row
- [ ] No line adds every Bill's total value together
- [ ] Several Bills and no wholesale Orders still show the products table, an empty order table, and the Bill blocks
- [ ] Tests call the assembly with stand-in Bills and do not boot HTTP, open a database, or render the PDF

## Blocked by

- [01 — Show one Bill on the Client report](01-show-one-bill-on-the-client-report.md)
