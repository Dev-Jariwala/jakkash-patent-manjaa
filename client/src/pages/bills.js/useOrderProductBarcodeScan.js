import { useEffect, useRef } from "react";
import { toast } from "react-toastify";

import { isEmptyLinesBarcode } from "@/lib/emptyLinesBarcode";
import { EDIT_LOCK_REASON } from "@/lib/whatsappDelivery";

const PRODUCT_BARCODE_PATTERN = /^[0-9A-HJ-KMNP-TV-Z]{8}$/;
const ORDER_QR_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const RESET_GAP_MS = 120;
const MIN_GUN_BURST_LENGTH = 2;
const SWALLOW_FOLLOWING_ENTER_MS = 400;
const MISS_MESSAGE = "That product is not on this order.";
const DEBUG_STORAGE_KEY = "debugOrderBarcodeScan";

function isBarcodeScanDebugEnabled() {
    if (import.meta?.env?.VITE_DEBUG_BARCODE_SCAN === "true") {
        return true;
    }
    try {
        return typeof window !== "undefined" && window.localStorage?.getItem(DEBUG_STORAGE_KEY) === "1";
    } catch {
        return false;
    }
}

function debugScanLog(label, details) {
    if (!isBarcodeScanDebugEnabled()) {
        return;
    }
    console.debug(`[order-barcode-scan] ${label}`, details);
}

function debugStateSnapshot(state) {
    return {
        enabled: state.enabled,
        orderFormReady: state.orderFormReady,
        orderType: state.orderType ?? null,
        hasActiveCollection: state.hasActiveCollection,
        isLoading: state.isLoading,
        addStockOpen: state.addStockOpen,
        isEditLocked: state.isEditLocked,
        catalogLength: Array.isArray(state.catalog) ? state.catalog.length : null,
    };
}

function notReadyMessage({ isLoading, hasActiveCollection, orderType, catalog }) {
    if (isLoading) {
        return { level: "info", message: "Order form is still loading. Please scan again once ready." };
    }
    if (!hasActiveCollection) {
        return { level: "error", message: "Select a collection before scanning products." };
    }
    if (orderType !== "retail" && orderType !== "wholesale") {
        return { level: "error", message: "Barcode scanning is only available on retail or wholesale orders." };
    }
    if (!Array.isArray(catalog) || catalog.length === 0) {
        return { level: "error", message: "No products are available in the selected collection." };
    }
    return { level: "info", message: "Order scanner is not ready yet." };
}

function notifyNotReady(state) {
    const { level, message } = notReadyMessage(state);
    if (level === "error") {
        toast.error(message);
    } else {
        toast.info(message);
    }
}

const ORDER_FIELDS_TO_RESTORE = [
    "mobile",
    "name",
    "address",
    "notes",
    "products",
    "total_firki",
    "sub_total",
    "discount",
    "advance",
    "total_due",
];

function isProductBarcode(value) {
    return PRODUCT_BARCODE_PATTERN.test(String(value ?? "").trim().toUpperCase());
}

function isEnterKey(event) {
    return event.key === "Enter" || event.key === "NumpadEnter";
}

