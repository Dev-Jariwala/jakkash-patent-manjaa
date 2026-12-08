Status: ready-for-agent

# Ready for pickup

## Problem Statement

An Order can be marked Delivered, and that is the only step after it is created. Delivered means the Order was handed to the Client and any balance still due was folded into the advance. It does not send WhatsApp. The WhatsApp message the Client already receives is WhatsApp Order Delivery, sent when the Order is created if Send Order on WhatsApp is on.

There is no way to record that the Order is waiting at the shop, and no message that asks the Client to come and collect it. Marking several Orders ready means opening them one by one. The scanner can mark an Order Delivered, and it cannot mark the shelf step first.

## Solution

Ready for pickup is a step on an Order after it is created. The operator can mark one Order from the orders list, mark the available Orders on the current page, or mark the one Order just scanned. The step is recorded either way. When the WhatsApp Service Toggle is on, the Client is sent a Pickup message: the approved ready-for-pickup template and the order PDF. When the toggle is off, or the send fails, the Order stays Ready for pickup.

The operator can still mark an Order Delivered without that step. The list and the scanner warn first. Confirming marks it Delivered, leaves Ready for pickup unset, and does not send the Pickup message. An Order that is already Delivered cannot be marked ready. While an Order is not Delivered, the operator can clear Ready for pickup; clearing does not recall a Pickup message already sent. Clear is refused while a Pickup message is Processing and after Delivered.

The create-time WhatsApp column is left as it is. The Pickup message has its own status. The Pickup WhatsApp column shows the last pickup attempt even after Ready for pickup is cleared; an Order never marked ready keeps that cell empty. Send the updated order on WhatsApp still sends the original Order Delivery Template.

## User Stories

