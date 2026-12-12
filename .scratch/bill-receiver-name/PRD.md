Status: ready-for-agent

# Receiver name follows the client

## Problem Statement

A Bill keeps the receiver name from the moment the client was chosen. After that, renaming the client on the Clients screen, or typing a new name while saving an Order, leaves every existing Bill on the old name. The list, a Bill opened later, a reprint, and an Export all show that old name. Address, GST number, contact person, and contact number on the Bill are copies too, and those should stay as they were.

## Solution

When a client's name is saved and the saved name is different from the name already on that client, every Bill for that mobile takes the new receiver name. That includes every collection, not only the one that is open. Address, GST number, contact person, and contact number on each Bill stay as copied when that client was chosen. Each Order keeps the name already stored on that Order.

Bills that already disagree with the client's name are aligned once, when this ships, to the name on the client today. The same other fields stay as copied. A Bill whose mobile matches no client is left alone.

A Bill that has not been saved yet still shows the client as they are now. The copy is taken at save, as it is today. After that save, only the receiver name keeps following the client.

The name on the client and the receiver name on those Bills change together. If the save fails, both stay as they were.

## User Stories

1. As an operator, I want saving a new name on the Clients screen to set that name as the receiver name on every Bill for that mobile, so that a tax invoice shows the name I just saved.
2. As an operator, I want that rename to cover every collection, so that a Bill in an older collection is not left on the old name.
3. As an operator, I want a Bill for a different mobile to keep its receiver name, so that renaming one client does not rename another.
4. As an operator, I want several Bills for the same mobile, each with a different old name, to all show the one current name, so that I do not have to open them one by one.
5. As an operator, I want the address copied on each of those Bills to stay as it was, so that a rename does not rewrite the address on the tax invoice.
6. As an operator, I want the GST number copied on each Bill to stay as it was, so that a GSTIN, or the words N/A when the client was GST not applicable, is not replaced.
7. As an operator, I want the contact person copied on each Bill to stay as it was, so that a later contact edit on the client is not written onto old Bills.
8. As an operator, I want the contact number copied on each Bill to stay as it was, so that a later contact edit on the client is not written onto old Bills.
9. As an operator, I want two Bills for the same client to keep their own addresses, GST numbers, and contacts, so that only the name is shared.
10. As an operator, I want a different spelling, including different capital letters, to count as a new name, so that "Priya" and "PRIYA" are not treated as the same.
11. As an operator, I want a name that is only extra spaces around the current name to count as unchanged, so that trimming does not rewrite every Bill.
12. As an operator, I want saving the client with the same name to leave every Bill's receiver name as it is, so that an edit of address, GST, city, pincode, contact person, or contact number does not touch Bills.
13. As an operator, I want an Order save that types a different name for an existing client to set that name on every Bill for that mobile, so that the name written onto the client from an Order is the name on the Bills.
14. As an operator, I want an Order save that keeps the client's name, and only changes the address, to leave Bills alone, so that an address typed on an Order does not rewrite tax invoices.
15. As an operator, I want an Order save that omits the name to leave Bills alone, so that the name already on the client is not treated as a rename.
16. As an operator, I want adding a new client, from the Clients screen or from an Order for a new mobile, to leave Bills alone, so that a client with no Bills yet does not rename anyone else.
17. As an operator, I want each existing Order to keep the name stored on that Order, so that a client rename is not an Order rename.
18. As an operator, I want the Order I am saving to keep storing the name typed on that Order, as it does today, so that this rule is not a second writer of Order names.
19. As an operator, I want Bills that already show an older receiver name than the client to be aligned once when this ships, so that I do not have to rename the client again to fix them.
20. As an operator, I want that one-time alignment to set the receiver name from the client as the client stands today, so that the Bills match the client without another edit.
21. As an operator, I want that one-time alignment to leave address, GST number, contact person, and contact number as they were copied, so that only the name is brought up to date.
22. As an operator, I want a Bill that already shows the client's current name to be left as it is by that alignment, so that a matching Bill is not rewritten.
23. As an operator, I want a Bill whose mobile matches no client to keep its receiver name, so that an unmatched Bill is not cleared or renamed.
24. As an operator, I want a client who would no longer qualify as a Receiver, because their GST is blank, to still rename the Bills already raised to that mobile, so that the link is the mobile, not today's GST state.
25. As an operator, I want a new Bill I have not saved to keep showing the client's current name, address, GST number, and contacts, so that nothing is copied until I save.
26. As an operator, I want changing that client's name and address before I save the new Bill, once the client list reloads, to show both changes on that unsaved Bill, so that the unsaved Bill is the client as they are now.
27. As an operator, I want saving that new Bill to copy the name, address, GST number, contact person, and contact number as it does today, so that the first save still takes a full copy.
28. As an operator, I want a saved Bill I open after the rename to show the new receiver name, so that the form matches the client.
29. As an operator, I want that opened Bill to keep showing the copied address, GST number, contact person, and contact number, so that opening it does not refresh those fields.
30. As an operator, I want the receiver dropdown on that opened Bill to show the new name, so that the chosen client and the stored receiver name agree.
31. As an operator, I want the Bills list to show the new receiver name, so that I can find the Bill under the current name.
32. As an operator, I want list search to match the stored receiver name, so that the new name finds the Bill.
33. As an operator, I want a reprint of the Bill to show the new receiver name, so that the printed tax invoice matches the client.
34. As an operator, I want an Export of those Bills to show the new receiver name, so that a span of printed Bills uses the current name.
35. As an operator, I want a Bill I already have open to keep the name it loaded until I leave and open it again, so that the screen does not change under me.
36. As an operator, I want saving that already-open Bill, while keeping the same receiver, to keep the receiver name now stored on the Bill, so that the save does not put the old name back.
37. As an operator, I want that same save to keep the copied address, GST number, contact person, and contact number, so that saving a Bill does not refresh those fields from the client.
38. As an operator, I want choosing a different receiver on a Bill to copy that client's current name, address, GST number, and contacts, as it does today, so that picking someone else still takes a fresh copy.
39. As an operator, I want a failed save to leave both the client name and every Bill as they were, so that the client is not renamed while the Bills stay on the old name.
40. As an operator, I want the bill number, bill date, tax shape, Bill lines, totals, and the bill bank block to stay as they are, so that a rename does not touch the rest of the Bill.
41. As an operator, I want the client's mobile to stay the way Bills find that client, so that a rename does not depend on a separate id.
42. As an operator, I want no separate history of the old receiver name, so that the Bill shows the current name and not a list of previous ones.

