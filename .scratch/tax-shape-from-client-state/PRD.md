Status: ready-for-agent

# Tax shape from the client's State

## Problem Statement

On a Bill, Tax shape is a switch the operator sets by hand. Within state charges the copied CGST and SGST. Interstate charges the copied IGST. A new Bill opens on Within state, and the client's State does not move the switch. The shop is in Gujarat. A Receiver in another State is easy to leave on Within state, and a Receiver in Gujarat is easy to leave on Interstate after the previous Bill.

## Solution

Choosing a Receiver sets Tax shape from that client's State. The shop state is Gujarat. Gujarat, or no State, sets Within state. Any other State sets Interstate. The switch stays on the Bill, and the operator can flip it after the choice. That flip lasts until the receiver changes. Choosing another receiver sets the shape again. Clearing the receiver returns to Within state. Choosing the same receiver again leaves the flip where it is.

A new Bill still opens on Within state, before any receiver is chosen. Opening a saved Bill keeps the Tax shape stored on it. The client's State is read only when the operator picks a different receiver. A Bill saved before Tax shape existed has no stored shape. Its switch stays locked or hidden, and changing its receiver does not give it a shape.

The client's State is shown beside the receiver, so the operator can see which State the switch used. The pincode and the GST number do not set the switch. The server stores the Tax shape the switch shows, including a flip. Orders are unchanged.

## User Stories

1. As an operator, I want a new Bill to open on Within state, so that the fallback is in place before I choose a receiver.
2. As an operator, I want choosing a receiver whose State is Gujarat to set Within state, so that a client in the shop state is charged CGST and SGST.
3. As an operator, I want choosing a receiver whose State is any other State to set Interstate, so that a client outside Gujarat is charged IGST.
4. As an operator, I want a union territory, and every State other than Gujarat, to count as Interstate, so that only Gujarat is Within state.
5. As an operator, I want choosing a receiver with no State to set Within state, so that a missing State uses the fallback.
6. As an operator, I want the client's State shown beside the receiver, so that I can see which State set the switch.
7. As an operator, I want that State box empty when the client has no State, so that a missing State looks empty.
8. As an operator, I want a Gujarat client with a pincode that looks like another State to stay Within state, so that the pincode does not override the State.
9. As an operator, I want a Gujarat client whose GST number starts with another state's code to stay Within state, so that the GST number does not override the State.
10. As an operator, I want a client with no State and a GST number for another state to stay Within state, so that a missing State still uses the fallback.
11. As an operator, I want to flip the switch after a receiver is chosen, so that I can override the State's suggestion.
12. As an operator, I want that flip to stay while I edit quantity, rate, and lines, so that ordinary edits do not put the suggestion back.
13. As an operator, I want a flip I made before choosing a receiver to be replaced when I choose one, so that the chosen client's State wins.
14. As an operator, I want choosing a different receiver to set the shape from that client's State, so that a flip does not stick to the next client.
15. As an operator, I want choosing the same receiver again to leave my flip in place, so that re-selecting the current client is not a new choice.
16. As an operator, I want clearing the receiver to return the switch to Within state, so that an empty receiver uses the fallback.
17. As an operator, I want clearing the receiver to clear the State box, so that no State is shown for an empty receiver.
18. As an operator, I want the next receiver after a clear to set the shape again, so that the rule starts over.
19. As an operator, I want the State box to keep showing the client's State after I flip the switch, so that the box is the client's State and not the side I charged.
20. As an operator, I want opening a saved Bill to keep the Tax shape stored on it, so that a finished choice is not recalculated.
21. As an operator, I want opening a saved Bill to ignore the client's State as it is today, so that a later edit of the client does not retax the Bill.
22. As an operator, I want a saved Within state Bill to stay Within state when that client's State is now outside Gujarat, until I pick a different receiver.
23. As an operator, I want a saved Interstate Bill to stay Interstate when that client's State is now Gujarat, until I pick a different receiver.
24. As an operator, I want changing the receiver on a Bill that already has a Tax shape to set the shape from the new client's State, so that a new choice follows the same rule as a new Bill.
25. As an operator, I want changing that receiver to a Gujarat client to set Within state.
26. As an operator, I want changing that receiver to a client in another State to set Interstate.
27. As an operator, I want changing that receiver to a client with no State to set Within state.
28. As an operator, I want a flip on that edit to last until I change the receiver again.
29. As an operator, I want saving the Bill to store the Tax shape the switch shows, including a flip that disagrees with the client's State.
30. As an operator, I want an older Bill with no Tax shape to keep today's locked or hidden switch, so that those Bills stay as they are.
31. As an operator, I want changing the receiver on an older Bill with no Tax shape to leave it without a shape, so that the choice is not invented.
32. As an operator, I want a mixed older Bill to stay without a switch, so that mixed charged percents are still not given one shape.
33. As an operator, I want the State box on an unchanged saved receiver to show that client's State when the client is still on file.
34. As an operator, I want the State box empty when that saved receiver's client is no longer on file, and the stored Tax shape to stay as it was.
35. As an operator, I want Within state to keep charging the copied CGST and SGST, so that this does not change what Within state means.
36. As an operator, I want Interstate to keep charging the copied IGST, so that this does not change what Interstate means.
37. As an operator, I want a flip to keep using the rates already copied on the lines, so that the switch does not read Masters again.
38. As an operator, I want the server to store the Tax shape I posted, so that a flip survives save.
39. As an operator, I want the server to leave a posted Tax shape alone when it disagrees with the client's State, so that the override is real.
40. As an operator, I want Orders left unchanged, so that this stays on Bills.
41. As an operator, I want no shop-state control, so that the shop stays Gujarat until a later change.
42. As an operator, I want the glossary to say that choosing a receiver sets Tax shape from the client's State against the shop state.
43. As an operator, I want the glossary to name Shop state, and for Shop state to be Gujarat.
44. As an operator, I want a decision record that the client's State wins over the pincode and the GST number, that a flip does not survive a receiver change, that opening a Bill does not recompute, and that an older Bill with no Tax shape is left alone.

