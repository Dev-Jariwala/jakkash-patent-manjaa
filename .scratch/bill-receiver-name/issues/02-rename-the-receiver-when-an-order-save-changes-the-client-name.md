Status: ready-for-agent

## Parent

[Receiver name follows the client](../PRD.md)

## What to build

An Order save that types a different name for an existing client sets that name as the receiver name on every Bill for that mobile, in every collection. It uses the same save as the client name: if the Bill update fails, the client name stays as it was. Address, GST number, contact person, and contact number on each Bill stay as copied.

An Order save that keeps the client's name leaves Bills alone, including a save that only changes the address and a save that omits the name. An Order for a new mobile does not rename any Bill.

The name stored on every Order stays whatever that Order already stored. The Order being saved still stores the name typed on it, as Order save already does. This slice does not write Order names.

Tests call the Order save that writes the client name, through the same in-memory stand-in that holds Bills. They cover a different name updating every matching Bill, a kept name leaving Bills alone, a new mobile leaving Bills alone, and Order names left as stored. They do not open a database, boot HTTP, or render a screen.

## Acceptance criteria

- [ ] An Order save that types a different name for an existing client sets that receiver name on every Bill for that mobile, in every collection
- [ ] Address, GST number, contact person, and contact number on those Bills stay as copied
- [ ] If the Bill update fails, the client name is not saved
- [ ] An Order save that keeps the name, including one that only changes the address or omits the name, leaves Bills alone
- [ ] An Order for a new mobile does not update Bills
- [ ] The name stored on every Order stays as it is, and the Order being saved still stores the name typed on it
- [ ] Tests call that Order save with stand-in Bills and do not open a database, boot HTTP, or render a screen

## Blocked by

- [01 — Rename the receiver when the client name is saved](01-rename-the-receiver-when-the-client-name-is-saved.md)
