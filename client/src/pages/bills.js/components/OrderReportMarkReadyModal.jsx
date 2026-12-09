/* eslint-disable react/prop-types */
import WhatsAppCancelAction from "@/components/bills/WhatsAppCancelAction";
import WhatsAppDeliveryStatus from "@/components/bills/WhatsAppDeliveryStatus";
import WhatsAppResendAction from "@/components/bills/WhatsAppResendAction";
import { Chip } from "@/components/ui/chip";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/tremor-dialog";
import {
  billHasProcessingWhatsAppDelivery,
  canShowPickupWhatsAppResendAction,
  getWhatsAppDeliveryPollIntervalMs,
  orderHasPickupWhatsAppAttempt,
} from "@/lib/whatsappDelivery";
import {
  forceCancelPickupWhatsAppDelivery,
  getOrderById,
  resendPickupWhatsAppDelivery,
} from "@/services/orders";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { X } from "lucide-react";

const MODAL_POLL_QUERY_KEY = ["orderReportMarkModal"];

function PickupWhatsAppCell({ order, collectionId, extraInvalidateQueryKeys }) {
  const isDelivered = Boolean(order?.delivered_at);

  if (!orderHasPickupWhatsAppAttempt(order)) {
    return (
      <Chip
        variant="light"
        border="none"
        size="xs"
        color="gray"
        className="opacity-40 cursor-default"
        title="Shows here after you mark the order ready for pickup"
      >
        —
      </Chip>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <WhatsAppDeliveryStatus bill={order} metadataField="pickup_whatsapp_metadata" />
      {!isDelivered ? (
        <>
          <WhatsAppCancelAction
            bill={order}
            collectionId={collectionId}
            metadataField="pickup_whatsapp_metadata"
            cancelFn={forceCancelPickupWhatsAppDelivery}
            canceledSuccessFallback="Pickup WhatsApp delivery canceled"
            extraInvalidateQueryKeys={extraInvalidateQueryKeys}
          />
          {canShowPickupWhatsAppResendAction(order) ? (
            <WhatsAppResendAction
              bill={order}
              collectionId={collectionId}
              metadataField="pickup_whatsapp_metadata"
              resendFn={resendPickupWhatsAppDelivery}
              queuedSuccessMessage="Pickup WhatsApp delivery queued"
              disabledServiceAction="send the Pickup message again"
              extraInvalidateQueryKeys={extraInvalidateQueryKeys}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}

const OrderReportMarkReadyModal = ({ open, collectionId, orders, onClose }) => {
  const whatsappPollIntervalMs = getWhatsAppDeliveryPollIntervalMs();
  const orderIds = useMemo(
    () => (orders || []).map((order) => order.order_id),
    [orders]
  );
  const pollQueryKey = useMemo(
    () => [...MODAL_POLL_QUERY_KEY, collectionId, ...orderIds],
    [collectionId, orderIds]
  );
  const extraInvalidateQueryKeys = useMemo(() => [pollQueryKey], [pollQueryKey]);

  const snapshotById = useMemo(
    () => new Map((orders || []).map((order) => [order.order_id, order])),
    [orders]
  );

  const { data: polledById } = useQuery({
    queryKey: pollQueryKey,
    queryFn: async () => {
      const fetched = await Promise.all(
        orderIds.map(async (order_id) => {
          const response = await getOrderById({
            collection_id: collectionId,
            order_id,
          });
          return response.data?.order;
        })
      );
      return new Map(
        fetched.filter(Boolean).map((order) => [order.order_id, order])
      );
    },
    enabled: open && Boolean(collectionId) && orderIds.length > 0,
    refetchInterval: (query) => {
      const polled = query.state.data;
      const bills = polled ? [...polled.values()] : [];
      return billHasProcessingWhatsAppDelivery(bills)
        ? whatsappPollIntervalMs
        : false;
    },
  });

  const displayOrders = useMemo(() => {
    return orderIds.map((orderId) => ({
      ...snapshotById.get(orderId),
      ...polledById?.get(orderId),
    }));
  }, [orderIds, snapshotById, polledById]);

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent
        className="sm:max-w-3xl p-0"
        style={{ fontFamily: 'Nunito, "Segoe UI", arial' }}
      >
        <DialogHeader className="flex-row justify-between px-4 py-2 border-b">
          <DialogTitle className="text-base">Mark ready for pickup</DialogTitle>
          <DialogClose>
            <X className="h-4 w-4" />
          </DialogClose>
        </DialogHeader>
        <div className="max-h-[28rem] overflow-y-auto px-4 py-3">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="pb-2 pr-4 font-medium">Order No</th>
                <th className="pb-2 pr-4 font-medium">Name</th>
                <th className="pb-2 font-medium">Pickup WhatsApp</th>
              </tr>
            </thead>
            <tbody>
              {displayOrders.map((order) => (
                <tr key={order.order_id} className="border-b last:border-0">
                  <td className="py-2 pr-4 align-top">{order.order_no}</td>
                  <td className="py-2 pr-4 align-top">{order.name}</td>
                  <td className="py-2 align-top">
                    <PickupWhatsAppCell
                      order={order}
                      collectionId={collectionId}
                      extraInvalidateQueryKeys={extraInvalidateQueryKeys}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default OrderReportMarkReadyModal;