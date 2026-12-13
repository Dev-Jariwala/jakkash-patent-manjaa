Status: ready-for-agent

## Parent

[Show bill tax on the Client report, and trim the WhatsApp name](../PRD.md)

## What to build

The name placed in a WhatsApp template is the name stored on that Order. Spaces, tabs, and line breaks at the start and end are removed at the moment the name goes into the template. Characters in the middle stay, including a repeated space. "  Ramesh  " is sent as Ramesh. "  Ramesh  Kumar  " is sent as "Ramesh  Kumar".

A name that is missing, or blank after the trim, is sent as Customer. The name sent is not the Client's current name and not a Bill's receiver name. The client record, the name stored on the Order, and the receiver name are not rewritten. The order number in the template and the attached order PDF stay as they are.

The Order Delivery Template and the Pickup message both do this, because they share one template body.

Tests call the template send with a stand-in Order and read the name in the template body. They cover spaces at both ends, a repeated space in the middle, a name that is only spaces, and a missing name. They do not enqueue a job, open a database, or rewrite a client, an Order, or a receiver name. The Pickup message is not a second suite.

## Acceptance criteria

- [ ] The Order Delivery Template sends the name stored on the Order with blank characters removed only at the start and end
- [ ] "  Ramesh  " is sent as Ramesh, and "  Ramesh  Kumar  " is sent as "Ramesh  Kumar"
- [ ] A tab or a line break at the end is trimmed with the spaces
- [ ] A name that is only spaces, or blank after the trim, is sent as Customer
- [ ] A missing name is still sent as Customer
- [ ] The name sent is the one stored on the Order, not the Client's current name and not a Bill's receiver name
- [ ] The client record, the Order, and the receiver name are not rewritten
- [ ] The order number and the attached PDF are unchanged
- [ ] The Pickup message uses that same trimmed name, and tests cover it through the shared template body without a second suite

## Blocked by

None - can start immediately
