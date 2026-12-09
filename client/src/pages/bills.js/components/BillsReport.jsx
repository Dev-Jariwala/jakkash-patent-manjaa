import ExportPDF from "@/components/bill-pdf/ExportPDF";
import TypeWritterLoader from "@/components/loaders/typewritter/TypeWritterLoader";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getOrderReport, markOrderReportReadyForPickup } from "@/services/orders";
import { filterOrderReportPdfRows } from "@jakkash/order-report/filterOrderReportRows.js";
import { PDFViewer } from "@react-pdf/renderer";
import { useMutation } from "@tanstack/react-query";
import { useLocalStorage } from "@uidotdev/usehooks";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { BILL_NUMBER_LABEL } from "@jakkash/bill-pdf";
import OrderReportMarkReadyModal from "./OrderReportMarkReadyModal";

const headers = [
    { label: `${BILL_NUMBER_LABEL}.`, key: "order_no" },
    { label: "Name", key: "name" },
    { label: "Total Firki", key: "total_firki" },
];

const BillsReport = () => {
    const { orderType } = useParams();
    const [activeCollection] = useLocalStorage("activeCollection");
    const [fromBillNo, setFromBillNo] = useState("");
    const [toBillNo, setToBillNo] = useState("");
    const [fetchedSpan, setFetchedSpan] = useState(null);
    const [spanHadOrders, setSpanHadOrders] = useState(false);
    const [showReadyForPickup, setShowReadyForPickup] = useState(false);
    const [showDelivered, setShowDelivered] = useState(false);
    const [markReadyModalOrders, setMarkReadyModalOrders] = useState(null);
    const pendingSpanMergeRef = useRef(null);
    const closingMarkModalFromUiRef = useRef(false);

    const { mutate: fetchReport, isPending: isReportLoading, error: reportError } = useMutation({
        mutationFn: async () => {
            const res = await getOrderReport({
                collection_id: activeCollection,
                order_type: orderType,
                fromBillNo,
                toBillNo
            });
            return res.data?.orders || [];
        },
        onSuccess: (data) => {
            setFetchedSpan(data);
            setSpanHadOrders(data.length > 0);
            setShowReadyForPickup(false);
            setShowDelivered(false);
        },
        onError: () => {
            setFetchedSpan(null);
            setSpanHadOrders(false);
        },
    });

    const pdfRows = useMemo(() => {
        if (!fetchedSpan) {
            return [];
        }
        return filterOrderReportPdfRows(fetchedSpan, {
            showReadyForPickup,
            showDelivered,
        });
    }, [fetchedSpan, showReadyForPickup, showDelivered]);

    const applyPendingSpanMerge = useCallback(() => {
        const updatedById = pendingSpanMergeRef.current;
        if (!updatedById) {
            return;
        }
        setFetchedSpan((current) => {
            if (!current) {
                return current;
            }
            return current.map((order) => updatedById.get(order.order_id) || order);
        });
        pendingSpanMergeRef.current = null;
    }, []);

    const closeMarkReadyModal = useCallback(() => {
        applyPendingSpanMerge();
        setMarkReadyModalOrders(null);
    }, [applyPendingSpanMerge]);

    const dismissMarkReadyModal = useCallback(() => {
        if (window.history.state?.orderReportMarkModal) {
            closingMarkModalFromUiRef.current = true;
            window.history.back();
            return;
        }
        closeMarkReadyModal();
    }, [closeMarkReadyModal]);

    useEffect(() => {
        if (markReadyModalOrders === null) {
            return undefined;
        }

        window.history.pushState({ orderReportMarkModal: true }, "");

        const handlePopState = () => {
            if (closingMarkModalFromUiRef.current) {
                closingMarkModalFromUiRef.current = false;
            }
            closeMarkReadyModal();
        };

        window.addEventListener("popstate", handlePopState);
        return () => {
            window.removeEventListener("popstate", handlePopState);
        };
    }, [markReadyModalOrders, closeMarkReadyModal]);

    const { mutate: markReportReady, isPending: isMarkReadyPending } = useMutation({
        mutationFn: ({ collection_id, order_type, order_ids }) =>
            markOrderReportReadyForPickup({ collection_id, order_type, order_ids }),
        onSuccess: (response, variables) => {
            const updated = response?.data?.orders || [];
            pendingSpanMergeRef.current = new Map(
                updated.map((order) => [order.order_id, order])
            );

            const spanById = new Map(
                (variables?.spanSnapshot || []).map((order) => [order.order_id, order])
            );
            const updatedById = new Map(
                updated.map((order) => [order.order_id, order])
            );
            const pdfById = new Map(
                (variables?.pdfRows || []).map((order) => [order.order_id, order])
            );
            const modalOrders = (response?.data?.results || []).map((row) => {
                const fromSpan = spanById.get(row.order_id) || {};
                const fromPdf = pdfById.get(row.order_id) || {};
                const fromUpdated = updatedById.get(row.order_id) || {};
                return {
                    ...fromSpan,
                    ...fromPdf,
                    ...fromUpdated,
                    order_id: row.order_id,
                    order_no:
                        row.order_no ??
                        fromUpdated.order_no ??
                        fromPdf.order_no ??
                        fromSpan.order_no,
                    name:
                        row.name ?? fromUpdated.name ?? fromPdf.name ?? fromSpan.name,
                };
            });
            setMarkReadyModalOrders(modalOrders);
        },
        onError: (error) => {
            toast.error(
                error?.response?.data?.message ||
                    error?.message ||
                    "An error occurred while marking orders ready for pickup."
            );
        },
    });

    const handleGenerateReport = () => {
        if (!activeCollection || !orderType || !fromBillNo || !toBillNo) {
            toast.error("Please provide all required inputs.");
            return;
        }
        if (!/^\d+$/.test(fromBillNo) || !/^\d+$/.test(toBillNo)) {
            toast.error("Order numbers must be whole numbers.");
            return;
        }
        fetchReport();
    };

    useEffect(() => {
        if (reportError) {
            toast.error(reportError?.response?.data?.message || reportError?.message || "An error occurred while fetching the order report.");
        }
    }, [reportError])

    const showPdfArea = spanHadOrders && fetchedSpan !== null;
    const canMarkReportReady = pdfRows.length > 0 && !isMarkReadyPending;
    const pdfViewerKey = useMemo(
        () => pdfRows.map((row) => row.order_id).join(",") || "empty",
        [pdfRows]
    );

    const handleMarkReportReadyForPickup = () => {
        if (!activeCollection || !orderType || pdfRows.length === 0) {
            return;
        }
        markReportReady({
            collection_id: activeCollection,
            order_type: orderType,
            order_ids: pdfRows.map((row) => row.order_id),
            pdfRows,
            spanSnapshot: fetchedSpan,
        });
    };

    return (
        <div className="w-full flex flex-col items-center">
            <div className="flex flex-col items-stretch space-y-4 w-[50%] my-5">
                <div className="flex items-center space-x-5">
                    <div className="space-y-2">
                        <Input
                            value={fromBillNo}
                            placeholder={`From ${BILL_NUMBER_LABEL}`}
                            onChange={(e) => setFromBillNo(e.target.value.replace(/\D/g, ""))}
                        />
                    </div>
                    <div className="space-y-2">
                        <Input
                            value={toBillNo}
                            inputMode="numeric"
                            placeholder={`To ${BILL_NUMBER_LABEL}`}
                            onChange={(e) => setToBillNo(e.target.value.replace(/\D/g, ""))}
                        />
                    </div>
                    <Button onClick={handleGenerateReport}>
                        {isReportLoading ? "Generating..." : "Generate Report"}
                    </Button>
                    {showPdfArea && (
                        <Button
                            variant="secondary"
                            disabled={!canMarkReportReady}
                            onClick={handleMarkReportReadyForPickup}
                        >
                            {isMarkReadyPending ? "Marking..." : "Mark ready for pickup"}
                        </Button>
                    )}
                </div>
                {showPdfArea && (
                    <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:space-x-6 sm:space-y-0">
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="show-ready-for-pickup"
                                checked={showReadyForPickup}
                                onCheckedChange={(checked) => setShowReadyForPickup(checked === true)}
                            />
                            <Label htmlFor="show-ready-for-pickup">Show ready for pickup</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="show-delivered"
                                checked={showDelivered}
                                onCheckedChange={(checked) => setShowDelivered(checked === true)}
                            />
                            <Label htmlFor="show-delivered">Show Delivered</Label>
                        </div>
                    </div>
                )}
            </div>
            {isReportLoading ?
                <div className="flex items-center justify-between h-64">
                    <TypeWritterLoader />
                </div>
                : <>
                    {showPdfArea && (
                        <PDFViewer key={pdfViewerKey} width="100%" height="550">
                            <ExportPDF
                                exportData={pdfRows}
                                headers={headers}
                                title={`${orderType === "retail" ? "Retail" : "Wholesale"} Report`}
                            />
                        </PDFViewer>
                    )}
                </>}
            <OrderReportMarkReadyModal
                open={markReadyModalOrders !== null}
                collectionId={activeCollection}
                orders={markReadyModalOrders || []}
                onClose={dismissMarkReadyModal}
            />
        </div>
    );
};

export default BillsReport;