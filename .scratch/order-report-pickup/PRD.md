Status: ready-for-agent

# Order report pickup

## Problem Statement

Marking an Order Delivered when it is not Ready for pickup leaves Ready for pickup unset. The handover is done, and the orders list still shows Not ready. The operator cannot tell a finished Order from one that was never prepared.

The Order report at retail and wholesale only takes an order-number span and prints order number, name, and total firki. It cannot hide Orders that are already Ready for pickup or already Delivered, and it cannot mark the Orders on the page Ready for pickup. Doing that means leaving the report and marking them from the orders list, where an Order that is already Ready is skipped even when its Pickup message failed or never went out.

## Solution

Marking an Order Delivered sets Ready for pickup when it was not already set, and does not send a Pickup message. An Order that is already Ready for pickup keeps that time. Marking the Order not Delivered does not clear Ready for pickup. A Delivered Order never receives a Pickup message. Orders already Delivered and still not Ready are left as they are.

The Order report keeps From, To, and Generate Report for retail and wholesale. Two checkboxes, both unchecked, filter the span already fetched. The PDF stays up and only the rows change. A Mark ready for pickup button marks the Orders on the PDF and opens a modal with each Order's outcome immediately. It does not wait for WhatsApp. The orders list still skips every Order that is already Ready for pickup.

## User Stories

