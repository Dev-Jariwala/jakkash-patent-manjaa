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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  barcodesPerStickerOrNull,
  computeDieCutPitchMm,
  DEFAULT_DIE_CUT_BARCODES_PER_STICKER,
  DEFAULT_DIE_CUT_GAP_MM,
  DEFAULT_DIE_CUT_STICKER_HEIGHT_MM,
  DEFAULT_DIE_CUT_STICKER_WIDTH_MM,
  DEFAULT_DIE_CUT_TOP_OFFSET_MM,
  DEFAULT_PRINTER_PROFILE,
  DEFAULT_STICKER_HEIGHT_MM,
  MAX_DIE_CUT_GAP_MM,
  MAX_DIE_CUT_STICKER_WIDTH_MM,
  MAX_DIE_CUT_TOP_OFFSET_MM,
  MAX_STICKER_HEIGHT_MM,
  MIN_DIE_CUT_GAP_MM,
  MIN_DIE_CUT_STICKER_WIDTH_MM,
  MIN_DIE_CUT_TOP_OFFSET_MM,
  MIN_STICKER_HEIGHT_MM,
  PRINTER_PROFILES,
  printProductBarcodeSticker,
  stickerCountOrNull,
  stickerGapOrNull,
  stickerHeightOrNull,
  stickerTopOffsetOrNull,
  stickerWidthOrNull,
} from "../printProductBarcodeSticker";

const PRINT_SETTINGS_STORAGE_KEY = "productBarcodePrintSettings";

const DEFAULT_STORED_PRINT_SETTINGS = {
  printerProfile: DEFAULT_PRINTER_PROFILE,
  stickerHeightMm: DEFAULT_STICKER_HEIGHT_MM,
  layout: "1-up",
  dieCutStickerWidthMm: DEFAULT_DIE_CUT_STICKER_WIDTH_MM,
  dieCutStickerHeightMm: DEFAULT_DIE_CUT_STICKER_HEIGHT_MM,
  dieCutGapMm: DEFAULT_DIE_CUT_GAP_MM,
  dieCutTopOffsetMm: DEFAULT_DIE_CUT_TOP_OFFSET_MM,
  dieCutBarcodesPerSticker: DEFAULT_DIE_CUT_BARCODES_PER_STICKER,
};

function normalizeStoredPrintSettings(raw) {
  const profile = PRINTER_PROFILES[raw?.printerProfile] ?? PRINTER_PROFILES[DEFAULT_PRINTER_PROFILE];
  const heightMm = stickerHeightOrNull(raw?.stickerHeightMm) ?? DEFAULT_STICKER_HEIGHT_MM;
  const layout = profile.supportsTwoUp && raw?.layout === "2-up" ? "2-up" : "1-up";
  const dieCutStickerWidthMm =
    stickerWidthOrNull(raw?.dieCutStickerWidthMm) ?? DEFAULT_DIE_CUT_STICKER_WIDTH_MM;
  const dieCutStickerHeightMm =
    stickerHeightOrNull(raw?.dieCutStickerHeightMm) ?? DEFAULT_DIE_CUT_STICKER_HEIGHT_MM;
  const dieCutGapMm = stickerGapOrNull(raw?.dieCutGapMm) ?? DEFAULT_DIE_CUT_GAP_MM;
  const dieCutTopOffsetMm =
    stickerTopOffsetOrNull(raw?.dieCutTopOffsetMm) ?? DEFAULT_DIE_CUT_TOP_OFFSET_MM;
  const dieCutBarcodesPerSticker =
    barcodesPerStickerOrNull(raw?.dieCutBarcodesPerSticker) ?? DEFAULT_DIE_CUT_BARCODES_PER_STICKER;

  return {
    printerProfile: profile.id,
    stickerHeightMm: heightMm,
    layout,
    dieCutStickerWidthMm,
    dieCutStickerHeightMm,
    dieCutGapMm,
    dieCutTopOffsetMm,
    dieCutBarcodesPerSticker,
  };
}

