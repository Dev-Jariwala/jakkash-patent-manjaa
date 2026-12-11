import { useQuery } from "@tanstack/react-query";
import { createColumnHelper, flexRender, getCoreRowModel, getPaginationRowModel, useReactTable, } from "@tanstack/react-table";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { IoIosArrowBack, IoIosArrowForward } from "react-icons/io";
import { MdKeyboardDoubleArrowLeft, MdKeyboardDoubleArrowRight, } from "react-icons/md";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";
import { Copy, Pencil, Printer } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Chip } from "@/components/ui/chip";
import { useDebounce, useLocalStorage } from "@uidotdev/usehooks";
import { getProductsByCollectionId, getProductsReport } from "@/services/products";
import {
  downloadProductsReportCsv,
  mapProductsReportRows,
} from "./productsReportCsv";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "react-toastify";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { DataTableViewOptions } from "@/components/ui/data-table-view-options";
import FormatePrice from "@/helper/FormatPrice";

const columnHelper = createColumnHelper();
const columnsDef = [
  columnHelper.accessor("sr_no", {
    header: "Sr No",
    cell: (info) => {
      return `P-${info.getValue()}`;
    }
  }),
  columnHelper.accessor("product_name", {
    header: "Product Name",
  }),
  columnHelper.accessor((row) => row, {
    id: "tax_code",
    header: "HSN/SAC",
    cell: (info) => {
      const row = info.getValue();
      const type = row.tax_code_type ?? "";
      const code = row.tax_code_code ?? "";
      if (!type || !code) {
        return "—";
      }
      return `${type} ${code}`;
    },
  }),
  columnHelper.accessor("retail_price", {
    header: "Retail Price",
    cell: (info) => {
      return <FormatePrice price={info.getValue()} />;
    }
  }),
  columnHelper.accessor("wholesale_price", {
    header: "Wholesale Price",
    cell: (info) => {
      return <FormatePrice price={info.getValue()} />;
    }
  }),
  columnHelper.accessor("stock_in_hand", {
    header: "Stock In Hand",
  }),
  columnHelper.accessor("total_stock", {
    header: "Total Stock",
  }),
  columnHelper.accessor("is_labour", {
    header: "Category",
    cell: (info) => {
      return (
        <Chip
          variant={"light"}
          border={"none"}
          size={"xs"}
          color={!info.getValue() ? "indigo" : "gray"}
          className={''}
        >
          {info.getValue() ? "Labour" : "Product"}
        </Chip>
      );
    },
  }),
  columnHelper.accessor("is_active", {
    header: "Status",
    cell: (info) => {
      const active = info.getValue() !== false;
      return (
        <Chip
          variant={"light"}
          border={"none"}
          size={"xs"}
          color={active ? "green" : "red"}
          className={''}
        >
          {active ? "Active" : "Inactive"}
        </Chip>
      );
    },
  }),
];

const headers = {};
columnsDef.forEach((column) => {
  headers[column.accessorKey] = column.header;
});

function normalizeProductsPagination(value) {
  const pageIndex = Number.parseInt(value?.pageIndex, 10);
  const pageSize = Number.parseInt(value?.pageSize, 10);
  return {
    pageIndex: Number.isFinite(pageIndex) && pageIndex >= 0 ? pageIndex : 0,
    pageSize: Number.isFinite(pageSize) && pageSize > 0 ? pageSize : 5,
  };
}

// eslint-disable-next-line react/prop-types
function ProductRowActionTooltip({ label, children }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="top">
        <p className="mb-0">{label}</p>
      </TooltipContent>
    </Tooltip>
  );
}

