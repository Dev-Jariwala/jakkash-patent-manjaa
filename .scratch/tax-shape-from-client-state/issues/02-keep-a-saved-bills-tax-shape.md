Status: ready-for-agent

## Parent

[Tax shape from the client's State](../PRD.md)

## What to build

Opening a saved Bill keeps the Tax shape stored on it. The client's State as it is today is not read on open, even when that State has changed since the Bill was saved. A saved Within state stays Within state when the client is now outside Gujarat. A saved Interstate stays Interstate when the client is now in Gujarat. The switch moves only when the operator picks a different receiver, and then the same rule as a new Bill applies. A flip on that edit lasts until the next receiver change. Saving stores the shape the switch shows.

An older Bill with no Tax shape keeps today's locked or hidden switch. Changing its receiver does not give it a shape. A mixed older Bill stays without a switch.

On an unchanged saved receiver, the State box shows that client's State when the client is still on file. When that client is gone, the box is empty and the stored Tax shape stays as it was.

The decision from the first slice gains the saved-Bill cases: a saved Bill that already has a Tax shape, and an older Bill that has none. Opening a Bill does not ask the decision. The tests stay in that same suite.

## Acceptance criteria

- [x] Opening a saved Bill keeps the Tax shape stored on it
- [x] Opening does not read the client's State as it is today
- [x] A saved Within state stays Within state when that client is now outside Gujarat, until the receiver changes
- [x] A saved Interstate stays Interstate when that client is now in Gujarat, until the receiver changes
- [x] Changing the receiver on a Bill that already has a Tax shape sets the shape from the new client's State
- [x] A flip on that edit lasts until the next receiver change, and saving stores the shape the switch shows
- [x] An older Bill with no Tax shape keeps today's locked or hidden switch
- [x] Changing the receiver on that older Bill leaves it without a shape
- [x] A mixed older Bill stays without a switch
- [x] The State box on an unchanged saved receiver shows the client's State when that client is still on file
- [x] The State box is empty when that client is gone, and the stored Tax shape stays as it was
- [x] The decision tests cover a saved Bill that already has a Tax shape, and an older Bill that has none

## Blocked by

- [01 — Set Tax shape from the client's State](01-set-tax-shape-from-the-clients-state.md)