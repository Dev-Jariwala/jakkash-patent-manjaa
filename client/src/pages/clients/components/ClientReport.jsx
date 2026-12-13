import { getWholeSaleOrdersByMobile } from '@/services/orders';
import { PDFViewer } from '@react-pdf/renderer';
import { useQuery } from '@tanstack/react-query';
import { useLocalStorage } from '@uidotdev/usehooks'
import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import ClientReportPDF from './ClientReportPDF';
import TypeWritterLoader from '@/components/loaders/typewritter/TypeWritterLoader';

const ClientReport = () => {
    const [activeCollection] = useLocalStorage("activeCollection");
    const [searchParams] = useSearchParams();
    const mobile = searchParams.get('mobile');
    const [showBillTax, setShowBillTax] = useState(false);

    const { data: billData, isLoading: isBillDataLoading, error: billDataError } = useQuery({
        queryKey: ['ordersDataReport', { mobile, collection_id: activeCollection }],
        queryFn: async () => {
            const response = await getWholeSaleOrdersByMobile({ mobile, collection_id: activeCollection });
            return response.data || {};
        }
    });
    useEffect(() => {
        if (billDataError) {
            toast.error(billDataError?.message || "Error getting orders");
        }
    }, [billDataError]);
    return (
        <div className="my-3 h-full w-full flex flex-col">
            <label className="flex justify-center items-center gap-2 pb-2 text-sm">
                <input
                    type="checkbox"
                    checked={showBillTax}
                    onChange={(event) => setShowBillTax(event.target.checked)}
                />
                Show bill tax
            </label>
            <div className="flex flex-1 justify-center items-center min-h-0">
            {isBillDataLoading ? <div className="flex items-center justify-between h-64">
                <TypeWritterLoader />
            </div>
                :
                <PDFViewer width="100%" height="100%">
                    <ClientReportPDF
                        client={billData || { name: "", address: "", mobile: "", orders: [] }}
                        showBillTax={showBillTax}
                    />
                </PDFViewer>}
            </div>
        </div>
    )
}

export default ClientReport