const ProductsTable = ({ onPrintBarcode, onListLoadingChange }) => {
  const [activeCollection] = useLocalStorage("activeCollection", null);
  const [paginationByCollection, setPaginationByCollection] = useLocalStorage(
    "productsListPagination",
    {}
  );
  const rememberedPagination = paginationByCollection?.[activeCollection];
  const rememberedPageIndex = rememberedPagination?.pageIndex;
  const rememberedPageSize = rememberedPagination?.pageSize;
  const pagination = useMemo(
    () =>
      normalizeProductsPagination({
        pageIndex: rememberedPageIndex,
        pageSize: rememberedPageSize,
      }),
    [rememberedPageIndex, rememberedPageSize]
  );
  const setPagination = useCallback(
    (updater) => {
      if (!activeCollection) {
        return;
      }
      setPaginationByCollection((prev) => {
        const current = normalizeProductsPagination(prev?.[activeCollection]);
        const next = typeof updater === "function" ? updater(current) : updater;
        return {
          ...prev,
          [activeCollection]: normalizeProductsPagination(next),
        };
      });
    },
    [activeCollection, setPaginationByCollection]
  );
  const [columnVisibility, setColumnVisibility] = useState({});
  const [columnOrder, setColumnOrder] = useState([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [status, setStatus] = useState("active");

  const handleCopyBarcode = useCallback(async (barcode) => {
    if (!barcode) {
      return;
    }
    try {
      await navigator.clipboard.writeText(barcode);
      toast.success(`Copied barcode ${barcode}`);
    } catch {
      toast.error("Failed to copy barcode");
    }
  }, []);

  const { data: productData, isLoading: isProductDataLoading, error: productDataError } = useQuery({
    queryKey: ["products", activeCollection, pagination, debouncedSearch, status],
    queryFn: async () => {
      const response = await getProductsByCollectionId({
        activeCollection,
        pagination,
        debouncedSearch,
        status,
      });
      return response.data;
    },
    enabled: !!activeCollection,
  });

  const { refetch: refetchProductsReport, isFetching: isProductsReportCsvLoading } = useQuery({
    queryKey: ["prodcutsReport", { collection_id: activeCollection }],
    queryFn: async () => {
      const res = await getProductsReport({ collection_id: activeCollection });
      return mapProductsReportRows(res.data?.products);
    },
    enabled: false,
  });

  const data = useMemo(() => productData?.products ?? [], [productData]);
  const columns = useMemo(() => columnsDef, []);
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    rowCount: productData?.totalProducts ?? -1,
    state: {
      pagination,
      columnVisibility,
      columnOrder,
    },
    onPaginationChange: setPagination,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnOrderChange: setColumnOrder,
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
  });

  useEffect(() => {
    if (productDataError) {
      toast.error(productDataError.message || "Error while fetching products");
    }
  }, [productDataError]);

  useEffect(() => {
    onListLoadingChange?.(isProductDataLoading);
  }, [isProductDataLoading, onListLoadingChange]);

  return (
    <>
      <div className="flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product name..."
            className="max-w-64"
          />
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value);
              setPagination((current) => ({ ...current, pageIndex: 0 }));
            }}
          >
            <SelectTrigger aria-label="Status" className="w-36 shrink-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
              <SelectItem value="all">All</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center space-x-5">
          <Link to={`/products/report`} className="flex items-center space-x-2 border border-destructive/30 rounded-lg px-2 cursor-pointer hover:bg-destructive/10 py-1 text-destructive">
            <Avatar className="w-6 h-6 rounded-none">
              <AvatarImage src={`/pdf.svg`} />
            </Avatar>
            <span className=" text-sm"> Report</span>
          </Link>
          <Button
            type="button"
            variant="none"
            className="flex items-center cursor-pointer border border-green-500/30 gap-x-2 py-1 px-2 rounded-lg text-sm text-green-600 dark:text-green-400 hover:bg-green-500/10 focus:outline-none focus:bg-green-500/10 font-normal"
            disabled={!activeCollection || isProductsReportCsvLoading}
            onClick={async () => {
              const result = await refetchProductsReport();
              const rows = result.data ?? [];
              if (!rows.length) {
                return;
              }
              downloadProductsReportCsv(rows);
            }}
          >
            {isProductsReportCsvLoading ? (
              <Spinner />
            ) : (
              <Avatar className="w-6 h-6 rounded-none">
                <AvatarImage src={`/csv.svg`} />
              </Avatar>
            )}
            <span className="text-sm">CSV Report</span>
          </Button>
          <DataTableViewOptions table={table} headers={headers} />
          <Select value={pagination.pageSize} onValueChange={(value) => setPagination((prev) => ({ ...prev, pageSize: value }))}>
            <SelectTrigger className="w-16 py-1.5">
              <SelectValue placeholder="Page Size" />
            </SelectTrigger>
            <SelectContent align="end" className="min-w-[3rem]" >
              <SelectItem value={5}>5</SelectItem>
              <SelectItem value={10}>10</SelectItem>
              <SelectItem value={20}>20</SelectItem>
              <SelectItem value={50}>50</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {isProductDataLoading ? <div className="flex justify-center items-center h-64">
        <div className="basic-loader"></div>
      </div> :
        <TooltipProvider delayDuration={300}>
          <ScrollArea className="w-full overflow-y-auto">
            <div className="mt-3">
              <Table>
                <TableHeader>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow className="border-t" key={headerGroup.id}>
                      {headerGroup.headers.map((header) => {
                        return (
                          <TableHead
                            key={header.id}
                            className="whitespace-nowrap"
                          >
                            {header.isPlaceholder
                              ? null
                              : flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                          </TableHead>
                        );
                      })}
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {table.getRowModel().rows?.length ? (
                    table.getRowModel().rows.map((row) => (
                      <TableRow
                        key={row.id}
                        data-state={row.getIsSelected() && "selected"}
                        className=""
                      >
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id}>
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </TableCell>
                        ))}
                        <TableCell className="flex items-center space-x-2">
                          <ProductRowActionTooltip label="Edit product">
                            <Link
                              to={`/products/update?product_id=${row.original?.product_id}`}
                              className="hover:bg-accent rounded-full size-8 flex items-center justify-center"
                              aria-label="Edit product"
                            >
                              <Pencil size={16} className="text-green-500" />
                            </Link>
                          </ProductRowActionTooltip>
                          <ProductRowActionTooltip label="Print barcode">
                            <button
                              type="button"
                              onClick={() => onPrintBarcode?.(row.original)}
                              className="hover:bg-accent rounded-full size-8 flex items-center justify-center"
                              aria-label="Print barcode"
                            >
                              <Printer size={16} className="text-indigo-500" />
                            </button>
                          </ProductRowActionTooltip>
                          {row.original?.barcode ? (
                            <ProductRowActionTooltip label="Copy barcode">
                              <button
                                type="button"
                                onClick={() => handleCopyBarcode(row.original.barcode)}
                                className="hover:bg-accent rounded-full size-8 flex items-center justify-center"
                                aria-label="Copy barcode"
                              >
                                <Copy size={16} className="text-sky-500" />
                              </button>
                            </ProductRowActionTooltip>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={columns.length}
                        className="h-24 text-center"
                      >
                        No results.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
          <div className="flex items-center justify-between p-4">
            <div className="">{table.getRowCount()} Products</div>
            <div className="flex items-center space-x-2 ">
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
              >
                <MdKeyboardDoubleArrowLeft />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <IoIosArrowBack />
              </Button>
              <Button variant="outline">{pagination.pageIndex + 1}</Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <IoIosArrowForward />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}
              >
                <MdKeyboardDoubleArrowRight />
              </Button>
            </div>
          </div>
        </TooltipProvider>
      }
    </>
  );
};

export default ProductsTable;