1. As an operator, I want a Ready for pickup column on retail Orders and on wholesale Orders, so that both kinds of Order show the shelf step.
2. As an operator, I want an Order that is not Delivered and not ready to let me mark it Ready for pickup from that column, so that I can record one Order.
3. As an operator, I want a confirmation before that one Order is marked, so that I do not notify a Client by mistake.
4. As an operator, I want that confirmation to say that the Pickup message and the order PDF are sent when WhatsApp is on, so that I know what the Client receives.
5. As an operator, I want the column to show the date and time once the Order is Ready for pickup, in the same form as Delivered, so that I can see when it was marked.
6. As an operator, I want clicking the ready date on an Order that is not Delivered to clear Ready for pickup after a confirmation that any Pickup message already sent stays with the Client, so that I can undo the shelf step without recalling WhatsApp.
7. As an operator, I want a Delivered Order that was never ready to show Not ready, and I want that cell not to be clickable, so that I cannot tell a Client to collect an Order already handed over.
8. As an operator, I want a Delivered Order that was ready to keep showing that date and time, so that the step that happened stays visible.
9. As an operator, I want Ready for pickup and Pickup WhatsApp visible on the list without turning columns on, so that the step is in front of me.
10. As an operator, I want marking ready to record the step when the WhatsApp Service Toggle is off, so that the shelf state does not depend on the message.
11. As an operator, I want no Pickup message when the toggle is off, so that a disabled service sends nothing.
12. As an operator, I want the pickup status to stay not sent when the toggle is off, so that I can see the message has not gone.
13. As an operator, I want a Pickup message when the toggle is on, so that the Client is told the Order is waiting.
14. As a Client, I want the Pickup message to greet me with the name on the Order and to show the order number, so that I know which Order to collect.
15. As a Client, I want the order PDF attached to the Pickup message, so that the document matches the Order.
16. As a Client, I want the Pickup message to ask me to visit and collect the Order, so that it is not the message I received when the Order was created.
17. As an operator, I want a failed Pickup message to leave the Order Ready for pickup, so that a bad number or a provider error does not undo the shelf step.
18. As an operator, I want the existing WhatsApp column to keep showing the create-time send after a pickup attempt, so that I can still see whether WhatsApp Order Delivery was sent.
19. As an operator, I want a Pickup WhatsApp column beside it, so that the Pickup message has its own status.
20. As an operator, I want the Pickup WhatsApp cell empty before the Order is ready, so that an Order that was never marked ready does not look like a failed message.
21. As an operator, I want the pickup status to use the same outcomes I already know — not sent, Processing, sent, failed, and Canceled Delivery — so that the column reads like the create-time one.
22. As an operator, I want the Processing Timer on a pickup send that is Processing, so that a long attempt looks like the create-time send.
23. As an operator, I want to mark an Order ready while the create-time send is still Processing, so that I do not wait for the first message to finish.
24. As an operator, I want a missing pickup template name to leave the Order ready and the pickup attempt failed, so that the Order Delivery Template is never sent in its place.
25. As an operator, I want a Multi-select control on the orders list, so that I can mark many Orders ready together.
26. As an operator, I want the checkbox column only while Multi-select is on, so that the list is unchanged the rest of the time.
27. As an operator, I want a checkbox only on an Order that is not Delivered and not already ready, so that I cannot select an Order the action would refuse.
28. As an operator, I want the bar to show how many of the available Orders on this page are selected, so that I can see the size of the action.
29. As an operator, I want the bar to say that only Orders that are not Delivered and not already ready can be marked, so that the limit is on the screen.
30. As an operator, I want Select all available to select every available Order on this page, so that I do not tick them one by one.
31. As an operator, I want Select all available to leave every other page alone, so that an empty search does not mark the collection.
32. As an operator, I want the page size to stay 5, 10, 20, or 50, so that a larger visible page is how I mark a larger set.
33. As an operator, I want the bar's only action to be Mark ready for pickup, so that Multi-select does not deliver Orders.
34. As an operator, I want that action to confirm the count before anything is marked, so that a bulk Pickup message does not start on one click.
35. As an operator, I want the confirmation to say that each Client is sent the Pickup message and the order PDF when WhatsApp is on, so that the bulk action describes the same send as one Order.
36. As an operator, I want Exit to leave Multi-select and drop the selection, so that I can return to the ordinary list.
37. As an operator, I want changing page, page size, search, or retail versus wholesale to drop the selection, so that a later confirm cannot include rows I am no longer looking at.
38. As an operator, I want the Ready for pickup cell to keep working while Multi-select is on, so that I can still mark one Order from the column.
39. As an operator, I want Mark ready for pickup to do nothing when no Order is selected, so that an empty confirm sends nothing.
40. As an operator, I want an Order that was Delivered or marked ready by someone else before my request lands to be skipped, so that that Order does not get a Pickup message.
41. As an operator, I want the Orders in the same request that are still eligible to be marked, so that one skip does not cancel the page.
42. As an operator, I want one failed Pickup message in a batch to leave the other Orders to succeed or fail on their own, so that one bad number does not stop the page.
43. As an operator, I want a batch marked while the WhatsApp Service Toggle is off to record every eligible Order as ready and send nothing, so that the shelf state is saved for later.
44. As an operator, I want marking Delivered on an Order that is not ready to warn me with “This order was not marked ready for pickup. Deliver anyway?”, so that I notice the skipped step.
45. As an operator, I want that warning to say that delivering does not mark the Order ready and does not send the Pickup message, so that the skip is explicit.
46. As an operator, I want confirming the warning to mark the Order Delivered and leave Ready for pickup unset, so that the handover does not tell the Client to come and collect.
47. As an operator, I want cancelling the warning to leave the Order not Delivered, so that I can mark it ready instead.
48. As an operator, I want marking Delivered on an Order that is already ready to keep today's confirmation, so that the extra warning appears only for the skipped step.
49. As an operator, I want clearing Delivered to work as it does today, and to leave Ready for pickup set when it was set, so that clearing the handover does not erase the shelf step.
50. As an operator, I want Delivered to keep folding a balance into the advance, so that settlement is unchanged.
51. As an operator, I want Delivered to keep not sending WhatsApp, so that the handover is still not a message.
52. As an operator, I want the same deliver-anyway warning on the scanner, so that the counter follows the list.
53. As an operator, I want the scanned Order to offer Mark ready for pickup when it is not Delivered and not ready, so that I can mark the Order I just scanned.
54. As an operator, I want that scanner action to use the same confirmation and the same Pickup message as the list, so that a scan is not a different rule.
55. As an operator, I want the scanner to hide Mark ready for pickup when the Order is already ready or already Delivered, so that I cannot mark it twice or after the handover.
56. As an operator, I want a scanned Order that is already Delivered to keep today's dialog, so that a settled Order is unchanged.
57. As an operator, I want Mark as paid on the scanner to stay as it is, so that payment is not tied to pickup.
58. As an operator, I want pickup send-again when the Pickup message was not sent, failed, or canceled, so that I can send it after the service was off or the send failed.
59. As an operator, I want pickup send-again after a successful Pickup message, with a warning that the Client already has one, so that I can send a fresh order PDF after an edit.
60. As an operator, I want pickup send-again to send only the Pickup message, so that it does not repeat WhatsApp Order Delivery.
61. As an operator, I want pickup send-again refused while a Pickup message is Processing, so that two pickup sends are not in flight for one Order.
62. As an operator, I want pickup send-again while the service is off to show the Disabled Service Reason, so that I know why nothing was queued.
63. As an operator, I want Force Cancel Delivery on a Pickup message that is Processing, so that a stuck send cannot lock the Order forever.
64. As an operator, I want force cancel hidden unless the Pickup message is Processing, so that a finished attempt is left as it is.
65. As an operator, I want the Order locked against editing while the Pickup message is Processing, so that the PDF being sent cannot change underneath it.
66. As an operator, I want the Order locked against editing while the create-time send is Processing, as it is today, so that the first message is unchanged.
67. As an operator, I want Delivered locked while either send is Processing, so that the balance is not folded into the advance while a PDF is being made.
68. As an operator, I want the existing lock explanation while a Pickup message is Processing, so that I can see why the Order cannot be edited.
69. As an operator, I want Send the updated order on WhatsApp to keep sending the Order Delivery Template, so that an edit does not become a Pickup message.
70. As an operator, I want declining that prompt to leave the Pickup message unsent, so that saving an edit does not notify pickup on its own.
71. As an operator, I want Resend Order on the existing WhatsApp column to keep sending the Order Delivery Template, so that the two columns do not swap templates.
72. As an operator, I want the order form to stay without a Ready for pickup control, so that the step happens after the Order exists.
73. As an operator, I want creating an Order with Send Order on WhatsApp to keep sending the Order Delivery Template, so that the create-time message is unchanged.
74. As an operator, I want creating an Order already Delivered to leave it not ready, so that delivery at create does not invent the pickup step.
75. As an operator, I want Orders saved before this step to show Not ready, so that nothing is backfilled.
76. As an operator, I want an older Order that is not Delivered to be markable as ready, so that the shelf can catch up.
77. As an operator, I want an older Order that is Delivered to stay not markable, so that history does not get a Pickup message.
78. As an operator, I want a create-time send that was already queued to finish on the Order Delivery Template and the existing WhatsApp column, so that a message in flight is not rewritten.
79. As an operator, I want a mark request to affect only Orders in the collection I have open, so that another collection is left alone.
80. As an operator, I want Bills left unchanged, so that this stays on Orders.
81. As an operator, I want the glossary to name Delivered, Ready for pickup, and Pickup message, so that the handover, the shelf step, and the two WhatsApp messages stay distinct.
82. As an operator, I want a decision record that the Pickup message has its own status, so that a later change does not fold it into the create-time WhatsApp column.

