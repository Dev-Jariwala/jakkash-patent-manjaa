Status: ready-for-agent

# Show bill tax on the Client report, and trim the WhatsApp name

## Problem Statement

The Client report lists each Bill with its line prices and Total Taxable Value. CGST, SGST, IGST, and Total bill are not on that page. An operator who wants the tax that Bill charged, and the amount after tax, has to open the tax invoice. The products table and the wholesale Orders are not the gap. Wholesale Sales is not the gap.

Separately, the name placed in a WhatsApp template is the name stored on the Order, including any spaces at the start or end. Those spaces go out in the message. The client record, the Order, and a Bill's receiver name are not the gap.

## Solution

The Client report stays as it is until the operator asks. A checkbox labeled Show bill tax sits above the PDF. It starts unticked, applies only to this viewing, and is not remembered. Unticked, line prices, Total Taxable Value, and the products table stay before tax, and CGST, SGST, IGST, and Total bill stay off.

Ticked, each Bill keeps Total Taxable Value, then shows the tax that Bill's tax shape charges, then Total bill. Within state shows CGST and SGST, including when an amount is 0, and does not show IGST. Interstate shows IGST, including when that amount is 0, and does not show CGST or SGST. A Bill with no tax shape shows each of CGST, SGST, and IGST whose stored amount is not zero, then Total bill. If all three are zero, it shows Total bill only. The amounts are the ones already stored on the Bill. The products table does not take the tax.

The name sent in a WhatsApp template loses spaces only at the start and end, at the moment it is placed in the template. A name that is blank after that trim is sent as Customer. Spaces in the middle stay. The client record, the Order, and the receiver name are not rewritten. Order delivery and the Pickup message both do this, because they share one template body.

## User Stories