function isOrderFormTextField(target) {
    if (!(target instanceof HTMLElement) || !target.closest("#order-form")) {
        return false;
    }
    return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

function productRowForBarcode(catalog, rows, code) {
    const normalized = String(code ?? "").trim().toUpperCase();
    const product = (catalog ?? []).find((item) => {
        if (!item?.barcode || item.is_labour) {
            return false;
        }
        return String(item.barcode).trim().toUpperCase() === normalized;
    });
    if (!product) {
        return -1;
    }
    return (rows ?? []).findIndex((row) => row.product_id === product.product_id);
}

function snapshotOrder(form) {
    const values = form.getValues();
    return {
        mobile: values.mobile,
        name: values.name,
        address: values.address,
        notes: values.notes,
        products: structuredClone(values.products ?? []),
        total_firki: values.total_firki,
        sub_total: values.sub_total,
        discount: values.discount,
        advance: values.advance,
        total_due: values.total_due,
    };
}

function writeOrderFields(form, values) {
    for (const key of ORDER_FIELDS_TO_RESTORE) {
        form.setValue(key, values[key]);
    }
}

function nativeValueForTarget(target, snapshot) {
    if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) {
        return null;
    }
    const name = target.name;
    if (!name) {
        return null;
    }
    const productMatch = /^products\.(\d+)\.(quantity|total)$/.exec(name);
    if (productMatch) {
        const index = Number(productMatch[1]);
        const field = productMatch[2];
        const row = snapshot.products?.[index];
        if (!row) {
            return null;
        }
        return field === "quantity" ? String(row.quantity ?? "") : String(row.total ?? "");
    }
    if (Object.hasOwn(snapshot, name)) {
        const value = snapshot[name];
        return value == null ? "" : String(value);
    }
    return null;
}

function setNativeInputValue(element, value) {
    const prototype = element instanceof HTMLTextAreaElement
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
    const previous = element.value;
    if (setter) {
        setter.call(element, value);
    } else {
        element.value = value;
    }
    if (element._valueTracker) {
        element._valueTracker.setValue(previous);
    }
    element.dispatchEvent(new Event("input", { bubbles: true }));
}

function setOrderFormFieldValueNoScroll(element, value) {
    if (document.activeElement === element && typeof element.blur === "function") {
        element.blur({ preventScroll: true });
    }
    setNativeInputValue(element, value);
}

function pageScroller() {
    return [...document.querySelectorAll("main")].find((el) => {
        const overflow = getComputedStyle(el).overflowY;
        return overflow === "auto" || overflow === "scroll";
    }) || document.scrollingElement;
}

function captureScroll() {
    const scroller = pageScroller();
    return {
        windowX: window.scrollX,
        windowY: window.scrollY,
        top: scroller ? scroller.scrollTop : 0,
        left: scroller ? scroller.scrollLeft : 0,
    };
}

function restoreScroll(saved) {
    if (!saved) {
        return;
    }
    window.scrollTo(saved.windowX, saved.windowY);
    const scroller = pageScroller();
    if (scroller) {
        scroller.scrollTop = saved.top;
        scroller.scrollLeft = saved.left;
    }
}

function restoreScrollSoon(saved) {
    restoreScroll(saved);
    requestAnimationFrame(() => {
        restoreScroll(saved);
        requestAnimationFrame(() => restoreScroll(saved));
    });
}

function restoreOrderForm(form, snapshot, focusTarget) {
    writeOrderFields(form, snapshot);
    form.clearErrors();
    if (isOrderFormTextField(focusTarget)) {
        const nativeValue = nativeValueForTarget(focusTarget, snapshot);
        if (nativeValue != null) {
            setOrderFormFieldValueNoScroll(focusTarget, nativeValue);
        }
    }
}

function syncFocusedOrderField(form, focusTarget) {
    if (!isOrderFormTextField(focusTarget)) {
        return;
    }
    const snapshot = snapshotOrder(form);
    const nativeValue = nativeValueForTarget(focusTarget, snapshot);
    if (nativeValue != null) {
        setOrderFormFieldValueNoScroll(focusTarget, nativeValue);
    }
}

function insertText(element, text) {
    const start = element.selectionStart ?? element.value.length;
    const end = element.selectionEnd ?? start;
    const next = `${element.value.slice(0, start)}${text}${element.value.slice(end)}`;
    setNativeInputValue(element, next);
    const caret = start + text.length;
    element.setSelectionRange?.(caret, caret);
}