## Implementation Decisions

- The client is matched by mobile. A Bill stores that mobile on the receiver. It does not store a separate client id. Mobile cannot be changed on edit, so the mobile is a stable link.
- The receiver name column already on a Bill is overwritten. No new column is added. Address, GST number, contact person, and contact number columns are not written by a rename.
- The name that is compared is the name client maintenance already stores: trimmed, required, and at most 100 characters. The saved name is different only when that stored value changes. A value that trims to the name already on the client is not a rename. Different capital letters are a rename.
- Both writers of the client name participate. Edit on the Clients screen does. An Order save that writes a new name onto an existing client does. An Order save that leaves the name as it is does not. Creating a client, from the Clients screen or from an Order for a new mobile, does not.
- The client write and the receiver-name write run in one transaction. If the Bill update fails, the client name is not saved either.
- The one-time alignment is a migration, not a button. It sets each Bill's receiver name from the client with the same mobile, and only where the name differs. Bills with no matching client are left alone. Other copied columns are not updated.
- A Bill that is not saved yet is unchanged: the form shows the live client, and save copies the current name, address, GST number, contact person, and contact number. After that, only the name keeps following.
- Saving a Bill that keeps the same receiver keeps the receiver fields now stored on the Bill, including the name a rename has already written. It does not read the address, GST number, or contacts from the client again. Choosing a different receiver still copies that client in full, as it does today.
- The Bills list, list search, the bill form on the next open, the Bill PDF, and Export already read the stored receiver name. They need no separate change. A form left open keeps what it loaded until it is opened again.
- Orders are not updated by this rule. The Order being saved still stores the name typed on it, as Order save already does.
- The glossary's Receiver stops calling the name a copy taken at save, and stops saying the Bill stores a client id. The name is the client's current name. Address, GST number, contact person, and contact number stay copies from when that client was chosen. The Bill is tied to the client by mobile.
- A short decision record states why the name follows the client while the other receiver fields stay copies. The earlier decision that a Bill copies the receiver still holds for those other fields, and for Bill lines. The rejected alternatives are a fully frozen name, and a live lookup of address, GST number, and contacts. The record also says an Order save that changes the client name renames every Bill, and that Orders themselves are not renamed.
- The existing Bill spec's story that a later rename must not change the list is replaced by this rule.

## Testing Decisions

- A good test asserts what an operator would notice. It does not assert SQL text, private helpers, HTTP status lines, or React state.
- There is one seam: client maintenance. Tests call the client update and the Order save that writes the client name, through the in-memory stand-in. That stand-in also holds Bills. Tests do not open a database, boot HTTP, or render a screen.
- A changed name on the Clients screen sets the receiver name on every matching Bill, in more than one collection, and leaves address, GST number, contact person, and contact number as they were. A Bill for another mobile is unchanged.
- An edit that keeps the name and changes the address, GST, or contacts does not change any Bill.
- An Order save that writes a different name onto an existing client sets the receiver name on every matching Bill. An Order save that keeps the name does not. The name stored on an Order is not changed by this rule.
- A name that trims to the current name does not update Bills. A name that differs only by capital letters does.
- Adding a client does not update Bills.
- The one-time alignment is that same rule run once. It is not a second seam and it is not run against a live database. The list, the bill form, list search, the PDF, and Export are not a second seam. They already show the stored receiver name.
- Prior art is the in-memory client-maintenance suite, and the bill spec's rule that a test asserts an outcome an operator would notice.

## Out of Scope

- Changing the name stored on an Order.
- Rewriting a Bill's address, GST number, contact person, or contact number when the client changes.
- A live push of the new name into a Bill form that is already open.
- Changing what an unsaved Bill shows. It still shows the live client, and the copy is still taken at save.
- Changing what is copied when the operator picks a different receiver, or picks the same receiver again after picking someone else.
- Bill lines, tax shape, the bill number, totals, stock, or the bill bank block.
- The client report. Its heading already uses the client, not the name copied onto a Bill.
- Analytics, WhatsApp, and a PDF file already saved on the computer.
- A history of previous receiver names, or a button that realigns Bills.
- A database suite, an HTTP suite, or a screen test.

## Further Notes

- This PRD is published in the local issue tracker. `Status: ready-for-agent` is the triage label.
- On a Bill the name is the receiver name. The client name is the source. Calling the Bill an invoice, or calling the receiver a customer, is outside the glossary.
- The earlier receiver-copy decision still holds for address, GST number, contact person, contact number, and Bill lines. This feature is the exception for the name only, including the one-time alignment of names that already differ.
