Status: ready-for-agent

# Chosen product list PRD

## Problem Statement

The order form has two product lists: **On this order** and **All products**. It always opens on On this order. An operator who switches to All products has to switch again on the next Order, including a new Order and an Order opened for editing, and including both retail and wholesale.

## Solution

The order form remembers the **chosen product list** in this browser and opens the next Order on it. Until the operator has chosen, the form still opens on On this order. Clicking either list chooses it. A scan that finds a Product chooses On this order, for the Order on screen and for the next Order. A scan that does not find a Product leaves the list where it is.

## User Stories

1. As an operator, I want a new Order to open on On this order when I have not chosen a product list yet, so that the form still starts where it starts today.
2. As an operator, I want an existing Order opened for editing to open on On this order when I have not chosen a product list yet, so that editing starts the same way.
3. As an operator, I want a retail Order and a wholesale Order to share that first open, so that I do not get a different starting list per sale type.
4. As an operator, I want On this order to show the lines with a quantity on this Order, and a line whose quantity I am typing, so that the list still means what it means today.
5. As an operator, I want All products to show every Product the form offers, so that I can type a quantity without scanning.
6. As an operator, I want an empty On this order to keep the message that tells me to scan a sticker or open All products, so that a new Order with no quantities still explains itself.
7. As an operator, I want clicking All products to show every Product on this Order immediately, so that the switch I just made is the list I am looking at.
8. As an operator, I want clicking On this order to show this Order's lines immediately, so that I can come back to the lines I have already counted.
9. As an operator, I want the All products words in the empty On this order message to show All products, so that the sentence and the tab do the same thing.
10. As an operator, I want the next new Order to open on All products after I chose All products, so that I do not have to switch again.
11. As an operator, I want the next existing Order to open on All products after I chose All products, so that editing uses the same choice as a new Order.
12. As an operator, I want that next Order to be retail or wholesale indifferently, so that a choice on a retail Order is the choice on the next wholesale Order, and the other way around.
13. As an operator, I want clicking back to On this order to make the next Order open on On this order, so that the last list I chose is the one that returns.
14. As an operator, I want a choice on the Order I am editing to be the choice the next new Order opens on, so that new and existing Orders stay one choice.
15. As an operator, I want refreshing the form to keep the list I chose, so that a reload does not send me back to On this order.
16. As an operator, I want closing the browser and opening an Order later, in the same browser, to keep that list, so that the choice survives until I choose the other list.
17. As an operator, I want a different browser, or this browser after its stored choice is gone, to open on On this order, so that a choice I have not made here is not invented.
18. As an operator, I want switching the active collection to keep the chosen product list, so that the choice follows how I enter Orders, not which collection is open.
19. As an operator, I want the choice kept off the Order, so that opening one Order does not change which list another Order was saved with.
20. As an operator, I want a stored choice the form does not understand to be ignored, so that the form opens on On this order instead of a blank list.
21. As an operator, I want typing a quantity while All products is open to leave me on All products, so that typing is not treated as choosing On this order.
22. As an operator, I want a scan that finds a Product to switch this Order to On this order, so that the line I just counted is on the list in front of me.
23. As an operator, I want that same scan to be the chosen product list, so that the next Order opens on On this order even when I had last clicked All products.
24. As an operator, I want that scan to add 1, update the line total, the sub total, and the total due, and highlight that Product, so that remembering the list does not change what a scan does.
25. As an operator, I want a second scan of that Product to add 1 again and leave me on On this order, so that counting pieces still chooses On this order.
26. As an operator, I want to click All products after that scan and have the next Order open on All products, so that the last choice wins.
27. As an operator, I want a scan of a code that is not a Product on this Order to show "That product is not on this order." and leave the list where it is, so that a miss does not choose On this order.
28. As an operator, I want that miss to leave the chosen product list unchanged, so that the next Order still opens on the list I last chose.
29. As an operator, I want an unknown code, a code from another collection, Labour, a Product with no price for this Order, and an inactive product that is not already on the Order to stay misses, so that those scans still do not choose a list.
30. As an operator, I want a scan while the add-stock dialog is open to do nothing to the list, so that a sticker behind that dialog does not choose On this order.
31. As an operator, I want a scan while the Order cannot be edited because WhatsApp order delivery is in progress to show the existing lock message and leave the list where it is, so that the lock is not also a choice of On this order.
32. As an operator, I want an Order QR scan to keep finding the Order and to leave the product list where it is, so that the gun's other job does not choose a product list.
33. As an operator, I want ordinary typing to stay ordinary typing, so that a burst that is not a Product barcode and not an Order QR code does not choose a list.
34. As an operator, I want a scan that takes quantity past stock in hand to still add 1 and still choose On this order, so that the scan and the save keep today's split.
35. As an operator, I want saving to still refuse a quantity above stock in hand, so that the chosen product list does not loosen the stock check.
36. As an operator, I want Total firki to stay as it is until I press Calculate, so that a scan that chooses On this order does not pretend I pressed that button.
37. As an operator, I want the glossary to name On this order, All products, and Chosen product list, so that the two lists and the one that comes back next time have one name each.