function applyScannedQuantity(form, orderBeforeScan, index) {
    const row = orderBeforeScan.products[index];
    const quantity = Number(row.quantity || 0) + 1;
    const products = orderBeforeScan.products.map((item, rowIndex) => (
        rowIndex === index
            ? { ...item, quantity, total: quantity * item.price }
            : item
    ));
    const subTotal = products.reduce((acc, item) => acc + item.price * item.quantity, 0) || 0;
    writeOrderFields(form, {
        ...orderBeforeScan,
        products,
        sub_total: subTotal,
        total_due: subTotal - orderBeforeScan.discount - orderBeforeScan.advance,
    });
    form.setValue(`products.${index}.quantity`, quantity, { shouldDirty: true, shouldValidate: true });
    form.setValue(`products.${index}.total`, quantity * row.price);
    form.trigger(["sub_total", "total_due", "discount", "advance"]);
}

function applyEmptyLinesScan(form, orderBeforeScan, focusTarget) {
    const products = orderBeforeScan.products.map((item) => ({
        ...item,
        quantity: 0,
        total: 0,
    }));
    writeOrderFields(form, {
        ...orderBeforeScan,
        products,
        total_firki: 0,
        sub_total: 0,
        discount: 0,
        advance: 0,
        total_due: 0,
    });
    products.forEach((_, index) => {
        form.setValue(`products.${index}.quantity`, 0, { shouldDirty: true, shouldValidate: true });
        form.setValue(`products.${index}.total`, 0);
    });
    form.clearErrors();
    form.trigger(["sub_total", "total_due", "discount", "advance", "total_firki"]);
    syncFocusedOrderField(form, focusTarget);
    toast.success("Order lines emptied.");
}