const ProductBarcodePrintDialog = ({ product, onClose }) => {
  const [storedSettings, setStoredSettings] = useLocalStorage(
    PRINT_SETTINGS_STORAGE_KEY,
    DEFAULT_STORED_PRINT_SETTINGS
  );
  const normalizedSettings = normalizeStoredPrintSettings(storedSettings);

  const [count, setCount] = useState("1");
  const [printerProfile, setPrinterProfile] = useState(normalizedSettings.printerProfile);
  const [stickerHeight, setStickerHeight] = useState(String(normalizedSettings.stickerHeightMm));
  const [layout, setLayout] = useState(normalizedSettings.layout);
  const [dieCutWidth, setDieCutWidth] = useState(String(normalizedSettings.dieCutStickerWidthMm));
  const [dieCutHeight, setDieCutHeight] = useState(String(normalizedSettings.dieCutStickerHeightMm));
  const [dieCutGap, setDieCutGap] = useState(String(normalizedSettings.dieCutGapMm));
  const [dieCutTopOffset, setDieCutTopOffset] = useState(
    String(normalizedSettings.dieCutTopOffsetMm)
  );
  const [barcodesPerSticker, setBarcodesPerSticker] = useState(
    String(normalizedSettings.dieCutBarcodesPerSticker)
  );
  const [dialogContainer, setDialogContainer] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!product) {
      return;
    }
    const next = normalizeStoredPrintSettings(storedSettings);
    setCount("1");
    setPrinterProfile(next.printerProfile);
    setStickerHeight(String(next.stickerHeightMm));
    setLayout(next.layout);
    setDieCutWidth(String(next.dieCutStickerWidthMm));
    setDieCutHeight(String(next.dieCutStickerHeightMm));
    setDieCutGap(String(next.dieCutGapMm));
    setDieCutTopOffset(String(next.dieCutTopOffsetMm));
    setBarcodesPerSticker(String(next.dieCutBarcodesPerSticker));
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product]);

  const activeProfile = PRINTER_PROFILES[printerProfile] ?? PRINTER_PROFILES[DEFAULT_PRINTER_PROFILE];
  const isDieCut = Boolean(activeProfile.isDieCutStickerRoll);
  const effectiveLayout = activeProfile.supportsTwoUp ? layout : "1-up";
  const resolvedHeightForHint = stickerHeightOrNull(stickerHeight) ?? DEFAULT_STICKER_HEIGHT_MM;

  const resolvedDieCutHeight =
    stickerHeightOrNull(dieCutHeight) ?? DEFAULT_DIE_CUT_STICKER_HEIGHT_MM;
  const resolvedDieCutGap = stickerGapOrNull(dieCutGap) ?? DEFAULT_DIE_CUT_GAP_MM;
  const resolvedPitchMm = computeDieCutPitchMm(resolvedDieCutHeight, resolvedDieCutGap);
  const resolvedBarcodesPerSticker =
    barcodesPerStickerOrNull(barcodesPerSticker) ?? DEFAULT_DIE_CUT_BARCODES_PER_STICKER;
  const parsedCount = stickerCountOrNull(count);
  const totalBarcodes = parsedCount != null ? parsedCount * resolvedBarcodesPerSticker : null;

  const persistSettings = (patch) => {
    const merged = normalizeStoredPrintSettings({
      printerProfile,
      stickerHeightMm: stickerHeight,
      layout,
      dieCutStickerWidthMm: dieCutWidth,
      dieCutStickerHeightMm: dieCutHeight,
      dieCutGapMm: dieCutGap,
      dieCutTopOffsetMm: dieCutTopOffset,
      dieCutBarcodesPerSticker: barcodesPerSticker,
      ...patch,
    });
    setStoredSettings(merged);
  };

  const onPrinterProfileChange = (nextProfileId) => {
    const nextProfile = PRINTER_PROFILES[nextProfileId] ?? PRINTER_PROFILES[DEFAULT_PRINTER_PROFILE];
    const nextLayout = nextProfile.supportsTwoUp ? layout : "1-up";
    setPrinterProfile(nextProfile.id);
    setLayout(nextLayout);
    setError("");
    persistSettings({ printerProfile: nextProfile.id, layout: nextLayout });
  };

  const onLayoutChange = (nextLayout) => {
    if (!activeProfile.supportsTwoUp && nextLayout === "2-up") {
      return;
    }
    setLayout(nextLayout);
    setError("");
    persistSettings({ layout: nextLayout });
  };

  const onHeightChange = (event) => {
    const nextValue = event.target.value;
    setStickerHeight(nextValue);
    setError("");
    const parsed = stickerHeightOrNull(nextValue);
    if (parsed != null) {
      persistSettings({ stickerHeightMm: parsed });
    }
  };

  const onDieCutFieldChange = (setter, parser, settingKey) => (event) => {
    const nextValue = event.target.value;
    setter(nextValue);
    setError("");
    const parsed = parser(nextValue);
    if (parsed != null) {
      persistSettings({ [settingKey]: parsed });
    }
  };

  const onBarcodesPerStickerChange = (nextValue) => {
    const parsed = barcodesPerStickerOrNull(nextValue);
    if (parsed == null) {
      return;
    }
    setBarcodesPerSticker(String(parsed));
    setError("");
    persistSettings({ dieCutBarcodesPerSticker: parsed });
  };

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

    if (isDieCut) {
      const parsedWidth = stickerWidthOrNull(dieCutWidth);
      if (parsedWidth == null) {
        setError(
          `Enter a sticker width between ${MIN_DIE_CUT_STICKER_WIDTH_MM} and ${MAX_DIE_CUT_STICKER_WIDTH_MM} mm.`
        );
        return;
      }
      const parsedDieCutHeight = stickerHeightOrNull(dieCutHeight);
      if (parsedDieCutHeight == null) {
        setError(
          `Enter a sticker height between ${MIN_STICKER_HEIGHT_MM} and ${MAX_STICKER_HEIGHT_MM} mm.`
        );
        return;
      }
      const parsedGap = stickerGapOrNull(dieCutGap);
      if (parsedGap == null) {
        setError(
          `Enter a gap between ${MIN_DIE_CUT_GAP_MM} and ${MAX_DIE_CUT_GAP_MM} mm.`
        );
        return;
      }
      const parsedTopOffset = stickerTopOffsetOrNull(dieCutTopOffset);
      if (parsedTopOffset == null) {
        setError(
          `Enter a top offset between ${MIN_DIE_CUT_TOP_OFFSET_MM} and ${MAX_DIE_CUT_TOP_OFFSET_MM} mm.`
        );
        return;
      }
      const parsedPerSticker = barcodesPerStickerOrNull(barcodesPerSticker);
      if (parsedPerSticker == null) {
        setError("Choose 1 or 2 barcodes per sticker.");
        return;
      }

      setError("");
      persistSettings({
        printerProfile: activeProfile.id,
        dieCutStickerWidthMm: parsedWidth,
        dieCutStickerHeightMm: parsedDieCutHeight,
        dieCutGapMm: parsedGap,
        dieCutTopOffsetMm: parsedTopOffset,
        dieCutBarcodesPerSticker: parsedPerSticker,
      });
      printProductBarcodeSticker({
        barcode: product.barcode,
        productName: product.product_name,
        count: stickerCount,
        printerProfile: activeProfile.id,
        stickerWidthMm: parsedWidth,
        stickerHeightMm: parsedDieCutHeight,
        gapMm: parsedGap,
        topOffsetMm: parsedTopOffset,
        barcodesPerSticker: parsedPerSticker,
      });
      return;
    }

    const parsedHeight = stickerHeightOrNull(stickerHeight);
    if (parsedHeight == null) {
      setError(
        `Enter a sticker height between ${MIN_STICKER_HEIGHT_MM} and ${MAX_STICKER_HEIGHT_MM} mm.`
      );
      return;
    }
    setError("");
    persistSettings({
      printerProfile: activeProfile.id,
      stickerHeightMm: parsedHeight,
      layout: effectiveLayout,
    });
    printProductBarcodeSticker({
      barcode: product.barcode,
      productName: product.product_name,
      count: stickerCount,
      layout: effectiveLayout,
      printerProfile: activeProfile.id,
      stickerHeightMm: parsedHeight,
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
      <DialogContent ref={setDialogContainer} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Print barcode</DialogTitle>
          {product?.barcode ? (
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{product.product_name}</span>
              {" · "}
              <span className="font-mono tracking-wide">{product.barcode}</span>
            </p>
          ) : null}
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="product-barcode-printer">Printer profile</Label>
            <Select value={activeProfile.id} onValueChange={onPrinterProfileChange}>
              <SelectTrigger id="product-barcode-printer" aria-label="Printer profile">
                <SelectValue />
              </SelectTrigger>
              <SelectContent container={dialogContainer}>
                {Object.values(PRINTER_PROFILES).map((profile) => (
                  <SelectItem key={profile.id} value={profile.id}>
                    {profile.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isDieCut ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="product-barcode-count">Count (stickers)</Label>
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
                  <Label htmlFor="product-barcode-top-offset">Top offset (mm)</Label>
                  <Input
                    id="product-barcode-top-offset"
                    inputMode="decimal"
                    value={dieCutTopOffset}
                    onChange={onDieCutFieldChange(
                      setDieCutTopOffset,
                      stickerTopOffsetOrNull,
                      "dieCutTopOffsetMm"
                    )}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="product-barcode-width">Sticker width (mm)</Label>
                  <Input
                    id="product-barcode-width"
                    inputMode="decimal"
                    value={dieCutWidth}
                    onChange={onDieCutFieldChange(
                      setDieCutWidth,
                      stickerWidthOrNull,
                      "dieCutStickerWidthMm"
                    )}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="product-barcode-height">Sticker height (mm)</Label>
                  <Input
                    id="product-barcode-height"
                    inputMode="decimal"
                    value={dieCutHeight}
                    onChange={onDieCutFieldChange(
                      setDieCutHeight,
                      stickerHeightOrNull,
                      "dieCutStickerHeightMm"
                    )}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="product-barcode-gap">Gap (mm)</Label>
                  <Input
                    id="product-barcode-gap"
                    inputMode="decimal"
                    value={dieCutGap}
                    onChange={onDieCutFieldChange(
                      setDieCutGap,
                      stickerGapOrNull,
                      "dieCutGapMm"
                    )}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                <span>
                  Pitch (height + gap): <strong className="text-foreground">{resolvedPitchMm} mm</strong>
                </span>
                <span>
                  Total barcodes:{" "}
                  <strong className="text-foreground">
                    {totalBarcodes != null
                      ? `${totalBarcodes} (${parsedCount} × ${resolvedBarcodesPerSticker})`
                      : "—"}
                  </strong>
                </span>
              </div>
              <div className="space-y-2">
                <Label>Barcodes per sticker</Label>
                <RadioGroup
                  value={barcodesPerSticker}
                  onValueChange={onBarcodesPerStickerChange}
                  className="flex items-center gap-6"
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem id="product-barcode-per-sticker-2" value="2" />
                    <Label htmlFor="product-barcode-per-sticker-2">2 per sticker</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem id="product-barcode-per-sticker-1" value="1" />
                    <Label htmlFor="product-barcode-per-sticker-1">1 per sticker</Label>
                  </div>
                </RadioGroup>
              </div>
              <p className="text-xs text-muted-foreground">
                Set driver custom paper size to 80 x {resolvedPitchMm} mm, Portrait, cut per page,
                browser scale 100%, margins none. Align the roll so a gap is at the cutter before
                printing.
              </p>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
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
                  <Label htmlFor="product-barcode-height">Sticker height (mm)</Label>
                  <Input
                    id="product-barcode-height"
                    inputMode="decimal"
                    value={stickerHeight}
                    onChange={onHeightChange}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Layout</Label>
                <RadioGroup
                  value={effectiveLayout}
                  onValueChange={onLayoutChange}
                  className="grid gap-2"
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem id="product-barcode-layout-1" value="1-up" />
                    <Label htmlFor="product-barcode-layout-1">
                      1-up ({activeProfile.stickerWidthMm} × {resolvedHeightForHint} mm
                      {activeProfile.isReceiptRoll
                        ? ` centered on ${activeProfile.pageWidthMm} mm roll`
                        : ""}
                      )
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem
                      id="product-barcode-layout-2"
                      value="2-up"
                      disabled={!activeProfile.supportsTwoUp}
                    />
                    <Label
                      htmlFor="product-barcode-layout-2"
                      className={!activeProfile.supportsTwoUp ? "text-muted-foreground" : ""}
                    >
                      2-up (102 × {resolvedHeightForHint} mm)
                    </Label>
                  </div>
                </RadioGroup>
                {!activeProfile.supportsTwoUp ? (
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    2-up (102 mm wide) requires a 4-inch label printer and does not fit on a{" "}
                    {activeProfile.pageWidthMm} mm receipt roll.
                  </p>
                ) : null}
              </div>
              {activeProfile.isReceiptRoll ? (
                <p className="text-xs text-muted-foreground">
                  Driver setup: set Orientation to Portrait, custom paper size to{" "}
                  {activeProfile.pageWidthMm} × {resolvedHeightForHint} mm, per-page auto-cut in
                  driver preferences, and browser scale to Actual size (100%).
                </p>
              ) : null}
            </>
          )}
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