## Implementation Decisions

- Ready for pickup is a time stored on the Order. Empty means not ready. Delivered stays the existing handover time. Setting Ready for pickup does not change the advance or the balance due. Clearing sets the time empty again while the Order is not Delivered; it does not write create-time WhatsApp Metadata or pickup status. Marking ready again follows the same confirm and, when WhatsApp is on, sends the Pickup message again.
- An Order can be marked ready only when it is in the open collection, it is not Delivered, and it is not already ready. Any other Order in the request is skipped. The Orders that are still eligible are marked. One Order and a page of Orders use the same mark.
- The mark does not consult the edit lock. It is allowed while WhatsApp Order Delivery is Processing. It does not write that send's status.
- When the WhatsApp Service Toggle is on, each Order just marked is queued for a Pickup message. When the toggle is off, nothing is sent and the pickup status stays not sent, but the mark still records a not-sent pickup attempt (`delivery_requested` on pickup metadata; the row default is not an attempt). A failure later leaves the time in place and records failed on the pickup status only.
- The Pickup message uses template `jakkash_order_ready_for_pickup`. The template has a document header for the order PDF, then the Client name and the order number. Those are the same two values WhatsApp Order Delivery already sends. The PDF is the order PDF already generated for that send, not a new layout. If the pickup template name is not configured, the Order stays ready and the pickup attempt fails. It does not fall back to the Order Delivery Template.
- Pickup status is a second summary on the Order, with the same fields and the same outcomes as WhatsApp Metadata: not sent, Processing, sent, failed, and canceled. Send-again and force cancel for pickup read and write only that summary. Send-again is allowed from not sent, sent, failed, and canceled, and refused while Processing. After sent, the operator is warned that the Client already has the Pickup message. Force cancel is only from Processing.
- A queued send carries a kind. Pickup reads and writes the pickup summary and the pickup template. A queued send with no kind stays WhatsApp Order Delivery, so a job already waiting keeps the Order Delivery Template and the existing column.
- Editing an Order, and marking it Delivered, is refused while either send is Processing. The existing lock explanation covers both. Force cancel of the stuck send is what unlocks it.
- Marking Delivered is otherwise unchanged. It does not set Ready for pickup and it does not queue a Pickup message. The deliver-anyway warning is the operator's confirmation on the list and on the scanner. The warning copy is “This order was not marked ready for pickup. Deliver anyway?” and it says that delivering does not mark the Order ready and does not send the Pickup message. Confirming calls the existing deliver action. Cancelling leaves the Order as it was.
- The one-Order confirmation is “Mark this order ready for pickup?” and it says the step is recorded and that the Pickup message and the order PDF are sent when WhatsApp is on. The page confirmation names the count and says the same send happens for each Order.
- Multi-select adds the checkbox column and the bar only while it is on. The bar shows “N of M available on this page”, the line “Only orders that are not delivered and not already ready can be marked.”, Select all available, Mark ready for pickup, and Exit. There is no other action on the bar. The selection is the current page only. Changing page, page size, search, or retail versus wholesale clears it. Exit clears it and leaves the mode.
- The scanner offers Mark ready for pickup only when the scanned Order is not Delivered and not ready. That action uses the one-Order confirmation and the same mark. Mark as paid is unchanged. An already Delivered scan keeps today's dialog.
- Send the updated order on WhatsApp and Resend Order keep queueing the Order Delivery Template. They do not queue a Pickup message.
- The order form does not gain a Ready for pickup control. Creating an Order already Delivered leaves ready empty. Orders from before the column show Not ready, and only the ones that are not Delivered can be marked.
- The glossary adds Delivered: the Order has been handed to the Client, and any balance due has been folded into the advance. It is not a WhatsApp send. It adds Ready for pickup: the Order is prepared and waiting at the shop for the Client to collect. It can be skipped. While the Order is not Delivered it can be cleared; clearing does not recall a Pickup message already sent. It cannot be cleared after Delivered. It is not Delivered. It adds Pickup message: the WhatsApp template `jakkash_order_ready_for_pickup` plus the order PDF, sent when an Order is marked Ready for pickup. It is not WhatsApp Order Delivery. Order Delivery Template stays the create-time template.
- A short decision record states why the Pickup message has its own status. Writing the pickup attempt over the create-time WhatsApp Metadata was rejected, because the WhatsApp column would lose that send and Resend Order would not know which template to use. Blocking Ready for pickup until the create-time send finished was rejected, because the operator marks the shelf step while that send is still Processing.