## Implementation Decisions

- On this order is the product list for the Order being entered that shows each line with a quantity on that Order, and a line whose quantity is being typed. All products is the product list that shows every Product the form offers. The chosen product list is the one an Order form opens on.
- The chosen product list is the list the operator last chose. Choosing it on a retail Order is the same choice as on a wholesale Order, for a new Order and for an Order being edited, and it does not change when the active collection changes. It is not stored on the Order. It is one value in this browser's local storage.
- Until a choice exists, and when the stored value is not one of the two lists, the form opens on On this order.
- Clicking either tab writes the chosen product list. The All products control in the empty On this order message writes All products. A scan that finds a Product and adds 1 writes On this order, because that scan already switches the form to On this order.
- A scan that does not add 1 does not write the chosen product list. That covers a miss ("That product is not on this order."), a scan while the add-stock dialog is open, a scan while WhatsApp order delivery locks editing, an Order QR scan, and a burst that is neither a Product barcode nor an Order QR code. The scan behavior itself is unchanged: quantity, totals, highlight, stock ceiling, Total firki, and the lock message stay as they are.
- Typing a quantity does not choose a list.
- The glossary gains the three terms. On this order avoids All products. All products avoids On this order and the products screen. Chosen product list avoids a list that starts over on every Order, and a separate choice for retail and wholesale. No decision record. The choice is easy to reverse.

## Testing Decisions

- A good test would assert what an operator sees: which product list is open, and which list the next Order opens on, after a click or a scan. It would not assert a storage key, a setter, or React state.
- There is no automated seam. The order form is not rendered by an existing test, and the scan this feature extends was left without a test seam. This feature follows that. No new frontend suite.
- The check is in the browser: a first open is On this order; choosing All products makes the next new Order and the next existing Order open on All products; a retail choice shows on a wholesale Order; refresh keeps it; a matching scan jumps to On this order and the following Order opens there; clicking All products after that scan restores All products for the next Order; a miss, a locked Order, and an open add-stock dialog do not change the list.
- Prior art is the product-barcode and product-display-order PRDs, which specify Order-form behavior and do not give it a test seam. The client tests that do exist render small status and dialog components, not the order form.

## Out of Scope

- Storing the chosen product list on the Order, on the operator's account, or on the server.
- A separate choice per collection, per retail and wholesale, or per Order.
- A control that clears the choice. Clearing the browser's stored data is enough to return to On this order.
- Changing which rows On this order or All products show.
- Changing what a scan adds, what a miss says, the edit lock, the add-stock dialog, Order QR scanning, the stock check on save, or Total firki.
- Treating typed quantity as a choice of product list.
- A product list on a Bill.
- A decision record.
- An automated test of the order form.

## Further Notes

- This PRD is published in the local issue tracker. `Status: ready-for-agent` is the triage label.
- The two lists already exist on the add and edit retail and wholesale Order form. This feature changes only which list is open when the form opens, and it remembers a switch the operator already makes.
- A scan chooses On this order only when it finds a Product and adds 1. The operator considered a scan that switched the current Order without changing the next Order, and rejected it. The last choice wins, and a matching scan is a choice.
- The glossary entries are part of this work, not a precondition already on disk.
