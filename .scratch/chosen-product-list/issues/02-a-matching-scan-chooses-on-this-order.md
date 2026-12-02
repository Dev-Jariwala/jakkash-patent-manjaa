Status: ready-for-agent

## Parent

[Chosen product list PRD](../PRD.md)

## What to build

A scan that finds a Product on the Order switches this Order to On this order and makes On this order the chosen product list. The next Order, new or existing, retail or wholesale, opens on On this order even when All products was the previous choice. A second scan of that Product adds 1 again and leaves the chosen list on On this order.

The scan still adds 1, updates the line total, the sub total, and the total due, and highlights that Product. A scan past stock in hand still adds 1 and still chooses On this order. Saving still refuses a quantity above stock in hand. Total firki stays as it is until Calculate.

Clicking All products after that scan shows All products and makes it the chosen list, so the next Order opens on All products. The last choice wins.

A scan that does not add 1 does not change the list on screen and does not change the chosen product list. That covers a miss, which still says "That product is not on this order.", including an unknown code, a code from another collection, Labour, a Product with no price for this Order, and an inactive product that is not already on the Order. It also covers a scan while the add-stock dialog is open, a scan while WhatsApp order delivery locks editing (the existing lock message, and the list stays), an Order QR scan, and ordinary typing.

There is no automated test. Check this in the browser. No decision record.

## Acceptance criteria

- [ ] A scan that finds a Product switches this Order to On this order and the next Order opens on On this order
- [ ] That scan still adds 1, updates the line total, the sub total, and the total due, and highlights the Product
- [ ] A second scan adds 1 again and leaves the chosen list on On this order
- [ ] A scan past stock in hand still adds 1 and chooses On this order, and saving still refuses a quantity above stock in hand
- [ ] Total firki is unchanged until Calculate
- [ ] Clicking All products after the scan makes the next Order open on All products
- [ ] A miss shows "That product is not on this order." and leaves the current list and the chosen list unchanged
- [ ] An unknown code, a code from another collection, Labour, a Product with no price for this Order, and an inactive product that is not already on the Order stay misses
- [ ] A scan while the add-stock dialog is open does not change the list
- [ ] A scan while editing is locked shows the existing lock message and does not change the list
- [ ] An Order QR scan and ordinary typing do not choose a product list

## Blocked by

- [01 — Remember the product list I click](01-remember-the-product-list-i-click.md)