## Testing Decisions

- A good test asserts what an operator would notice: which Orders became Ready for pickup, whether a Pickup message was queued, which template was sent, which status was recorded, and that the create-time WhatsApp status was left alone. It does not assert markup, checkbox layout, or SQL text.
- There are two seams. Neither opens a database, boots HTTP, or renders a screen.
- The mark-ready decision is a function given the Orders on the page and whether the WhatsApp service is on. It reports which Orders were marked, which were skipped, and which Pickup messages were queued. The clear-ready decision reports which Orders were cleared and which were skipped (not ready, Delivered, Pickup message Processing). Prior art is the pure eligibility checks already used for Resend Order, force cancel, and the edit lock. The cases are: service off marks ready and queues nothing; service on queues one Pickup message per Order just marked and does not change the create-time status; an Order that is Delivered or already ready is skipped while an eligible Order in the same request is marked; an Order outside the collection is skipped; a missing pickup template name still marks the Order and fails the pickup attempt rather than queueing the Order Delivery Template; clear leaves pickup and create-time status unchanged.
- The WhatsApp worker is the existing seam: the real job, with the database and the provider replaced by the in-memory stand-in. Prior art is that worker suite. A pickup job sends the pickup template and the order PDF, and records the outcome on the pickup status only. A job with no kind still sends the Order Delivery Template and records the outcome on the create-time status.
- The edit lock stays on the existing eligibility check, now given both statuses. Processing on either side blocks an edit. Not sent, sent, failed, and canceled on both sides do not. The mark-ready decision does not call that check. Prior art is the current edit-eligibility tests.
- The orders list, Multi-select, the scanner, and the confirmation copy are specified in the stories and are not rendered.

## Out of Scope

- A Ready for pickup control on the order form.
- Recalling a Pickup message already sent.
- Marking an Order ready after it is Delivered.
- Multi-select that reaches another page, the whole search, or the whole collection.
- A second action on the Multi-select bar, including Delivered.
- Sending WhatsApp when an Order is marked Delivered.
- Stopping Send Order on WhatsApp, or changing the Order Delivery Template.
- Send the updated order on WhatsApp or Resend Order sending the Pickup message.
- A new order PDF layout.
- Bills, and any per-collection WhatsApp setting.
- Backfilling older Orders as Ready for pickup.
- A browser test, an HTTP test, or a database test of the list, the scanner, or the mark.

## Further Notes

- This PRD is published in the local issue tracker. `Status: ready-for-agent` is the triage label.
- The Pickup message body the operator supplied is: “Hello {{1}}, Your order from Jakkash Patent Manja is now ready for pickup. Order No.: {{2}} Please visit us to collect your order. Thank you for your business!” `{{1}}` is the Client name on the Order. `{{2}}` is the order number. The approved template also has to accept the order PDF as its document header, the same contract as the Order Delivery Template.
- ADR-0001 still means the PDF is generated on the server from the saved Order. ADR-0005 still means an Order is not edited while a send that prints its amounts is Processing. This PRD applies that lock to the Pickup message as well as to WhatsApp Order Delivery. ADR-0011 still means an edit asks before it resends, and that resend stays the Order Delivery Template.
