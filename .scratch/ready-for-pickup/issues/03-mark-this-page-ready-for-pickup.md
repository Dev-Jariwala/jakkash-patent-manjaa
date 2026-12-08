Status: ready-for-agent

## Parent

[Ready for pickup PRD](../PRD.md)

## What to build

The orders list can mark every available Order on the current page Ready for pickup. Multi-select adds a checkbox column only while it is on. A checkbox appears only on an Order that is not Delivered and not already ready. The bar shows how many of the available Orders on this page are selected, the line “Only orders that are not delivered and not already ready can be marked.”, Select all available, Mark ready for pickup, and Exit. There is no other action on the bar.

Select all available selects only this page. Page size stays 5, 10, 20, or 50. Mark ready for pickup confirms the count and says that each Client is sent the Pickup message and the order PDF when WhatsApp is on. An empty selection does nothing. Exit leaves Multi-select and drops the selection. Changing page, page size, search, or retail versus wholesale drops the selection too. The Ready for pickup cell still marks one Order while Multi-select is on.

The same mark used for one Order takes the ids on the page. An Order that is Delivered, already ready, or outside the open collection when the request lands is skipped. Every Order that is still eligible is marked. One failed Pickup message does not stop the others. With the WhatsApp Service Toggle off, the eligible Orders are marked and nothing is sent.

The mark-ready decision tests a page in one request: ineligible Orders are skipped, eligible ones are marked, and one failed queue does not drop the rest. No database, no HTTP, and no rendered screen.

## Acceptance criteria

- [ ] Multi-select shows the checkbox column only while it is on, and only on Orders that are not Delivered and not already ready
- [ ] The bar shows “N of M available on this page”, the limit line, Select all available, Mark ready for pickup, and Exit
- [ ] Select all available stays on this page. Page size stays 5, 10, 20, or 50
- [ ] Mark ready for pickup confirms the count and describes the Pickup message. An empty selection does nothing
- [ ] Exit, and changing page, page size, search, or retail versus wholesale, drops the selection
- [ ] The Ready for pickup cell still marks one Order while Multi-select is on
- [ ] An Order that is Delivered, already ready, or in another collection is skipped, and the eligible Orders in the same request are marked
- [ ] One failed Pickup message leaves the other Orders to succeed or fail on their own
- [ ] With the WhatsApp Service Toggle off, the eligible Orders are marked and nothing is sent
- [ ] The mark-ready decision covers that page in one request, without a database, HTTP, or a rendered screen

## Blocked by

- [01 — Mark one order Ready for pickup](01-mark-one-order-ready-for-pickup.md)
