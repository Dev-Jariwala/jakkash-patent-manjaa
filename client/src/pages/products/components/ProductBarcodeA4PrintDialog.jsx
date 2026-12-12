/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import { useLocalStorage } from "@uidotdev/usehooks";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
  A4_SHEET_LAYOUTS,
  DEFAULT_A4_SHEET_LAYOUT,
  normalizeA4SheetLayout,
} from "../printProductBarcodeA4Sheet";

const A4_LAYOUT_STORAGE_KEY = "productBarcodeA4Layout";

const ProductBarcodeA4PrintDialog = ({
  open,
  collectionName = "",
  isPrinting = false,
  onPrint,
  onClose,
}) => {
  const [storedLayout, setStoredLayout] = useLocalStorage(
    A4_LAYOUT_STORAGE_KEY,
    DEFAULT_A4_SHEET_LAYOUT
  );
  const [layout, setLayout] = useState(() => normalizeA4SheetLayout(storedLayout));
  const [dialogContainer, setDialogContainer] = useState(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    setLayout(normalizeA4SheetLayout(storedLayout));
  }, [open, storedLayout]);

  const activeLayout = A4_SHEET_LAYOUTS[normalizeA4SheetLayout(layout)];

  const handleLayoutChange = (nextLayout) => {
    const normalized = normalizeA4SheetLayout(nextLayout);
    setLayout(normalized);
    setStoredLayout(normalized);
  };

  return (
    <Dialog
      open={Boolean(open)}
      onOpenChange={(next) => {
        if (!next && !isPrinting) {
          onClose();
        }
      }}
    >
      <DialogContent ref={setDialogContainer} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Print all barcodes (A4)</DialogTitle>
          {collectionName ? (
            <p className="text-sm text-muted-foreground">
              Collection: <span className="font-medium text-foreground">{collectionName}</span>
            </p>
          ) : null}
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="product-barcode-a4-layout">Sheet layout</Label>
            <Select value={activeLayout.id} onValueChange={handleLayoutChange}>
              <SelectTrigger id="product-barcode-a4-layout" aria-label="Sheet layout">
                <SelectValue />
              </SelectTrigger>
              <SelectContent container={dialogContainer}>
                {Object.values(A4_SHEET_LAYOUTS).map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground space-y-1">
            <p className="text-foreground font-medium">{activeLayout.description}</p>
            <p>
              Paper: A4 {activeLayout.orientation === "landscape" ? "Landscape (297 × 210 mm)" : "Portrait (210 × 297 mm)"} · Scale 100%
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={isPrinting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isPrinting}
            onClick={() => onPrint(activeLayout.id)}
          >
            {isPrinting ? <Spinner className="mr-2 size-4" /> : null}
            Print
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ProductBarcodeA4PrintDialog;