1. As an operator, I want marking Delivered on an Order that is not Ready for pickup to set Ready for pickup, so that a handed-over Order no longer shows Not ready.
2. As an operator, I want that same action to send no Pickup message, so that the Client is not asked to collect an Order I just handed over.
3. As an operator, I want the deliver confirmation on that Order to say it will be marked Delivered and Ready for pickup, and that no Pickup message is sent, so that I know both results before I confirm.
4. As an operator, I want cancelling that confirmation to leave the Order not Delivered and not Ready for pickup, so that I can mark it ready myself instead.
5. As an operator, I want the same confirmation on the orders list and on the scanner, so that the counter follows the list.
6. As an operator, I want marking Delivered on an Order that is already Ready for pickup to keep today's deliver confirmation, so that the extra wording appears only when Ready for pickup will be set by the handover.
7. As an operator, I want that already-ready Order to keep its Ready for pickup time, so that the handover does not look like a new shelf step.
8. As an operator, I want that already-ready Order to get no second Pickup message from the handover, so that a Client who was already told to collect is not told again.
9. As an operator, I want Delivered to keep folding a balance into the advance, so that settlement is unchanged.
10. As an operator, I want Delivered to keep not sending WhatsApp Order Delivery, so that the handover is still not that message.
11. As an operator, I want the Pickup WhatsApp cell to stay empty when Ready for pickup was set only by Delivered, so that an Order with no pickup attempt does not look like a failed message.
12. As an operator, I want Delivered to stay blocked while WhatsApp Order Delivery is Processing, so that the balance is not folded into the advance while that PDF is being made.
13. As an operator, I want Delivered to stay blocked while a Pickup message is Processing, so that the same lock still covers the pickup PDF.
14. As an operator, I want marking the Order not Delivered to clear only Delivered, so that Ready for pickup stays on when the handover is undone.
15. As an operator, I want clearing Ready for pickup to stay refused while the Order is Delivered, so that the shelf step cannot be removed after the handover.
16. As an operator, I want clearing Ready for pickup to be allowed again after the Order is not Delivered, as a separate action, so that I can undo the shelf step myself.
17. As an operator, I want that clear to keep leaving any Pickup message already sent with the Client, so that clearing the shelf step still does not recall WhatsApp.
18. As an operator, I want an Order that became Ready for pickup only because it was Delivered, and was then marked not Delivered, to be able to get a Pickup message later, so that an Order back at the shop can still be notified.
19. As an operator, I want Orders already Delivered and still not Ready for pickup to stay that way, so that old handovers are not rewritten.
20. As an operator, I want those old Orders to get no Pickup message, so that history does not tell a Client to collect.
21. As an operator, I want the Order report for retail and for wholesale, so that both order types use the same span.
22. As an operator, I want From and To to stay order numbers in the open collection, so that the span is the one I already use.
23. As an operator, I want Generate Report to fetch that span once, so that the checkboxes do not ask for the numbers again.
24. As an operator, I want both checkboxes to start unchecked, so that the first PDF is only Orders that are not Ready for pickup and not Delivered.
25. As an operator, I want Show ready for pickup to add Ready orders that are not Delivered, and to keep the not-ready, not-Delivered Orders, so that the box adds the shelf step without hiding the unfinished ones.
26. As an operator, I want Show ready for pickup to leave Delivered Orders hidden, so that a Delivered Order appears only when I ask for it.
27. As an operator, I want Show Delivered to add every Delivered Order, including one that is Ready and one that is still not Ready, and to keep the not-ready, not-Delivered Orders, so that the box adds the handover.
28. As an operator, I want Show Delivered, while Show ready for pickup is unchecked, to leave out Orders that are Ready and not Delivered, so that those two boxes add different Orders.
29. As an operator, I want both boxes checked to show every Order in the span, so that I can see the whole range.
30. As an operator, I want changing a checkbox to change only the rows, with the PDF area staying up, so that the report behaves like a filter.
31. As an operator, I want a span that has Orders, but a filter that matches none, to keep the report area and show no rows, so that I am not sent back to an empty page.
32. As an operator, I want a span with no Orders to stay as it is today, so that a bad range does not grow a new empty state.
33. As an operator, I want the PDF to keep printing order number, name, and total firki, so that the filter does not add columns.
34. As an operator, I want the PDF title to stay the retail or wholesale report title, so that the page is still the Order report.
35. As an operator, I want order numbers that are not whole numbers to be refused, as they are today, so that the span stays an order number.
36. As an operator, I want From after To to show no Orders, as it does today, so that the span is not reordered behind my back.
37. As an operator, I want Mark ready for pickup beside Generate Report, so that I can act on the Orders I am looking at.
38. As an operator, I want that button to act only on the Orders currently on the PDF, so that a hidden Order is not marked.
39. As an operator, I want that button disabled when no Order is on the PDF, so that an empty page sends nothing.
40. As an operator, I want one click to open the status modal, with no second confirmation, so that the modal is the result of the button.
41. As an operator, I want the modal to list every Order that was on the PDF, in that same order, with order number and name, so that I can match a row to the report.
42. As an operator, I want the modal as soon as the action finishes, so that I do not wait for WhatsApp.
43. As an operator, I want an Order that was not Ready and not Delivered to be marked Ready for pickup, so that the shelf step is recorded for the rows I am looking at.
44. As an operator, I want that Order to get a Pickup message when the WhatsApp Service Toggle is on and the pickup template is configured, so that the Client is told to collect.
45. As a Client, I want that Pickup message to be the same ready-for-pickup template and order PDF I already receive from the orders list, so that the report does not invent a new message.
46. As an operator, I want the modal to say Sending for an Order just queued, so that I can see it was accepted and not that the Client already has it.
47. As an operator, I want the orders list to keep showing Processing for that send, so that the live attempt stays where I already watch it.
48. As an operator, I want a batch marked while the WhatsApp Service Toggle is off to record every not-ready, not-Delivered Order as Ready for pickup and send nothing, so that the shelf step does not depend on the message.
49. As an operator, I want the modal to say Not sent, because WhatsApp is off, for those Orders, so that I know why no Pickup message was queued.
50. As an operator, I want a missing pickup template to leave those Orders Ready for pickup and the pickup attempt failed, so that the Order Delivery Template is never sent in their place.
51. As an operator, I want the modal to say Not sent, because the send failed, for a missing template or a queue rejection, so that a failed attempt is not labelled Sending.
52. As an operator, I want an Order that is already Ready, not Delivered, and whose last Pickup message failed, was canceled, or never went out, to be queued again, so that the report can finish a message the list left unsent.
53. As an operator, I want that resend to leave the Ready for pickup time unchanged, so that a second send does not look like a new shelf step.
54. As an operator, I want an Order whose Pickup message already succeeded to be left alone, so that the report does not send a second copy.
55. As an operator, I want the modal to say Sent for that Order, so that I can see it was skipped because the Client already has the message.
56. As an operator, I want an Order whose Pickup message is still Processing to be left alone, so that two pickup sends are not in flight for one Order.
57. As an operator, I want the modal to say Already sending for that Order, so that I can see it was skipped because a send is in progress.
58. As an operator, I want a Delivered Order on the PDF to be left alone, including one that is still not Ready for pickup, so that the report never sends a Pickup message after the handover.
59. As an operator, I want the modal to say Not sent, because the Order is Delivered, for that Order, so that the skip is visible.
60. As an operator, I want one Order's failure to leave the others to succeed, fail, or be skipped on their own, so that one bad number does not stop the page.
61. As an operator, I want the button, while WhatsApp is off, to still mark the Orders that are not Ready, so that the whole action is not refused the way pickup send-again is.
62. As an operator, I want an already-Ready Order whose message failed to keep that failed status when WhatsApp is off, so that a disabled service does not wipe the last attempt.
63. As an operator, I want an already-Ready Order that has no pickup attempt, when WhatsApp is off, to record a not-sent pickup attempt and keep its Ready for pickup time, so that the Pickup WhatsApp cell can show that nothing was sent.
64. As an operator, I want the PDF, after the button, to follow the same checkboxes, so that with both unchecked the Orders that just became Ready for pickup leave the preview.
65. As an operator, I want the modal to keep those Orders even after they leave the PDF, so that I still see who was queued.
66. As an operator, I want a second click, after a send is Processing, to say Already sending and not queue another Pickup message, so that the filter and the button agree with the status just saved.
67. As an operator, I want a second click, after a send failed, to be able to queue that Order again, so that I can retry from the report.
68. As an operator, I want an Order that was Delivered by someone else between Generate and the click to be skipped as Delivered, so that the button trusts the Order at click time.
69. As an operator, I want an Order that was marked Ready and already sent by someone else between Generate and the click to be skipped as Sent, so that the report does not send a second copy.
70. As an operator, I want the button to ignore an Order outside the open collection or the open order type, so that a retail report cannot mark a wholesale Order.
71. As an operator, I want the orders list's Mark ready for pickup, including the page action, to keep skipping every Order that is already Ready, so that send-again stays on the report and on pickup send-again, not on that button.
72. As an operator, I want the orders list's page confirmation to stay, so that the list does not pick up the report's one-click modal.
73. As an operator, I want pickup send-again on the orders list to keep allowing a successful Pickup message, with the warning that the Client already has one, so that an edit can still send a fresh order PDF from the list.
74. As an operator, I want the scanner's Mark ready for pickup to stay the one-Order mark, so that a scan does not become the report action.
75. As an operator, I want creating an Order, Send Order on WhatsApp, and Send the updated order on WhatsApp to keep the Order Delivery Template, so that the report does not change create-time delivery.
76. As an operator, I want Bills and Export left unchanged, so that this stays the Order report.
77. As an operator, I want the glossary to say Ready for pickup can be true together with Delivered, and that a Pickup message is not sent for a Delivered Order, so that the handover and the shelf message stay distinct.
78. As an operator, I want the glossary to name Order number and Order report, so that the span is not called a Bill number or Export.
79. As an operator, I want a decision record that Delivered sets Ready for pickup without a Pickup message, and that only the Order report sends again for a failed, canceled, or never-sent Pickup message, so that a later change does not fold this back into the orders list.