1. As an operator, I want the eye on the clients list to keep opening the Client report for that Client's mobile in the open collection, so that I am still looking at one Client in one collection.
2. As an operator, I want a checkbox labeled Show bill tax above the PDF, so that I can ask for tax on the report I already have open.
3. As an operator, I want Show bill tax to start unticked every time I open the report, so that the page I know is what I see first.
4. As an operator, I want that choice forgotten when I leave, so that the next open starts unticked again.
5. As an operator, I want Show bill tax not to be a shop setting, so that one viewing does not change the report for the shop.
6. As an operator, I want the report, while Show bill tax is unticked, to keep line prices and Total Taxable Value and to leave CGST, SGST, IGST, and Total bill off, so that today's report is unchanged.
7. As an operator, I want ticking Show bill tax to add the tax rows on the report already open, so that I do not leave the page to see them.
8. As an operator, I want unticking Show bill tax to remove those rows again, so that I can return to the report without tax.
9. As an operator, I want the checkbox to stay on the page when this Client has no Bill in the open collection, so that the control is always in the same place.
10. As an operator, I want ticking Show bill tax, when this Client has no Bill, to leave the Bill table off, so that a wholesale-only Client does not gain an empty tax section.
11. As an operator, I want the client heading left as it is, so that a later edit of the Client is still what I see at the top.
12. As an operator, I want the order table's columns and footers left as they are, so that a wholesale Order reads the same way it does today.
13. As an operator, I want retail Orders left off the report, so that the eye still means wholesale.
14. As an operator, I want a Bill never to appear as a row in the order table, so that a tax invoice is not mistaken for a wholesale Order.
15. As an operator, I want the products table to keep today's names, quantities, and before-tax amounts, so that asking for tax does not change the product list.
16. As an operator, I want G.Total to keep the words G.Total and the amount before tax, so that the products total is not the amount after GST.
17. As an operator, I want G.Total not to be read as Wholesale Sales, so that this report and the analytics card are not expected to match.
18. As an operator, I want each Bill block to keep Total Firki and Total Taxable Value, so that the quantity and the amount before tax stay where they are.
19. As an operator, I want each Bill row's price to stay the before-tax line price, so that the row still matches the Total column of the tax invoice.
20. As an operator, I want the tax rows and Total bill to come after Total Taxable Value, once per Bill, so that I read taxable value, then tax, then the amount after tax.
21. As an operator, I want a within-state Bill to show CGST and SGST and not IGST, so that I see the tax that Bill charged.
22. As an operator, I want CGST and SGST printed even when the amount is 0, so that a within-state Bill with no tax still shows that the option is on.
23. As an operator, I want an interstate Bill to show IGST and not CGST or SGST, so that I see the tax that Bill charged.
24. As an operator, I want IGST printed even when the amount is 0, so that an interstate Bill with no tax still shows that the option is on.
25. As an operator, I want a within-state Bill to hide IGST even when a stored IGST amount is not zero, so that the tax shape decides, not a stray amount.
26. As an operator, I want an interstate Bill to hide CGST and SGST even when those stored amounts are not zero, so that the tax shape decides, not a stray amount.
27. As an operator, I want a Bill with no tax shape to show each of CGST, SGST, and IGST whose stored amount is not zero, then Total bill, so that an older Bill shows the tax it actually holds.
28. As an operator, I want a Bill with no tax shape and all three tax amounts at zero to show Total bill only, so that zero rows are not invented for a Bill that has no shape.
29. As an operator, I want two Bills on the same report to each follow their own tax shape, so that a within-state Bill and an interstate Bill do not share one set of rows.
30. As an operator, I want CGST on a Bill to be the sum of that Bill's stored line CGST amounts, so that paise already on the Bill are not calculated again.
31. As an operator, I want SGST and IGST to be the sums of the stored line amounts in the same way, so that each tax row is that Bill's stored tax.
32. As an operator, I want Total bill to be the Total bill stored on the Bill, so that the footer is not taxable value plus tax added a second time.
33. As an operator, I want an edited Bill to show its current stored tax and Total bill, so that a correction replaces what the report used to show.
34. As an operator, I want the words CGST, SGST, IGST, and Total bill, so that the rows use the same names as the rest of the shop.
35. As an operator, I want the after-tax row to say Total bill and not Final Amount, so that this page is not a second copy of the tax invoice.
36. As an operator, I want the tax rows to show amounts only, with no percent beside them, so that the footer stays a money line.
37. As an operator, I want those amounts printed as plain numbers, the way the order table prints them, so that the page uses one way of writing rupees.
38. As an operator, I want paise kept when the Bill has them, so that 36.50 is not shown as 36.
39. As an operator, I want the tax words placed like Total Taxable Value, with the amount in the total column, so that the new rows sit in the footer I already read.
40. As an operator, I want a wholesale line of 10 at rate 100 and a within-state Bill line of 4 at rate 100, with a before-tax price of 400, CGST 36, SGST 36, and Total bill 472, to show products quantity 14 and amount 1400, and, when Show bill tax is on, a Bill block of Total Taxable Value 400, CGST 36, SGST 36, and Total bill 472, with IGST absent, so that the example is checkable.
41. As an operator, I want the 72 of tax in that example to stay out of G.Total, so that the products total is still 1400.
42. As an operator, I want the bank block, the amount in words, the terms, and the tax code left off, so that the Bill table is not a reprint of the tax invoice.
43. As an operator, I want no discount, advance, paid, or due on a Bill block, so that Order payment lines are not invented for a Bill.
44. As an operator, I want no line that adds every Bill's Total bill together, so that the only combined money figure is still G.Total on the products table.
45. As an operator, I want only Bills whose receiver mobile is this Client's mobile, in the open collection, so that another Client's or another collection's tax stays off the page.
46. As an operator, I want the glossary to call the Client report one Client's wholesale Orders and Bills in one collection, with Bill line money and the products table before tax, and with Bill tax and Total bill on a Bill only for the viewing where the operator asks for them, so that the page has a canonical meaning.
47. As an operator, I want the glossary to tell a reader to avoid calling the Client report a retail Order list, a reprint of the Bill, Wholesale Sales, or a shop setting, so that those stay different.
48. As an operator, I want no new decision record, so that the glossary is the place that holds this boundary.
49. As an operator, I want the name stored on the Order, with spaces removed only at the start and end, to be the name in the Order Delivery Template, so that the message does not begin or end with a space.
50. As an operator, I want the Pickup message to trim that same name the same way, so that both templates agree.
51. As an operator, I want a name like "  Ramesh  " to be sent as Ramesh, so that the spaces around it are gone.
52. As an operator, I want a name like "  Ramesh  Kumar  " to be sent as "Ramesh  Kumar", so that spaces in the middle of the name stay.
53. As an operator, I want a blank at the end that is a tab or a line break to be trimmed with the spaces, so that the message does not carry a blank character off the end of the name.
54. As an operator, I want a name that is only spaces, or blank after the trim, to be sent as Customer, so that the template is not given an empty name.
55. As an operator, I want a missing name to keep being sent as Customer, so that the fallback I already have still holds.
56. As an operator, I want the name sent to be the name stored on that Order, not the Client's current name and not a Bill's receiver name, so that a later rename is not what this message uses.
57. As an operator, I want the client record left as stored, so that sending a message does not rename the Client.
58. As an operator, I want the name stored on the Order left as stored, so that sending a message does not rewrite the Order.
59. As an operator, I want a Bill's receiver name left as it is, so that this trim does not rename a tax invoice.
60. As an operator, I want the order number in the template left as it is, so that only the name is trimmed.
61. As an operator, I want the order PDF attached to the message left as it is, so that the paper is not rewritten to remove spaces.

## Implementation Decisions

