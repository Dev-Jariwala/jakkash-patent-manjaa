import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  printProductBarcodeSticker,
  stickerCountOrNull,
} from "../printProductBarcodeSticker";

const ProductBarcodePrintDialog = ({ product, onClose }) => {
  const [count, setCount] = useState("1");
  const [layout, setLayout] = useState("1-up");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!product) {
      return;
    }
    setCount("1");
    setLayout("1-up");
    setError("");
  }, [product]);

  const onPrint = () => {
    const stickerCount = stickerCountOrNull(count);
    if (stickerCount == null) {
      setError("Enter a whole number of at least 1.");
      return;
    }
    if (!product?.barcode) {
      setError("This product has no barcode.");
      return;
    }
    setError("");
    printProductBarcodeSticker({
      barcode: product.barcode,
      productName: product.product_name,
      count: stickerCount,
      layout,
    });
  };

  return (
    <Dialog
      open={Boolean(product)}
      onOpenChange={(next) => {
        if (!next) {
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Print barcode</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="product-barcode-count">Count</Label>
            <Input
              id="product-barcode-count"
              inputMode="numeric"
              value={count}
              onChange={(event) => {
                setCount(event.target.value);
                setError("");
              }}
            />
          </div>
          <div className="space-y-2">
            <Label>Layout</Label>
            <RadioGroup value={layout} onValueChange={setLayout} className="grid gap-2">
              <div className="flex items-center gap-2">
                <RadioGroupItem id="product-barcode-layout-1" value="1-up" />
                <Label htmlFor="product-barcode-layout-1">1-up</Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem id="product-barcode-layout-2" value="2-up" />
                <Label htmlFor="product-barcode-layout-2">2-up</Label>
              </div>
            </RadioGroup>
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={onPrint}>
            Print
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ProductBarcodePrintDialog;
