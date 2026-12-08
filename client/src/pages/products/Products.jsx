import { useState } from "react";
import ProductsTable from "./components/ProductsTable";
import ProductBarcodePrintDialog from "./components/ProductBarcodePrintDialog";
import BreadCrum from "@/components/breadcrum/BreadCrum";
import { Button } from "@/components/ui/button";
import { EMPTY_LINES_BARCODE, EMPTY_LINES_LABEL } from "@/lib/emptyLinesBarcode";
import { Plus, Printer } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Products = () => {
  const navigate = useNavigate();
  const [printProduct, setPrintProduct] = useState(null);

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
      <ProductsTable onPrintBarcode={setPrintProduct} />
      <ProductBarcodePrintDialog
        product={printProduct}
        onClose={() => setPrintProduct(null)}
      />
    </div>
  );
};

export default Products;