- One assembly owns which tax rows a Bill has. Its inputs gain that Bill's tax shape, each line's stored CGST, SGST, and IGST amounts, and the stored Total bill. Its output adds an ordered list of tax rows on each Bill. Each row has the words to print and the amount. The page draws that list only while Show bill tax is on. The page does not decide which taxes a shape charges, and it does not add the amounts.
- Within state is the existing within-state value. It produces CGST, then SGST, then Total bill, including when CGST or SGST is 0. IGST is not a row. Interstate is the existing interstate value. It produces IGST, then Total bill, including when IGST is 0. CGST and SGST are not rows. A Bill with no tax shape produces a row for each of CGST, SGST, and IGST whose summed amount is not zero, in that order, then Total bill. If all three sums are zero, the list is Total bill only.
- CGST, SGST, and IGST on a row are the sums of the stored line amounts for that Bill. Total bill is the stored Total bill, not Total Taxable Value plus those sums computed again. A missing amount counts as zero so the row rules still apply. Paise already stored are kept. The products merge still adds the before-tax line price only.
- The load that already selects this Client's Bills for this mobile and the open collection also carries tax shape, Total bill, and each line's CGST, SGST, and IGST amounts. The response may include the tax rows even while Show bill tax is off. The page hides them until the box is on, so ticking does not ask for the report again. The list must still not be named `bills`. No schema change.
- Show bill tax is local to this viewing of the Client report. The label is Show bill tax. It starts off. It is not written to a shop setting and not restored on the next open. The drawing uses the same footer placement as Total Taxable Value: the words to the right of the product column, the amount in the total column, as plain numbers. The order table, the products table, the client heading, and the Bill table's existing columns stay as they are. When there are no Bill blocks, the Bill table heading is still not drawn.
- The WhatsApp template body is the single place the name is trimmed, for both the Order Delivery Template and the Pickup message. The name is the one stored on the Order. Trim removes blank characters only at the start and end, including spaces, tabs, and line breaks. Characters in the middle, including a repeated space, stay. A name that is missing, or blank after the trim, is Customer. The client record, the Order, and the receiver name are not written. The order number and the attached PDF are not part of the trim.
- The glossary's Client report entry is the meaning in the user stories. No ADR. This does not change the decision that a receiver name follows the client, or that an Order keeps the name stored on that Order.

## Testing Decisions

- A good test asserts what an operator would read. For the Client report, that is which tax rows exist, their words, their amounts, their order, and that the products total stays the before-tax amount. For WhatsApp, that is the name text in the template body.
- There are two existing seams, one for each feature. No new seam is added.
- The client-report assembly is called with stand-in wholesale Orders and stand-in Bills. The suite does not boot HTTP, open a database, render the PDF, click Show bill tax, or read Wholesale Sales. Prior art is the client-report assembly tests, which already assert the products rows and the Bill blocks an operator would read, including the checkable before-tax example.
- That suite covers: a within-state Bill of Total Taxable Value 400, CGST 36, SGST 36, and Total bill 472, with IGST absent, and the products amount still 1400 with the 72 excluded; an interstate Bill that shows IGST and Total bill and omits CGST and SGST; a within-state Bill whose charged tax is 0 and still shows CGST 0, SGST 0, and Total bill; a within-state Bill that hides a non-zero stored IGST amount; a Bill with no tax shape and one non-zero tax, showing that tax and Total bill; a Bill with no tax shape and all three amounts at zero, showing Total bill only; paise kept on a stored tax amount; two Bills on one report keeping their own rows. The products merge and the Bill order from the existing suite stay as they are.
- The query that loads tax shape, the line tax amounts, and Total bill, the checkbox, and the PDF's column placement are outside the assembly seam. They are not a second suite.
- The WhatsApp template send is called with a stand-in Order, and the test reads the name in the template body. It does not enqueue a job, open a database, or rewrite a client, an Order, or a receiver name. Prior art is the provider test that already asserts the template body texts, the name and then the order number.
- That suite covers: a name with spaces at both ends sent without those spaces; a name with a repeated space in the middle sent with that space kept; a name that is only spaces sent as Customer; a missing name still sent as Customer. The Pickup message shares that body, so it is not a second suite.

## Out of Scope

- Saving the trimmed name onto the client, the Order, or a Bill's receiver name.
- Collapsing repeated spaces in the middle of a name, or changing any character that is not at the start or end.
- Sending the Client's current name, or a Bill's receiver name, in place of the name stored on the Order.
- Changing the order number, the attached PDF, or the template itself.
- Remembering Show bill tax, or making it a shop setting.
- Adding the tax into G.Total, or into a products row.
- Printing a percent beside CGST, SGST, or IGST.
- Using the words Final Amount.
- A grand total of every Bill's Total bill.
- Recalculating tax or Total bill from rates at report time.
- The bank block, the amount in words, the terms, the tax code, discount, advance, paid, or due on a Bill block.
- Retail Orders on the Client report.
- Changing Wholesale Sales, Total Profit, the products report, Export, or the tax invoice PDF.
- An ADR.

## Further Notes

- This PRD is published in the local issue tracker. `Status: ready-for-agent` is the triage label.
- The earlier Client report Bills work left CGST, SGST, IGST, and Total bill off the report on purpose. That remains what the operator sees while Show bill tax is unticked. This PRD adds those rows only for the viewing where the operator asks.
- Wholesale Sales still adds Total bill. The products table on the Client report still does not. The two figures are supposed to differ.
- The receiver name follows the client's current name when the client is renamed. An Order keeps the name already stored on that Order. Trimming at send time does not amend that. A name that differs only by spaces at the ends is still not a rename of the receiver.
- The glossary entry for Client report is updated to the meaning in the user stories.
