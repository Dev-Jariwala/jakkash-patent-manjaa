# Tax shape from client state on receiver change

On a new Bill, choosing a receiver sets tax shape from that client's state against shop state. Shop state is the Gujarat state row on file, compared by state id. Gujarat, or no state, sets within-state. Any other state, including a union territory, sets interstate. The operator can still flip the switch; that flip lasts until the receiver changes. Choosing the same receiver again leaves the flip. Choosing a different receiver sets the shape from the new client's state. Clearing the receiver returns within-state.

The client's state is the only signal for this choice. The pincode and the GST number do not set tax shape. A flip does not survive the next receiver change. Opening a saved Bill does not recompute tax shape. A Bill saved before tax shape has no shape is left as it is.

Rejected alternatives: a pincode-to-state list, the GST number's state code, a flip that survives the next receiver, recomputing when a Bill is opened, and inventing a shape for an older Bill that has none.

The server stores the tax shape the operator posts and does not derive one from the client. This decision extends [0024](./0024-bill-tax-shape-charges-one-side-of-copied-trio.md) for new Bills when the receiver changes.