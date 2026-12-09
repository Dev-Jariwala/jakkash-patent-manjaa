import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/tremor-dialog";
import { formatOrderReportMarkOutcome } from "@jakkash/order-report/decideOrderReportMarkReadyForPickup.js";
import { X } from "lucide-react";

const OrderReportMarkReadyModal = ({ open, rows, onClose }) => {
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
                <th className="pb-2 font-medium">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {(rows || []).map((row) => (
                <tr key={row.order_id} className="border-b last:border-0">
                  <td className="py-2 pr-4 align-top">{row.order_no}</td>
                  <td className="py-2 pr-4 align-top">{row.name}</td>
                  <td className="py-2 align-top">
                    {formatOrderReportMarkOutcome(row.outcome)}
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