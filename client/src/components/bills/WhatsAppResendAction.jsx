/* eslint-disable react/prop-types */
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { toast } from "react-toastify";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import WhatsAppServiceDisabledDialog from "@/components/bills/WhatsAppServiceDisabledDialog";
import { resendOrderWhatsAppDelivery } from "@/services/orders";
import { getWhatsAppServiceSetting } from "@/services/settings";
import {
  canResendWhatsAppDeliveryForField,
  getResendActionLabel,
  getWhatsAppDeliveryStatusForField,
  WHATSAPP_DELIVERY_STATUS,
} from "@/lib/whatsappDelivery";
import { BILL_NUMBER_LABEL } from "@jakkash/bill-pdf";

/**
 * Dedicated resend affordance for WhatsApp order delivery.
 *
 * Three mutually exclusive states drive the UX:
 *  - service disabled  -> explain why and offer a path to Settings (PRD 37/38)
 *  - delivery processing -> action unavailable, only one attempt in flight (PRD 25)
 *  - otherwise          -> confirm, then resend (PRD 26)
 *
 * The backend re-checks all of this; this component only shapes the affordance.
 */
const WhatsAppResendAction = ({
  bill,
  collectionId,
  variant = "icon",
  className,
  metadataField = "whatsapp_metadata",
  resendFn = resendOrderWhatsAppDelivery,
  queuedSuccessMessage = "WhatsApp order delivery queued",
  disabledServiceAction = "resend this order",
  extraInvalidateQueryKeys = [],
}) => {
  const isPickup = metadataField === "pickup_whatsapp_metadata";
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState(null);

  const { data: serviceSetting, isError: isServiceSettingError } = useQuery({
    queryKey: ["whatsappServiceSetting"],
    queryFn: async () => {
      const response = await getWhatsAppServiceSetting();
      return response.data;
    },
  });

  const serviceEnabled =
    !isServiceSettingError && !!serviceSetting?.whatsapp_service_enabled;

  const status = getWhatsAppDeliveryStatusForField(bill, metadataField);
  const isProcessing = status === WHATSAPP_DELIVERY_STATUS.PROCESSING;
  const statusAllowsResend = canResendWhatsAppDeliveryForField(bill, metadataField);
  const label = getResendActionLabel(status);

  const invalidateOrderQueries = () => {
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    queryClient.invalidateQueries({ queryKey: ["order"] });
    for (const queryKey of extraInvalidateQueryKeys) {
      queryClient.invalidateQueries({ queryKey });
    }
  };

  const resendMutation = useMutation({
    mutationFn: resendFn,
    onSuccess: () => {
      toast.success(queuedSuccessMessage);
      setDialog(null);
      invalidateOrderQueries();
    },
    onError: (error) => {
      const response = error?.response?.data;
      // A disabled toggle can land here when the cached setting is stale, so
      // swap the confirm dialog for the explanation instead of a bare toast.
      if (response?.code === "WHATSAPP_SERVICE_DISABLED") {
        setDialog("disabled");
        queryClient.invalidateQueries({ queryKey: ["whatsappServiceSetting"] });
        return;
      }

      setDialog(null);
      toast.error(response?.message || `Failed to queue WhatsApp delivery: ${error.message}`);
      invalidateOrderQueries();
    },
  });

  const handleClick = () => {
    if (!serviceEnabled) {
      setDialog("disabled");
      return;
    }
    setDialog("confirm");
  };

  const handleConfirm = (event) => {
    // Keep the dialog mounted while the request is in flight.
    event.preventDefault();
    resendMutation.mutate({ collection_id: collectionId, order_id: bill?.order_id });
  };

  const disabledReason = isProcessing
    ? isPickup
      ? "A Pickup WhatsApp delivery is already in progress for this order"
      : "A WhatsApp delivery is already in progress for this order"
    : !statusAllowsResend
      ? `WhatsApp delivery cannot be resent from status "${status}"`
      : undefined;

  const confirmDescription =
    status === WHATSAPP_DELIVERY_STATUS.SUCCESS
      ? isPickup
        ? `${BILL_NUMBER_LABEL} ${bill?.order_no} was already sent as a Pickup message on WhatsApp. Sending again will deliver a second copy to ${bill?.mobile}.`
        : `${BILL_NUMBER_LABEL} ${bill?.order_no} was already delivered on WhatsApp. Sending again will deliver a second copy to ${bill?.mobile}.`
      : isPickup
        ? `The Pickup message and order PDF for ${BILL_NUMBER_LABEL} ${bill?.order_no} will be sent to ${bill?.mobile} on WhatsApp.`
        : `${BILL_NUMBER_LABEL} ${bill?.order_no} will be generated and sent to ${bill?.mobile} on WhatsApp.`;

  const isDisabled = !statusAllowsResend || resendMutation.isPending;

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={handleClick}
          disabled={isDisabled}
          title={disabledReason || label}
          aria-label={label}
          className="hover:bg-accent rounded-full size-8 flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none"
        >
          {resendMutation.isPending ? (
            <Spinner className="size-4" />
          ) : (
            <Send size={16} className="text-emerald-500" />
          )}
        </button>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleClick}
          disabled={isDisabled}
          title={disabledReason || label}
          className={className}
        >
          {resendMutation.isPending ? (
            <Spinner className="size-4 mr-2" />
          ) : (
            <Send size={14} className="mr-2 text-emerald-500" />
          )}
          {label}
        </Button>
      )}

      <AlertDialog
        open={dialog === "confirm"}
        onOpenChange={(open) => !open && !resendMutation.isPending && setDialog(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{label}?</AlertDialogTitle>
            <AlertDialogDescription>{confirmDescription}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={resendMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirm} disabled={resendMutation.isPending}>
              {resendMutation.isPending ? "Queueing..." : "Send"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <WhatsAppServiceDisabledDialog
        open={dialog === "disabled"}
        onClose={() => setDialog(null)}
        action={disabledServiceAction}
      />
    </>
  );
};

export default WhatsAppResendAction;
