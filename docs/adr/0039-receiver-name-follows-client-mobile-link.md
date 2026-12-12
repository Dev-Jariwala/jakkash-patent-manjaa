# Receiver name follows the client; other receiver fields stay copies

A Bill ties to the client by **mobile** on the receiver. The receiver **name** on the Bill is the client's current name whenever the client name is saved with a real change (trim-normalized comparison; different capital letters count as a change). That rename updates every Bill for that mobile in every collection in the same transaction as the client write. If the Bill update fails, the client name is not saved.

Address, GST number, contact person, and contact number on the Bill stay copies from when that client was chosen for that save. Bill lines and the rest of the Bill are untouched. There is no history of old receiver names. Orders keep the name already stored on each Order; this rule does not rename Orders.

An Order save that changes the client name onto an existing client will rename every Bill for that mobile (a later ticket wires that writer). Adding a client does not rename Bills. Saving the client without a name change does not touch Bills.

Bills that already disagreed with the client at ship time are aligned once in migration `025_align_bill_receiver_name_with_client.sql`, using the same rule: only `receiver_name`, only where mobile matches a client and the name differs.

Rejected alternatives: freezing the receiver name forever (list and reprints stay on old names after a client rename), and live lookup of address, GST number, and contacts from the client whenever a Bill is shown (masters edits would rewrite tax invoices).

This decision amends the receiver name part of [0017](./0017-bill-copies-receiver-and-line-with-either-or-tax-percents.md). That decision still holds for address, GST number, contact person, contact number, and Bill lines.