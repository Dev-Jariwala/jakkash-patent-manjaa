Status: ready-for-agent

## Parent

[Show bill tax on the Client report, and trim the WhatsApp name](../PRD.md)

## What to build

Show bill tax already prints the tax rows for a within-state Bill. This slice makes every Bill on the report follow its own tax shape.

While Show bill tax is on, an interstate Bill shows IGST, then Total bill, including when IGST is 0. CGST and SGST are not rows, even when those stored amounts are not zero. A within-state Bill still hides IGST even when a stored IGST amount is not zero. IGST is the sum of that Bill's stored line IGST amounts. Total bill stays the stored Total bill.

A Bill with no tax shape shows each of CGST, SGST, and IGST whose summed amount is not zero, in that order, then Total bill. If all three are zero, the only added row is Total bill. Two Bills on the same report each keep their own rows, so a within-state Bill and an interstate Bill do not share one set. Paise on a stored tax amount stay. There is still no line that adds every Bill's Total bill together. G.Total stays the amount before tax.

The checkbox, the footer placement, and the words CGST, SGST, IGST, and Total bill stay as the first slice left them. The page draws the rows the assembly returns. It does not decide which taxes a shape charges.

Tests call the same client-report assembly with stand-in Bills. They cover an interstate Bill, a within-state Bill that hides a non-zero IGST amount, a Bill with no tax shape and one non-zero tax, a Bill with no tax shape and all three amounts at zero, two Bills with different shapes, and paise kept. They do not boot HTTP, open a database, render the PDF, or click the checkbox.

## Acceptance criteria

- [ ] An interstate Bill shows IGST, then Total bill, including when IGST is 0, and does not show CGST or SGST
- [ ] A within-state Bill hides IGST even when a stored IGST amount is not zero
- [ ] IGST is the sum of the stored line IGST amounts, and Total bill is the stored Total bill
- [ ] A Bill with no tax shape shows each of CGST, SGST, and IGST that is not zero, in that order, then Total bill
- [ ] A Bill with no tax shape and all three amounts at zero shows Total bill only
- [ ] Two Bills on one report each follow their own shape
- [ ] Paise on a stored tax amount are kept, and G.Total stays the amount before tax
- [ ] No line adds every Bill's Total bill together
- [ ] Tests call the assembly with stand-in Bills and do not boot HTTP, open a database, render the PDF, or click the checkbox

## Blocked by

- [01 — Show bill tax for a within-state Bill](01-show-bill-tax-for-a-within-state-bill.md)