## Implementation Decisions

- Marking Delivered sets Ready for pickup only when it was empty, in the same save as Delivered, the advance, and the balance. An Order that is already Ready for pickup keeps its time. The save does not enqueue a Pickup message and does not write pickup status, so the Pickup WhatsApp cell stays empty when the handover was the only reason the Order became Ready. Marking not Delivered clears only Delivered. Clearing Ready for pickup stays refused while the Order is Delivered, and is allowed again once it is not.
- The not-ready deliver confirmation says the Order will be marked Delivered and Ready for pickup, and that no Pickup message is sent. Cancelling leaves the Order unchanged. An Order that is already Ready for pickup keeps today's deliver confirmation. The orders list and the scanner both use that copy. The existing edit lock still refuses Delivered while WhatsApp Order Delivery or a Pickup message is Processing.
- Orders already Delivered and not Ready for pickup are not backfilled.
- The Order report is the existing retail and wholesale span in the open collection. Generate Report fetches it once. The fetch includes enough for the filter and the button: the order id, the order number, the name, total firki, Ready for pickup, Delivered, and the pickup status. The PDF still prints only order number, name, and total firki.
- The checkboxes start unchecked and are not remembered. They filter the fetched rows locally. An Order that is not Ready for pickup and not Delivered is always included. Show ready for pickup also includes an Order that is Ready and not Delivered. Show Delivered also includes every Delivered Order. Both checked is the whole span. Toggling a box does not fetch again. A span with rows and a filter with none keeps the report area empty of rows. A span with no rows stays today's empty page. From, To, whole-number checks, and From after To stay as they are.
- Mark ready for pickup submits only the order ids on the PDF. There is no second confirmation. The button is disabled when that list is empty or the action is in flight. The server reloads those Orders for the open collection and the open order type, and ignores any other id. It does not trust the PDF's copy of the pickup status.
- The report decision is separate from the orders-list mark. The list still skips every Order that is already Ready for pickup, and it still confirms the count first. Pickup send-again on the list still allows not sent, sent, failed, and canceled, and still warns after sent. The report does not call that send-again.
- For each displayed Order the report decision is: not Delivered and not Ready, mark Ready and queue a Pickup message when the service is on and the pickup template is configured; the same Order with the service off is marked Ready and records a not-sent pickup attempt; a missing template marks Ready and fails the pickup attempt. Already Ready, not Delivered, and last status failed, canceled, or never sent, queues a Pickup message and does not change the Ready time. Already Ready and success is left alone. Already Ready and Processing is left alone. Delivered is left alone, whether or not it is Ready. When the service is off, an already-Ready Order is not queued; a failed or canceled attempt is left as it is, and an Order with no pickup attempt records a not-sent attempt without changing the Ready time. One Order's failure does not stop the others. The queued Pickup message uses the existing pickup template and order PDF.
- The modal lists every Order that was on the PDF, in that order, with order number, name, and one outcome: Sending (just queued), Sent (already successful), Already sending (still Processing), or Not sent with the reason Delivered, WhatsApp is off, or the send failed. It does not wait for WhatsApp. After the response, the same checkboxes run on the updated rows, so with both unchecked an Order that just became Ready leaves the PDF. The modal still lists it.
- The glossary updates Ready for pickup so it can be true together with Delivered, is set by marking Delivered when it was empty, is not cleared by marking not Delivered, and still cannot be cleared while Delivered. It updates Pickup message so it is sent when an operator marks Ready for pickup on an Order that is not Delivered, or when the Order report sends it for a not-Delivered Order whose last Pickup message failed, was canceled, or never went out, and it is not sent once the Order is Delivered. It adds Order number: the Order's number, shown as Order No, unique for one order type inside one collection. It adds Order report: the PDF list of Orders in one order-number span, for retail or wholesale, in the open collection. It always includes Orders that are not Ready for pickup and not Delivered, and the operator can also include Ready orders that are not Delivered, and Delivered orders. It is not Export and it is not a Bill number.
- A short decision record states why Delivered sets Ready for pickup without a Pickup message, why old Delivered Orders are not backfilled, why marking not Delivered does not clear Ready for pickup, and why the Order report may queue a failed, canceled, or never-sent Pickup message while the orders list still skips every already-Ready Order. Sending the Pickup message on Delivered was rejected. Leaving Ready unset on Delivered was rejected. Clearing Ready when the handover is undone was rejected.