export function useOrderProductBarcodeScan({
    enabled,
    orderFormReady = enabled,
    orderType,
    hasActiveCollection = true,
    isLoading = false,
    catalog,
    addStockOpen,
    isEditLocked,
    form,
    onQuantityAdded,
}) {
    const stateRef = useRef({
        enabled,
        orderFormReady,
        orderType,
        hasActiveCollection,
        isLoading,
        catalog,
        addStockOpen,
        isEditLocked,
        form,
        onQuantityAdded,
    });
    stateRef.current = {
        enabled,
        orderFormReady,
        orderType,
        hasActiveCollection,
        isLoading,
        catalog,
        addStockOpen,
        isEditLocked,
        form,
        onQuantityAdded,
    };

    useEffect(() => {
        debugScanLog("state", debugStateSnapshot(stateRef.current));
    }, [enabled, orderFormReady, orderType, hasActiveCollection, isLoading, addStockOpen, isEditLocked, catalog]);

    useEffect(() => {
        const buffer = {
            value: "",
            lastKeyAt: 0,
            target: null,
            orderBeforeScan: null,
            scroll: null,
        };
        const notReadyBuffer = {
            value: "",
            lastKeyAt: 0,
        };
        let flushTimer = 0;
        let swallowEnterUntil = 0;

        const resetNotReadyBuffer = () => {
            notReadyBuffer.value = "";
            notReadyBuffer.lastKeyAt = 0;
        };

        const resetBuffer = () => {
            buffer.value = "";
            buffer.lastKeyAt = 0;
            buffer.target = null;
            buffer.orderBeforeScan = null;
            buffer.scroll = null;
        };

        const clearFlush = () => {
            if (flushTimer) {
                window.clearTimeout(flushTimer);
                flushTimer = 0;
            }
        };

        const flushHeldKeys = () => {
            clearFlush();
            const { value, target } = buffer;
            resetBuffer();
            if (value && isOrderFormTextField(target)) {
                insertText(target, value);
            }
        };

        const scheduleFlush = () => {
            clearFlush();
            flushTimer = window.setTimeout(flushHeldKeys, RESET_GAP_MS);
        };

        const scanMayProceed = (orderBeforeScan, focusTarget, orderForm) => {
            const {
                catalog: currentCatalog,
                hasActiveCollection: collectionSelected,
                addStockOpen: stockOpen,
                isEditLocked: locked,
            } = stateRef.current;

            if (!orderBeforeScan) {
                debugScanLog("lookup", { result: "no-order-snapshot" });
                return false;
            }

            if (stockOpen) {
                restoreOrderForm(orderForm, orderBeforeScan, focusTarget);
                debugScanLog("lookup", { result: "ignored-add-stock-open" });
                return false;
            }

            if (locked) {
                restoreOrderForm(orderForm, orderBeforeScan, focusTarget);
                toast.error(EDIT_LOCK_REASON);
                debugScanLog("lookup", { result: "blocked-edit-locked" });
                return false;
            }

            if (!collectionSelected) {
                restoreOrderForm(orderForm, orderBeforeScan, focusTarget);
                toast.error("Select a collection before scanning products.");
                debugScanLog("lookup", { result: "no-active-collection" });
                return false;
            }

            if (!Array.isArray(currentCatalog) || currentCatalog.length === 0) {
                restoreOrderForm(orderForm, orderBeforeScan, focusTarget);
                toast.error("No products are available in the selected collection.");
                debugScanLog("lookup", { result: "empty-catalog" });
                return false;
            }

            return true;
        };

        const handleEmptyLinesBarcode = (code, focusTarget) => {
            const { form: orderForm } = stateRef.current;
            const orderBeforeScan = buffer.orderBeforeScan;
            if (!scanMayProceed(orderBeforeScan, focusTarget, orderForm)) {
                return false;
            }

            applyEmptyLinesScan(orderForm, orderBeforeScan, focusTarget);
            debugScanLog("lookup", { scannedValue: code, result: "empty-lines" });
            return true;
        };

        const handleProductBarcode = (code, focusTarget) => {
            const { catalog: currentCatalog, form: orderForm } = stateRef.current;
            const orderBeforeScan = buffer.orderBeforeScan;
            if (!scanMayProceed(orderBeforeScan, focusTarget, orderForm)) {
                return false;
            }

            const index = productRowForBarcode(currentCatalog, orderBeforeScan.products, code);
            if (index < 0) {
                restoreOrderForm(orderForm, orderBeforeScan, focusTarget);
                toast.error(MISS_MESSAGE);
                debugScanLog("lookup", {
                    scannedValue: code,
                    catalogLength: currentCatalog.length,
                    result: "not-found",
                });
                return false;
            }

            applyScannedQuantity(orderForm, orderBeforeScan, index);
            syncFocusedOrderField(orderForm, focusTarget);
            const matchedProductId = orderBeforeScan.products[index]?.product_id;
            debugScanLog("lookup", {
                scannedValue: code,
                catalogLength: currentCatalog.length,
                rowIndex: index,
                matchedProductId,
                result: "matched",
            });
            stateRef.current.onQuantityAdded?.(matchedProductId);
            return true;
        };

        const onKeyDown = (event) => {
            if (event.key === "Process" || event.ctrlKey || event.metaKey || event.altKey) {
                return;
            }

            const now = Date.now();
            const currentState = stateRef.current;

            if (!currentState.enabled) {
                if (event.key === "Escape") {
                    resetNotReadyBuffer();
                    return;
                }
                if (isEnterKey(event)) {
                    const scannedValue = notReadyBuffer.value.trim();
                    const deltaMs = notReadyBuffer.lastKeyAt > 0 ? now - notReadyBuffer.lastKeyAt : null;
                    const fastEnough = deltaMs !== null && deltaMs <= RESET_GAP_MS;
                    resetNotReadyBuffer();
                    debugScanLog("keydown-not-ready", {
                        key: event.key,
                        deltaMs,
                        scannedValue,
                        ...debugStateSnapshot(currentState),
                    });
                    if (
                        fastEnough &&
                        scannedValue.length >= MIN_GUN_BURST_LENGTH &&
                        !ORDER_QR_REGEX.test(scannedValue) &&
                        (isEmptyLinesBarcode(scannedValue) || isProductBarcode(scannedValue) || scannedValue.length >= 6)
                    ) {
                        notifyNotReady(currentState);
                    }
                    return;
                }
                if (event.key.length === 1) {
                    const deltaMs = notReadyBuffer.lastKeyAt > 0 ? now - notReadyBuffer.lastKeyAt : null;
                    const continuing = notReadyBuffer.value && deltaMs !== null && deltaMs <= RESET_GAP_MS;
                    notReadyBuffer.value = continuing ? `${notReadyBuffer.value}${event.key}` : event.key;
                    notReadyBuffer.lastKeyAt = now;
                    debugScanLog("keydown-not-ready", {
                        key: event.key,
                        deltaMs,
                        ...debugStateSnapshot(currentState),
                    });
                }
                return;
            }

            resetNotReadyBuffer();
            const keyDeltaMs = buffer.lastKeyAt > 0 ? now - buffer.lastKeyAt : null;
            debugScanLog("keydown", {
                key: event.key,
                deltaMs: keyDeltaMs,
                ...debugStateSnapshot(currentState),
            });

            if (event.key === "Escape") {
                clearFlush();
                resetBuffer();
                return;
            }

            if (isEnterKey(event)) {
                if (now < swallowEnterUntil) {
                    event.preventDefault();
                    event.stopPropagation();
                    swallowEnterUntil = 0;
                    return;
                }

                const scannedValue = buffer.value.trim();
                const fastEnough = buffer.lastKeyAt > 0 && now - buffer.lastKeyAt <= RESET_GAP_MS;
                const gunBurst = scannedValue.length >= MIN_GUN_BURST_LENGTH && fastEnough && buffer.orderBeforeScan;

                if (!gunBurst) {
                    debugScanLog("enter-ignored", { scannedValue, fastEnough, gunBurst });
                    if (buffer.value && isOrderFormTextField(buffer.target)) {
                        clearFlush();
                        insertText(buffer.target, buffer.value);
                        resetBuffer();
                    }
                    return;
                }

                clearFlush();
                event.preventDefault();
                event.stopPropagation();
                const scroll = buffer.scroll;
                let addedQuantity = false;

                if (!ORDER_QR_REGEX.test(scannedValue)) {
                    if (isEmptyLinesBarcode(scannedValue)) {
                        addedQuantity = handleEmptyLinesBarcode(scannedValue, buffer.target);
                    } else if (isProductBarcode(scannedValue)) {
                        addedQuantity = handleProductBarcode(scannedValue, buffer.target);
                    } else {
                        const { form: orderForm } = stateRef.current;
                        if (orderForm) {
                            restoreOrderForm(orderForm, buffer.orderBeforeScan, buffer.target);
                        }
                        debugScanLog("lookup", { scannedValue, result: "invalid-pattern" });
                        toast.error(MISS_MESSAGE);
                    }
                } else if (isOrderFormTextField(buffer.target) && buffer.orderBeforeScan) {
                    debugScanLog("lookup", { scannedValue, result: "order-qr-uuid" });
                    restoreOrderForm(stateRef.current.form, buffer.orderBeforeScan, buffer.target);
                }

                if (!addedQuantity) {
                    restoreScrollSoon(scroll);
                }
                swallowEnterUntil = now + SWALLOW_FOLLOWING_ENTER_MS;
                resetBuffer();
                return;
            }

            if (event.key.length !== 1) {
                return;
            }

            const continuing = buffer.value && now - buffer.lastKeyAt <= RESET_GAP_MS;
            if (!continuing) {
                clearFlush();
                if (buffer.value && isOrderFormTextField(buffer.target)) {
                    insertText(buffer.target, buffer.value);
                }
                buffer.value = event.key;
                buffer.lastKeyAt = now;
                buffer.target = event.target;
                buffer.orderBeforeScan = snapshotOrder(stateRef.current.form);
                buffer.scroll = captureScroll();
            } else {
                buffer.value = `${buffer.value}${event.key}`;
                buffer.lastKeyAt = now;
            }

            event.preventDefault();
            event.stopPropagation();

            if (buffer.value.length > 128) {
                clearFlush();
                resetBuffer();
                return;
            }

            scheduleFlush();
        };

        window.addEventListener("keydown", onKeyDown, true);
        return () => {
            clearFlush();
            window.removeEventListener("keydown", onKeyDown, true);
        };
    }, []);
}
