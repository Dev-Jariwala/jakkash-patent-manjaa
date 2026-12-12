Status: ready-for-agent

## Parent

[Receiver name follows the client](../PRD.md)

## What to build

Saving a different name on the Clients screen sets that name as the receiver name on every Bill for that mobile, in every collection. The client write and the Bill write are one save: if the Bill update fails, the client name stays as it was.

Address, GST number, contact person, and contact number on each Bill stay as copied when that client was chosen. Two Bills for the same mobile keep their own copies of those fields. A Bill for a different mobile is unchanged. A client whose GST is now blank still renames Bills already raised to that mobile. The link is the mobile.

A save that does not change the name leaves every Bill alone. That includes an edit of address, GST, city, pincode, contact person, or contact number. A name that trims to the name already on the client is not a change. Different capital letters are a change. Adding a new client from the Clients screen does not rename any Bill.

When this ships, Bills that already show an older receiver name than the client are aligned once to the client's name today. That alignment leaves address, GST number, contact person, and contact number as copied. A Bill that already matches is left as it is. A Bill whose mobile matches no client keeps its receiver name.

The Bills list, list search, a Bill opened after the rename, a reprint, and an Export show the new receiver name because they already read the name stored on the Bill. A Bill form already open keeps the name it loaded until it is opened again. Saving that open Bill while keeping the same receiver keeps the receiver name now stored on the Bill, and keeps the copied address, GST number, and contacts. Choosing a different receiver still copies that client in full. An unsaved Bill still shows the live client, and the copy is still taken at save.

The bill number, bill date, tax shape, Bill lines, totals, and the bill bank block stay as they are. There is no history of the old receiver name.

The glossary's Receiver says the name is the client's current name, the Bill is tied to the client by mobile, and address, GST number, contact person, and contact number stay copies from when that client was chosen. The decision record says why the name follows the client while those other fields stay copies, including that an Order save which changes the client name will rename every Bill and that Orders themselves are not renamed. The existing Bill spec's story that a later rename must not change the list is replaced by this rule.

Tests call the client update through the in-memory stand-in, which also holds Bills. They cover a changed name across more than one collection, a Bill for another mobile left alone, an edit that keeps the name, a trim that is not a change, a capital-letter change, and adding a client. They do not open a database, boot HTTP, or render a screen. The one-time alignment is that same rule run once, not a second test. The list, form, search, PDF, and Export are not a second test.

## Acceptance criteria

- [ ] Saving a different name on the Clients screen sets that receiver name on every Bill for that mobile, in every collection
- [ ] A Bill for a different mobile keeps its receiver name
- [ ] Address, GST number, contact person, and contact number on each Bill stay as copied, including when two Bills for the same mobile had different copies
- [ ] A client whose GST is blank still renames Bills already raised to that mobile
- [ ] A save that does not change the name leaves every Bill alone
- [ ] A name that trims to the current name does not update Bills, and a name that differs only by capital letters does
- [ ] Adding a client from the Clients screen does not update Bills
- [ ] If the Bill update fails, the client name is not saved
- [ ] When this ships, Bills whose receiver name differs from the client are aligned once, and Bills that already match or whose mobile matches no client are left alone
- [ ] That alignment does not change address, GST number, contact person, or contact number
- [ ] The list, list search, a Bill opened after the rename, a reprint, and an Export show the new receiver name
- [ ] A Bill form already open keeps the name it loaded until it is opened again
- [ ] Saving a Bill that keeps the same receiver keeps the receiver name now stored on the Bill and the copied address, GST number, and contacts
- [ ] Choosing a different receiver still copies that client in full
- [ ] An unsaved Bill still shows the live client, and the copy is still taken at save
- [ ] The bill number, bill date, tax shape, Bill lines, totals, and the bill bank block are unchanged
- [ ] The glossary and the decision record state that the receiver name is the client's current name and that the other receiver fields stay copies
- [ ] The existing Bill spec no longer says a later rename must leave the list unchanged
- [ ] Tests call the client update with stand-in Bills and do not open a database, boot HTTP, or render a screen

## Blocked by

None - can start immediately