## Implementation Decisions

- Shop state is the Gujarat state row already on file. Its state id is `dbb4c54e-900a-40f2-9ab2-99826727c316`. Comparison uses that id. The name Gujarat is what the operator sees.
- One decision is asked only when the receiver changes. It is not asked when a Bill is opened, when the client list refreshes, or when lines, quantity, or rate change. Its inputs are whether this Bill already has a Tax shape the switch can change, the receiver already chosen, the receiver just chosen, and that client's state id.
- A new Bill has a Tax shape from the start, Within state, so the switch can change. A saved Bill whose Tax shape was stored can change. An older Bill with no Tax shape cannot, and the decision leaves that missing shape missing.
- The same receiver again leaves the current Tax shape alone. Clearing the receiver, when the switch can change, returns Within state. A different receiver returns Within state when the state id is Gujarat's or absent, and Interstate for every other state id.
- The receiver block shows the client's State in a read-only box. A new choice shows that client's state name, or empty when the client has no State. An unchanged saved receiver shows the state name from the client still on file, and stays empty when that client is gone. Flipping the switch does not change the box.
- No schema change and no API change. Create and update keep accepting the posted Tax shape. A posted shape that disagrees with the client's State is stored. The server does not derive a shape.
- Within state still charges the copied CGST and SGST. Interstate still charges the copied IGST. A flip still uses the trio copied onto the line.
- The glossary rewrites Tax shape so that choosing a receiver sets it from the client's State against the shop state, a flip lasts until the receiver changes, opening a saved Bill keeps the stored choice, and a Bill with no Tax shape is left as it is. The pincode and the GST number do not set it. The glossary adds Shop state: the state the shop is treated as being in when a Bill's tax shape is set from the receiver. It is Gujarat.
- A short decision record states why the client's State is the only signal, and records the rejected alternatives: a pincode-to-state list, the GST number's state code, a flip that survives the next receiver, recomputing when a Bill is opened, and inventing a shape for an older Bill that has none.
- Orders do not read Shop state.

## Testing Decisions

- A good test asserts the decision an operator would notice: Within state, Interstate, the current shape left alone, or a missing shape left missing. It does not assert how the switch is drawn.
- There is one seam. The decision is tested in a Vitest suite in the same style as the Bill form check. Tests do not open a database, boot HTTP, or render a screen.
- The suite covers Gujarat, another State, no State, a cleared receiver, the same receiver again after a flip, a different receiver replacing a flip, a saved Bill that already has a Tax shape, and an older Bill that has none.
- The in-memory bill world is not extended. It already stores the Tax shape that was posted, and this rule does not run there.
- The switch, the State box, and the printed Bill are not rendered.

## Out of Scope

- A setting the operator uses to change the shop state.
- A pincode-to-state list, or reading the pincode when the receiver changes.
- Reading the GST number's state code.
- Recomputing Tax shape when a saved Bill is opened, or when the client's State changes later.
- A flip that stays in place after a different receiver is chosen.
- Giving an older Bill with no Tax shape a derived shape, or giving a mixed older Bill a switch.
- The server replacing a posted Tax shape with one derived from the client.
- Changing which copied rates Within state and Interstate charge.
- Any change to Orders.
- A database suite, an HTTP suite, a PDF render test, or a screen test of the switch or the State box.

## Further Notes

- This PRD is published in the local issue tracker. `Status: ready-for-agent` is the triage label.
- ADR-0024 still says a Bill's Tax shape charges one side of the copied trio, and that a Bill saved before Tax shape has no shape until its lines share one. This PRD does not change that. It only changes what sets the choice when the receiver changes on a Bill that already has a Tax shape.
- The glossary today says the client's State does not set Tax shape. This PRD replaces that sentence.