## Testing Decisions

- A good test asserts what an operator would notice: which Orders are on the Order report, which became Ready for pickup, whether a Pickup message was queued, and which modal outcome was chosen. It does not assert PDF markup, checkbox layout, SQL text, or modal markup.
- There is one seam. It does not open a database, boot HTTP, or render a screen. It is the pure Ready-for-pickup decision already used for mark, clear, and the page action. Prior art is that decision's tests.
- The deliver case is given an Order and whether it is being marked Delivered. Marking Delivered on an Order that is not Ready sets Ready for pickup and queues no Pickup message. Marking Delivered on an Order that is already Ready leaves that time and queues nothing. Marking not Delivered does not clear Ready for pickup. The case does not write pickup status.
- The Order report case is given the Orders in the span, the two checkboxes, whether the WhatsApp service is on, and whether the pickup template is configured. It reports which Orders are on the PDF, and the outcome of Mark ready for pickup for each Order on that PDF: mark and queue, mark and record not sent, mark and fail the attempt, queue again without changing the Ready time, or leave the Order as Sent, Already sending, or Not sent. The cases cover the checkbox matrix, a Delivered Order that is still not Ready, success, Processing, failed, canceled, and never sent, the service off, a missing template, and an Order outside the collection or the order type. One skipped or failed Order does not remove an eligible Order from the same request.
- The orders-list mark decision stays as it is. Its existing cases still show that an already-Ready Order is skipped. The WhatsApp worker is not a seam for this work. The Pickup message it already sends is unchanged.
- The Order report page, the checkboxes, the PDF, the deliver confirmation, and the modal are specified in the stories and are not rendered.

## Out of Scope

- Backfilling Orders that are already Delivered and not Ready for pickup.
- A Pickup message for any Delivered Order, including from the Order report.
- Changing the orders list so that its Mark ready for pickup sends again for an already-Ready Order.
- Removing the orders list's confirmation, or adding a confirmation in front of the report button.
- Pickup send-again on the orders list, including its warning after a successful Pickup message.
- Waiting in the modal until WhatsApp finishes.
- Recalling a Pickup message already sent.
- A new order PDF layout, or new columns on the Order report.
- Export, Bills, the order form, and Send Order on WhatsApp.
- A per-collection WhatsApp setting, or a change to the WhatsApp Service Toggle.
- A browser test, an HTTP test, or a database test of the report, the modal, or the deliver confirmation.

## Further Notes

- This PRD is published in the local issue tracker. `Status: ready-for-agent` is the triage label.
- It supersedes the Ready for pickup rule that marking Delivered leaves Ready for pickup unset and that the warning says delivering does not mark the Order ready. The warning, the list, and the scanner now follow this PRD. The rest of that work stands: the Pickup message has its own status, the orders list still skips an already-Ready Order, and pickup send-again on the list may still send after success.
- ADR-0036 still means the Pickup message is stored apart from create-time WhatsApp Metadata. ADR-0005 still means Delivered is refused while either send is Processing. ADR-0008 still means a disabled service sends nothing; this PRD applies that per Order on the report instead of refusing the whole button.
