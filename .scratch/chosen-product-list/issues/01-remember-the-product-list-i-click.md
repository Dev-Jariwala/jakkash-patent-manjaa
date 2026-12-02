Status: ready-for-agent

## Parent

[Chosen product list PRD](../PRD.md)

## What to build

The order form remembers the chosen product list in this browser and opens the next Order on it. Until the operator has chosen, and when the stored value is not one of the two lists, a new Order and an existing Order open on On this order. Retail and wholesale share that one choice, and switching the active collection does not change it. The choice is not stored on the Order.

Clicking On this order or All products shows that list immediately and makes it the chosen product list. The All products words in the empty On this order message do the same as the All products tab. Clicking back to On this order makes the next Order open on On this order. A choice made while editing an Order is the choice the next new Order opens on. Refreshing, and opening an Order later in the same browser, keeps the list. Another browser, or this browser after the stored choice is gone, opens on On this order.

On this order still shows the lines with a quantity on this Order, and a line whose quantity is being typed. All products still shows every Product the form offers. An empty On this order still tells the operator to scan a sticker or open All products. Typing a quantity does not choose a list.

The glossary adds On this order, All products, and Chosen product list. On this order avoids All products. All products avoids On this order and the products screen. Chosen product list is the product list an Order form opens on: the list the operator last chose, shared by a new Order and an existing Order and by retail and wholesale, and not stored on the Order. It avoids a list that starts over on every Order, and a separate choice for retail and wholesale.

There is no automated test. Check this in the browser. A matching scan is the next slice and is not part of this one.

## Acceptance criteria

- [ ] A new Order and an existing Order open on On this order when no choice has been made
- [ ] Retail and wholesale share that first open, and they share a later choice
- [ ] Clicking All products shows every Product the form offers, and the next new Order and the next existing Order open on All products
- [ ] The All products words in the empty On this order message choose All products
- [ ] Clicking On this order shows this Order's lines, and the next Order opens on On this order
- [ ] A choice made while editing is the choice a later new Order opens on
- [ ] Refreshing, and reopening an Order in the same browser, keeps the chosen list
- [ ] Another browser, a cleared stored choice, a stored value that is not one of the two lists, and a switch of active collection open on the right list: On this order when nothing valid is stored, and the existing choice when the collection changes
- [ ] The choice is not stored on the Order
- [ ] Typing a quantity leaves the current list in place
- [ ] On this order, All products, and the empty On this order message still mean what they mean today
- [ ] The glossary records On this order, All products, and Chosen product list

## Blocked by

None - can start immediately
