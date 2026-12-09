Status: ready-for-agent

## Parent

[Order report pickup PRD](../PRD.md)

## What to build

The Order report for retail and for wholesale keeps From, To, and Generate Report. Generate Report fetches that order-number span once for the open collection. The fetch carries what the filter needs: the order id, the order number, the name, total firki, Ready for pickup, Delivered, and the pickup status. The PDF still prints only order number, name, and total firki, and it keeps the retail or wholesale title.

Two checkboxes start unchecked and are not remembered. They filter the fetched rows locally and do not fetch again. An Order that is not Ready for pickup and not Delivered is always on the PDF. Show ready for pickup also includes an Order that is Ready and not Delivered, and leaves Delivered Orders hidden. Show Delivered also includes every Delivered Order, including one that is still not Ready, and leaves out an Order that is Ready and not Delivered when Show ready for pickup is unchecked. Both checked shows the whole span.

Changing a checkbox leaves the PDF area up and only changes the rows. A span that has Orders, but a filter that matches none, keeps the report area and shows no rows. A span with no Orders stays as it is today. Order numbers that are not whole numbers are still refused. From after To still shows no Orders.

The glossary names Order number and Order report. Order number is the Order's number, shown as Order No, not a Bill number. Order report is this PDF list, not Export.

The pure Order report decision reports which Orders are on the PDF for those checkbox combinations. No database, no HTTP, and no rendered screen.

## Acceptance criteria

- [ ] Retail and wholesale each fetch one order-number span in the open collection, and the PDF still prints only order number, name, and total firki
- [ ] Both checkboxes start unchecked, so the first PDF is only Orders that are not Ready for pickup and not Delivered
- [ ] Show ready for pickup adds Ready Orders that are not Delivered and does not add Delivered Orders
- [ ] Show Delivered adds every Delivered Order and, while Show ready for pickup is unchecked, does not add Orders that are Ready and not Delivered
- [ ] Both checked shows the whole span
- [ ] Changing a checkbox does not fetch again, and a filter that matches nothing keeps the report area up with no rows
- [ ] A span with no Orders, a non-whole order number, and From after To stay as they are today
- [ ] The glossary names Order number and Order report, distinct from Bill number and Export
- [ ] The pure decision covers that filter without a database, HTTP, or a rendered screen

## Blocked by

None - can start immediately
