import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import ProductsTable from "./components/ProductsTable";
import ProductBarcodePrintDialog from "./components/ProductBarcodePrintDialog";
import ProductBarcodeA4PrintDialog from "./components/ProductBarcodeA4PrintDialog";
import BreadCrum from "@/components/breadcrum/BreadCrum";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { EMPTY_LINES_BARCODE, EMPTY_LINES_LABEL } from "@/lib/emptyLinesBarcode";
import { getActiveProductsInDisplayOrder } from "@/services/products";
import { Plus, Printer } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLocalStorage } from "@uidotdev/usehooks";
import { toast } from "react-toastify";
import { printProductBarcodeA4Sheet } from "./printProductBarcodeA4Sheet";

const Products = () => {
  const navigate = useNavigate();
  const [printProduct, setPrintProduct] = useState(null);
  const [isA4DialogOpen, setIsA4DialogOpen] = useState(false);
  const [activeCollection] = useLocalStorage("activeCollection", null);
  const [isListLoading, setIsListLoading] = useState(true);
  const [isPrintingAllBarcodes, setIsPrintingAllBarcodes] = useState(false);
  const { data: collectionsOptions } = useQuery({
    queryKey: ["collectionsOptions"],
    queryFn: async () => [],
    enabled: false,
  });

  const activeCollectionName =
    (Array.isArray(collectionsOptions)
      ? collectionsOptions.find((c) => c?.value === activeCollection)?.label
      : "") ?? "";

  const handleListLoadingChange = useCallback((loading) => {
    setIsListLoading(Boolean(loading));
  }, []);

  const handlePrintAllBarcodes = async (layout) => {
    if (!activeCollection || isListLoading || isPrintingAllBarcodes) {
      return;
    }
    setIsPrintingAllBarcodes(true);
    try {
      const res = await getActiveProductsInDisplayOrder({ activeCollection });
      const withBarcode = (res.data?.products ?? []).filter((row) => row?.barcode);
      if (!withBarcode.length) {
        toast.info("No active products with a barcode to print.");
        return;
      }
      printProductBarcodeA4Sheet({
        products: withBarcode,
        collectionName: activeCollectionName,
        layout,
      });
      setIsA4DialogOpen(false);
    } catch (error) {
      toast.error(error?.message || "Could not load products for printing.");
    } finally {
      setIsPrintingAllBarcodes(false);
    }
  };

  return (
    <div className="">
      <div className="flex items-center justify-between px-5 border-b border-border py-3 mb-3">
        <div className="text-xl text-foreground font-semibold">
          <BreadCrum
            path={[
              { path: "/", label: "Dashboard" },
              { path: "/products", label: "Products" },
            ]}
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            disabled={!activeCollection || isListLoading || isPrintingAllBarcodes}
            onClick={() => setIsA4DialogOpen(true)}
          >
            {isPrintingAllBarcodes ? (
              <Spinner className="size-4" />
            ) : (
              <Printer className="size-4" />
            )}
            <span>Print all barcodes</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() =>
              setPrintProduct({
                product_name: EMPTY_LINES_LABEL,
                barcode: EMPTY_LINES_BARCODE,
              })
            }
          >
            <Printer className="size-4" />
            <span>Print empty lines barcode</span>
          </Button>
          <Button
            variant="indigo"
            size="sm"
            onClick={() => navigate("/products/new")}
          >
            <Plus className="size-4" />
            <div className="">New Product</div>
          </Button>
        </div>
      </div>
      <ProductsTable
        onPrintBarcode={setPrintProduct}
        onListLoadingChange={handleListLoadingChange}
      />
      <ProductBarcodePrintDialog
        product={printProduct}
        onClose={() => setPrintProduct(null)}
      />
      <ProductBarcodeA4PrintDialog
        open={isA4DialogOpen}
        collectionName={activeCollectionName}
        isPrinting={isPrintingAllBarcodes}
        onPrint={handlePrintAllBarcodes}
        onClose={() => setIsA4DialogOpen(false)}
      />
    </div>
  );
};

export default Products;
