Status: ready-for-agent

## Parent

[Tax shape from the client's State](../PRD.md)

## What to build

On a new Bill, choosing a Receiver sets Tax shape from that client's State. The shop state is the Gujarat state row already on file, compared by its state id. Gujarat, or no State, sets Within state. Any other State, including a union territory, sets Interstate. A new Bill still opens on Within state before a receiver is chosen.

The client's State is shown beside the receiver. The box is empty when the client has no State, and it still shows that State after the operator flips the switch. The pincode and the GST number are not read.

The operator can flip the switch after the choice. The flip stays while quantity, rate, and lines change. A flip made before a receiver is chosen is replaced by that client's State. Choosing a different receiver sets the shape again. Choosing the same receiver again leaves the flip. Clearing the receiver returns to Within state and clears the State box.

Saving stores the Tax shape the switch shows, including a flip that disagrees with the client's State. The server stores that posted shape and does not derive one. Within state still charges the copied CGST and SGST. Interstate still charges the copied IGST. A flip uses the rates already copied on the lines. Orders are unchanged, and there is no shop-state control.

The glossary names Shop state as Gujarat, and says choosing a receiver sets Tax shape from the client's State against the shop state. A short decision record says the client's State is the only signal, and records the rejected alternatives: a pincode-to-state list, the GST number's state code, and a flip that survives the next receiver.

One decision is asked only when the receiver changes. Its tests, in the same Vitest style as the Bill form check, cover Gujarat, another State, no State, a cleared receiver, the same receiver after a flip, and a different receiver. Saved Bills are unchanged in this slice. That is the next slice.

## Acceptance criteria

- [x] A new Bill opens on Within state
- [x] Choosing a Gujarat receiver sets Within state
- [x] Choosing a receiver in any other State, including a union territory, sets Interstate
- [x] Choosing a receiver with no State sets Within state
- [x] The State box shows that client's State, and is empty when the client has no State
- [x] A pincode and a GST number do not change the switch
- [x] The operator can flip the switch, and the flip stays while quantity, rate, and lines change
- [x] A flip made before a receiver is chosen is replaced by that client's State
- [x] Choosing a different receiver sets the shape from the new client's State
- [x] Choosing the same receiver again leaves the flip
- [x] Clearing the receiver returns Within state and clears the State box
- [x] The State box still shows the client's State after a flip
- [x] Saving stores the Tax shape the switch shows, including a flip that disagrees with the client's State
- [x] Within state still charges the copied CGST and SGST, and Interstate still charges the copied IGST
- [x] A flip uses the rates already copied on the lines
- [x] The server stores the posted Tax shape and does not replace a shape that disagrees with the client's State
- [x] Orders are unchanged, and there is no shop-state control
- [x] The decision tests cover Gujarat, another State, no State, a cleared receiver, the same receiver after a flip, and a different receiver
- [x] The glossary names Shop state as Gujarat and says choosing a receiver sets Tax shape from the client's State
- [x] A decision record explains why the client's State wins, and why a flip does not survive the next receiver

## Blocked by

None — can start immediately