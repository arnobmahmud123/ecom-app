"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Columns2,
  Download,
  ExternalLink,
  Eye,
  ListTodo,
  MessageSquare,
  Printer,
  ShieldCheck,
  UserRoundPlus,
  X
} from "lucide-react";

import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  serializeWorkOrderFilters,
  workOrderPageSizeOptions,
  workOrderStatuses,
  type WorkOrderFilters
} from "@/features/work-orders/domain";
import { cn, formatCurrency } from "@/lib/utils";
import type {
  WorkOrderListItem,
  WorkOrderListPagination
} from "@/server/work-orders";

type WorkOrderTableProps = {
  filters: WorkOrderFilters;
  rows: WorkOrderListItem[];
  pagination: WorkOrderListPagination;
  activeColumns: string[];
};

type BulkMode = "assign" | "status" | "message" | null;

const columnCatalog = [
  { id: "address", label: "Address" },
  { id: "orderNumber", label: "Work Order #" },
  { id: "serviceType", label: "Work Type" },
  { id: "photos", label: "Photos" },
  { id: "history", label: "History" },
  { id: "city", label: "City" },
  { id: "client", label: "Client" },
  { id: "contractor", label: "Contractor" },
  { id: "coordinator", label: "Coordinator" },
  { id: "dueDate", label: "Due Date" },
  { id: "reference", label: "IPL / Ref" },
  { id: "state", label: "State" },
  { id: "priority", label: "Priority" },
  { id: "status", label: "Status" },
  { id: "bidStatus", label: "Bid Status" },
  { id: "invoiceStatus", label: "Invoice Status" },
  { id: "updatedAt", label: "Updated" }
] as const;

export function WorkOrderTable({
  filters,
  rows,
  pagination,
  activeColumns
}: WorkOrderTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [visibleColumns, setVisibleColumns] = useState<string[]>(activeColumns);
  const [bulkMode, setBulkMode] = useState<BulkMode>(null);
  const [bulkAssignee, setBulkAssignee] = useState("");
  const [bulkStatus, setBulkStatus] = useState("QC_REVIEW");
  const [bulkMessage, setBulkMessage] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setVisibleColumns(activeColumns);
  }, [activeColumns]);

  useEffect(() => {
    setSelectedIds([]);
    setPreviewId(null);
  }, [rows]);

  const selectedRows = useMemo(
    () => rows.filter((row) => selectedIds.includes(row.id)),
    [rows, selectedIds]
  );
  const previewRow = rows.find((row) => row.id === previewId) ?? null;

  const navigate = (next: WorkOrderFilters) => {
    const queryString = serializeWorkOrderFilters(next);
    startTransition(() => {
      router.push(queryString ? `${pathname}?${queryString}` : pathname);
    });
  };

  const toggleSelection = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id]
    );
  };

  const toggleAll = () => {
    setSelectedIds((current) =>
      current.length === rows.length ? [] : rows.map((row) => row.id)
    );
  };

  const toggleColumn = (id: string) => {
    setVisibleColumns((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id]
    );
  };

  const downloadCsv = (items: WorkOrderListItem[]) => {
    const header = [
      "Work Order #",
      "Address",
      "City",
      "State",
      "Client",
      "Contractor",
      "Coordinator",
      "Due Date",
      "Priority",
      "Status",
      "Bid Status",
      "Invoice Status"
    ];
    const lines = items.map((row) =>
      [
        row.orderNumber,
        row.address1,
        row.city,
        row.stateCode,
        row.clientName,
        row.contractorName,
        row.coordinatorName,
        row.dueDate ?? "",
        row.priority,
        row.status,
        row.bidStatus,
        row.invoiceStatus
      ]
        .map((value) => `"${String(value).replaceAll('"', '""')}"`)
        .join(",")
    );

    downloadBlob([header.join(","), ...lines].join("\n"), "work-order-export.csv", "text/csv");
  };

  const printRows = (items: WorkOrderListItem[]) => {
    const printWindow = window.open("", "_blank", "noopener,noreferrer,width=1200,height=900");

    if (!printWindow) {
      return;
    }

    const html = `
      <html>
        <head>
          <title>Work Order Summary</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 32px; color: #0f172a; }
            h1 { font-size: 24px; margin-bottom: 16px; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; }
            th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; font-size: 12px; }
            th { background: #eff6ff; text-transform: uppercase; letter-spacing: 0.08em; font-size: 11px; }
            .row { margin-bottom: 28px; page-break-inside: avoid; }
          </style>
        </head>
        <body>
          <h1>Work Order Summary Packet</h1>
          ${items
            .map(
              (row) => `
                <div class="row">
                  <table>
                    <tr><th>Work Order</th><td>${row.orderNumber}</td><th>Client</th><td>${row.clientName}</td></tr>
                    <tr><th>Address</th><td>${row.address1}, ${row.city}, ${row.stateCode} ${row.postalCode}</td><th>Priority</th><td>${row.priority}</td></tr>
                    <tr><th>Contractor</th><td>${row.contractorName}</td><th>Coordinator</th><td>${row.coordinatorName}</td></tr>
                    <tr><th>Status</th><td>${row.status}</td><th>Due Date</th><td>${formatDate(row.dueDate)}</td></tr>
                    <tr><th>Bid</th><td>${row.bidStatus}</td><th>Invoice</th><td>${row.invoiceStatus}</td></tr>
                  </table>
                </div>
              `
            )
            .join("")}
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  const prepareBulkManifest = () => {
    if (selectedRows.length === 0 || !bulkMode) {
      return;
    }

    const payload = {
      action: bulkMode,
      preparedAt: new Date().toISOString(),
      target:
        bulkMode === "assign"
          ? bulkAssignee || "Unspecified contractor"
          : bulkMode === "status"
            ? bulkStatus
            : "Threaded message",
      message: bulkMode === "message" ? bulkMessage : undefined,
      workOrders: selectedRows.map((row) => ({
        id: row.id,
        orderNumber: row.orderNumber,
        client: row.clientName,
        address: `${row.address1}, ${row.city}, ${row.stateCode}`,
        status: row.status
      }))
    };

    downloadBlob(
      JSON.stringify(payload, null, 2),
      `${bulkMode}-manifest-${new Date().toISOString().slice(0, 10)}.json`,
      "application/json"
    );
    setFeedback(`Prepared ${bulkMode} manifest for ${selectedRows.length} work order${selectedRows.length === 1 ? "" : "s"}.`);
    setBulkMode(null);
  };

  return (
    <div className="space-y-4">
      <Card className="border-border/70 bg-white/85 shadow-sm">
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {selectedRows.length > 0 ? (
                <>
                  <Badge variant="info">{selectedRows.length} selected</Badge>
                  <Button type="button" size="sm" variant="outline" onClick={() => setBulkMode("assign")}>
                    <UserRoundPlus className="h-4 w-4" />
                    Bulk Assign
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => setBulkMode("status")}>
                    <ShieldCheck className="h-4 w-4" />
                    Bulk Status Update
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => setBulkMode("message")}>
                    <MessageSquare className="h-4 w-4" />
                    Bulk Message
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => downloadCsv(selectedRows)}>
                    <Download className="h-4 w-4" />
                    Bulk Export
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => printRows(selectedRows)}>
                    <Printer className="h-4 w-4" />
                    Bulk Print
                  </Button>
                </>
              ) : (
                <Badge variant="default">Select one or more rows for bulk actions</Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <details className="group relative">
                <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl border border-border bg-white px-3 py-2 text-sm font-medium shadow-sm">
                  <Columns2 className="h-4 w-4" />
                  Columns
                </summary>
                <div className="absolute right-0 z-20 mt-2 w-72 rounded-2xl border border-border bg-white p-3 shadow-xl">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Visible Columns</p>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setVisibleColumns(activeColumns)}
                    >
                      Reset
                    </Button>
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {columnCatalog.map((column) => (
                      <label key={column.id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={visibleColumns.includes(column.id)}
                          onChange={() => toggleColumn(column.id)}
                          className="h-4 w-4 rounded border-border"
                        />
                        {column.label}
                      </label>
                    ))}
                  </div>
                </div>
              </details>

              <label className="flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-2 text-sm shadow-sm">
                <span className="text-muted-foreground">Rows</span>
                <select
                  value={String(pagination.pageSize)}
                  onChange={(event) =>
                    navigate({
                      ...filters,
                      page: 1,
                      pageSize: Number(event.target.value) as WorkOrderFilters["pageSize"]
                    })
                  }
                  className="bg-transparent outline-none"
                >
                  {workOrderPageSizeOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {bulkMode ? (
            <div className="rounded-3xl border border-sky-200 bg-sky-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sky-900">
                    {bulkMode === "assign"
                      ? "Prepare bulk assignment manifest"
                      : bulkMode === "status"
                        ? "Prepare bulk status update manifest"
                        : "Prepare bulk message manifest"}
                  </p>
                  <p className="text-sm text-sky-800">
                    This generates a structured batch payload for the selected work orders.
                  </p>
                </div>
                <Button type="button" size="sm" variant="ghost" onClick={() => setBulkMode(null)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_1fr_auto]">
                {bulkMode === "assign" ? (
                  <input
                    value={bulkAssignee}
                    onChange={(event) => setBulkAssignee(event.target.value)}
                    placeholder="Target contractor or dispatch note"
                    className="flex h-10 rounded-xl border border-border bg-white px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 focus:ring-ring"
                  />
                ) : null}
                {bulkMode === "status" ? (
                  <select
                    value={bulkStatus}
                    onChange={(event) => setBulkStatus(event.target.value)}
                    className="flex h-10 rounded-xl border border-border bg-white px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 focus:ring-ring"
                  >
                    {workOrderStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                ) : null}
                {bulkMode === "message" ? (
                  <textarea
                    value={bulkMessage}
                    onChange={(event) => setBulkMessage(event.target.value)}
                    placeholder="Message content for the selected work orders"
                    className="min-h-24 rounded-2xl border border-border bg-white px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 focus:ring-ring lg:col-span-2"
                  />
                ) : null}

                <Button type="button" onClick={prepareBulkManifest}>
                  Prepare Batch
                </Button>
              </div>
            </div>
          ) : null}

          {feedback ? (
            <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              <span>{feedback}</span>
              <Button type="button" size="sm" variant="ghost" onClick={() => setFeedback(null)}>
                Dismiss
              </Button>
            </div>
          ) : null}

          <div className="overflow-hidden rounded-[1.75rem] border border-border/70 bg-white">
            {rows.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="text-base font-medium">No work orders matched the current filters.</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Adjust tracker, saved view, due date, client, or status filters.
                </p>
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto lg:block">
                  <table className="min-w-[1720px] w-full text-left text-sm">
                    <thead className="border-b border-border bg-slate-50/80">
                      <tr>
                        <th className="w-12 px-4 py-3">
                          <input
                            type="checkbox"
                            checked={rows.length > 0 && selectedIds.length === rows.length}
                            onChange={toggleAll}
                            aria-label="Select all"
                            className="h-4 w-4 rounded border-border"
                          />
                        </th>
                        <th className="w-28 px-4 py-3 font-medium text-slate-600">Quick Actions</th>
                        {visibleColumns.includes("address") ? <SortableHeader label="Address" onClick={() => navigate(toggleSort(filters, "address"))} active={pagination.sortBy === "address"} direction={pagination.sortDir} /> : null}
                        {visibleColumns.includes("orderNumber") ? <SortableHeader label="Work Order #" onClick={() => navigate(toggleSort(filters, "orderNumber"))} active={pagination.sortBy === "orderNumber"} direction={pagination.sortDir} /> : null}
                        {visibleColumns.includes("serviceType") ? <th className="px-4 py-3 font-medium text-slate-600">Work Type</th> : null}
                        {visibleColumns.includes("photos") ? <SortableHeader label="Photos" onClick={() => navigate(toggleSort(filters, "photos"))} active={pagination.sortBy === "photos"} direction={pagination.sortDir} /> : null}
                        {visibleColumns.includes("history") ? <SortableHeader label="History" onClick={() => navigate(toggleSort(filters, "history"))} active={pagination.sortBy === "history"} direction={pagination.sortDir} /> : null}
                        {visibleColumns.includes("city") ? <SortableHeader label="City" onClick={() => navigate(toggleSort(filters, "city"))} active={pagination.sortBy === "city"} direction={pagination.sortDir} /> : null}
                        {visibleColumns.includes("client") ? <SortableHeader label="Client" onClick={() => navigate(toggleSort(filters, "client"))} active={pagination.sortBy === "client"} direction={pagination.sortDir} /> : null}
                        {visibleColumns.includes("contractor") ? <SortableHeader label="Contractor" onClick={() => navigate(toggleSort(filters, "contractor"))} active={pagination.sortBy === "contractor"} direction={pagination.sortDir} /> : null}
                        {visibleColumns.includes("coordinator") ? <th className="px-4 py-3 font-medium text-slate-600">Coordinator</th> : null}
                        {visibleColumns.includes("dueDate") ? <SortableHeader label="Due Date" onClick={() => navigate(toggleSort(filters, "dueDate"))} active={pagination.sortBy === "dueDate"} direction={pagination.sortDir} /> : null}
                        {visibleColumns.includes("reference") ? <th className="px-4 py-3 font-medium text-slate-600">IPL / Ref</th> : null}
                        {visibleColumns.includes("state") ? <th className="px-4 py-3 font-medium text-slate-600">State</th> : null}
                        {visibleColumns.includes("priority") ? <SortableHeader label="Priority" onClick={() => navigate(toggleSort(filters, "priority"))} active={pagination.sortBy === "priority"} direction={pagination.sortDir} /> : null}
                        {visibleColumns.includes("status") ? <SortableHeader label="Status" onClick={() => navigate(toggleSort(filters, "status"))} active={pagination.sortBy === "status"} direction={pagination.sortDir} /> : null}
                        {visibleColumns.includes("bidStatus") ? <th className="px-4 py-3 font-medium text-slate-600">Bid</th> : null}
                        {visibleColumns.includes("invoiceStatus") ? <th className="px-4 py-3 font-medium text-slate-600">Invoice</th> : null}
                        {visibleColumns.includes("updatedAt") ? <SortableHeader label="Updated" onClick={() => navigate(toggleSort(filters, "updatedAt"))} active={pagination.sortBy === "updatedAt"} direction={pagination.sortDir} /> : null}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr
                          key={row.id}
                          onClick={() => setPreviewId(row.id)}
                          className={cn(
                            "cursor-pointer border-b border-border/60 transition hover:bg-sky-50/70",
                            rowToneClassName(row)
                          )}
                        >
                          <td className="px-4 py-3 align-top" onClick={(event) => event.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(row.id)}
                              onChange={() => toggleSelection(row.id)}
                              aria-label={`Select ${row.orderNumber}`}
                              className="h-4 w-4 rounded border-border"
                            />
                          </td>
                          <td className="px-4 py-3 align-top" onClick={(event) => event.stopPropagation()}>
                            <RowQuickActions row={row} onPrint={() => printRows([row])} />
                          </td>
                          {visibleColumns.includes("address") ? (
                            <td className="px-4 py-3 align-top">
                              <div>
                                <p className="font-medium text-slate-950">{row.address1}</p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {row.city}, {row.stateCode} {row.postalCode}
                                </p>
                              </div>
                            </td>
                          ) : null}
                          {visibleColumns.includes("orderNumber") ? (
                            <td className="px-4 py-3 align-top">
                              <p className="font-semibold text-slate-950">{row.orderNumber}</p>
                              {row.externalRef ? (
                                <p className="mt-1 text-xs text-muted-foreground">{row.externalRef}</p>
                              ) : null}
                            </td>
                          ) : null}
                          {visibleColumns.includes("serviceType") ? (
                            <td className="px-4 py-3 align-top">
                              <Badge variant="default" className="whitespace-nowrap">
                                {row.serviceType.replaceAll("_", " ")}
                              </Badge>
                            </td>
                          ) : null}
                          {visibleColumns.includes("photos") ? <td className="px-4 py-3 align-top">{row.photoCount}</td> : null}
                          {visibleColumns.includes("history") ? <td className="px-4 py-3 align-top">{row.historyCount}</td> : null}
                          {visibleColumns.includes("city") ? <td className="px-4 py-3 align-top">{row.city}</td> : null}
                          {visibleColumns.includes("client") ? (
                            <td className="px-4 py-3 align-top">
                              <div className="space-y-1">
                                <p className="font-medium">{row.clientName}</p>
                                <Badge variant="info" className="normal-case tracking-normal">
                                  {row.clientCode}
                                </Badge>
                              </div>
                            </td>
                          ) : null}
                          {visibleColumns.includes("contractor") ? (
                            <td className="px-4 py-3 align-top">
                              <div className="space-y-1">
                                <p className="font-medium">{row.contractorName}</p>
                                <Badge variant={row.currentContractorId ? "info" : "warning"} className="normal-case tracking-normal">
                                  {row.currentContractorId ? "Assigned" : "Unassigned"}
                                </Badge>
                              </div>
                            </td>
                          ) : null}
                          {visibleColumns.includes("coordinator") ? <td className="px-4 py-3 align-top">{row.coordinatorName}</td> : null}
                          {visibleColumns.includes("dueDate") ? (
                            <td className="px-4 py-3 align-top">
                              <div className="space-y-1">
                                <p>{formatDate(row.dueDate)}</p>
                                <Badge variant={dueVariant(row.dueState)} className="normal-case tracking-normal">
                                  {formatDueState(row.dueState)}
                                </Badge>
                              </div>
                            </td>
                          ) : null}
                          {visibleColumns.includes("reference") ? <td className="px-4 py-3 align-top">{row.propertyReference ?? "Pending"}</td> : null}
                          {visibleColumns.includes("state") ? <td className="px-4 py-3 align-top">{row.stateCode}</td> : null}
                          {visibleColumns.includes("priority") ? (
                            <td className="px-4 py-3 align-top">
                              <StatusBadge value={row.priority} />
                            </td>
                          ) : null}
                          {visibleColumns.includes("status") ? (
                            <td className="px-4 py-3 align-top">
                              <StatusBadge value={row.status} />
                            </td>
                          ) : null}
                          {visibleColumns.includes("bidStatus") ? (
                            <td className="px-4 py-3 align-top">
                              <StatusBadge value={row.bidStatus} />
                            </td>
                          ) : null}
                          {visibleColumns.includes("invoiceStatus") ? (
                            <td className="px-4 py-3 align-top">
                              <StatusBadge value={row.invoiceStatus} />
                            </td>
                          ) : null}
                          {visibleColumns.includes("updatedAt") ? (
                            <td className="px-4 py-3 align-top">
                              <div className="space-y-1">
                                <p>{formatDateTime(row.updatedAt)}</p>
                                <p className="text-xs text-muted-foreground">{row.lastActivitySummary}</p>
                              </div>
                            </td>
                          ) : null}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="grid gap-3 p-4 lg:hidden">
                  {rows.map((row) => (
                    <div
                      key={row.id}
                      className={cn("rounded-[1.5rem] border border-border/70 p-4", rowToneClassName(row))}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-950">{row.orderNumber}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{row.address1}</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(row.id)}
                          onChange={() => toggleSelection(row.id)}
                          aria-label={`Select ${row.orderNumber}`}
                          className="mt-1 h-4 w-4 rounded border-border"
                        />
                      </div>

                      <div className="mt-4 grid gap-2 text-sm">
                        <MobileValue label="Client" value={row.clientName} />
                        <MobileValue label="Contractor" value={row.contractorName} />
                        <MobileValue label="Coordinator" value={row.coordinatorName} />
                        <MobileValue label="Due" value={formatDate(row.dueDate)} />
                        <MobileValue label="Status" value={row.status.replaceAll("_", " ")} />
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button asChild size="sm">
                          <Link href={`/work-orders/${row.id}`}>Open Case File</Link>
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => setPreviewId(row.id)}>
                          Preview
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <p className="text-sm text-muted-foreground">
              {pagination.totalItems === 0
                ? "No items"
                : `${pagination.startItem}-${pagination.endItem} of ${pagination.totalItems} work orders`}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!pagination.hasPreviousPage || isPending}
                onClick={() => navigate({ ...filters, page: Math.max(1, pagination.page - 1) })}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>

              {buildPageItems(pagination.page, pagination.totalPages).map((page) => (
                <Button
                  key={page}
                  type="button"
                  size="sm"
                  variant={page === pagination.page ? "default" : "ghost"}
                  onClick={() => navigate({ ...filters, page })}
                >
                  {page}
                </Button>
              ))}

              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!pagination.hasNextPage || isPending}
                onClick={() => navigate({ ...filters, page: pagination.page + 1 })}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {previewRow ? (
        <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/30 backdrop-blur-sm" onClick={() => setPreviewId(null)}>
          <aside
            className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-700">Case Preview</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-950">{previewRow.orderNumber}</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {previewRow.address1}, {previewRow.city}, {previewRow.stateCode} {previewRow.postalCode}
                </p>
              </div>
              <Button type="button" size="icon" variant="ghost" onClick={() => setPreviewId(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <PreviewMetric label="Client" value={previewRow.clientName} />
              <PreviewMetric label="Work Type" value={previewRow.serviceType.replaceAll("_", " ")} />
              <PreviewMetric label="Contractor" value={previewRow.contractorName} />
              <PreviewMetric label="Coordinator" value={previewRow.coordinatorName} />
              <PreviewMetric label="Due Date" value={formatDate(previewRow.dueDate)} />
              <PreviewMetric label="Updated" value={formatDateTime(previewRow.updatedAt)} />
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <StatusBadge value={previewRow.priority} />
              <StatusBadge value={previewRow.status} />
              <StatusBadge value={previewRow.bidStatus} />
              <StatusBadge value={previewRow.invoiceStatus} />
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <PreviewMetric label="Photos" value={`${previewRow.photoCount}`} />
              <PreviewMetric label="History" value={`${previewRow.historyCount}`} />
              <PreviewMetric
                label="Approved Amount"
                value={formatCurrency((previewRow.approvedAmountCents ?? 0) / 100)}
              />
            </div>

            <div className="mt-6 rounded-3xl border border-border bg-slate-50/70 p-4">
              <p className="text-sm font-semibold text-slate-900">Latest Activity</p>
              <p className="mt-2 text-sm text-muted-foreground">{previewRow.lastActivitySummary}</p>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <Button asChild>
                <Link href={`/work-orders/${previewRow.id}`}>
                  <Eye className="h-4 w-4" />
                  Open Case File
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href={`/work-orders/${previewRow.id}`} target="_blank" rel="noreferrer">
                  <ExternalLink className="h-4 w-4" />
                  New Tab
                </Link>
              </Button>
              <Button type="button" variant="outline" onClick={() => printRows([previewRow])}>
                <Printer className="h-4 w-4" />
                Print Summary
              </Button>
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}

function SortableHeader({
  label,
  onClick,
  active,
  direction
}: {
  label: string;
  onClick: () => void;
  active: boolean;
  direction: "asc" | "desc";
}) {
  return (
    <th className="px-4 py-3">
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "inline-flex items-center gap-2 font-medium text-slate-600 transition hover:text-slate-950",
          active && "text-slate-950"
        )}
      >
        {label}
        <span className="text-xs">{active ? (direction === "asc" ? "↑" : "↓") : "↕"}</span>
      </button>
    </th>
  );
}

function RowQuickActions({
  row,
  onPrint
}: {
  row: WorkOrderListItem;
  onPrint: () => void;
}) {
  return (
    <details className="relative">
      <summary className="list-none">
        <span className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-card px-3 text-sm font-medium hover:bg-muted">
          Actions
        </span>
      </summary>
      <div className="absolute left-0 z-10 mt-2 w-64 rounded-2xl border border-border bg-white p-2 shadow-xl">
        <QuickActionLink href={`/work-orders/${row.id}`} label="View" icon={<Eye className="h-4 w-4" />} />
        <QuickActionLink
          href={`/work-orders/${row.id}`}
          label="Open In New Tab"
          target="_blank"
          rel="noreferrer"
          icon={<ExternalLink className="h-4 w-4" />}
        />
        <QuickActionLink
          href={`/work-orders/${row.id}?tab=overview&focus=assignment`}
          label={row.currentContractorId ? "Reassign Contractor" : "Assign Contractor"}
          icon={<UserRoundPlus className="h-4 w-4" />}
        />
        <QuickActionLink
          href={`/work-orders/${row.id}?tab=overview&focus=tasks`}
          label="Add Task"
          icon={<ListTodo className="h-4 w-4" />}
        />
        <QuickActionLink
          href={`/work-orders/${row.id}?tab=messages`}
          label="Message"
          icon={<MessageSquare className="h-4 w-4" />}
        />
        <QuickActionLink
          href={`/work-orders/${row.id}?tab=bids`}
          label="Create Bid"
          icon={<CircleDollarSign className="h-4 w-4" />}
        />
        <QuickActionLink
          href={`/work-orders/${row.id}?tab=qc-review`}
          label="Mark For QC"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
        <button
          type="button"
          onClick={onPrint}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-muted"
        >
          <Printer className="h-4 w-4" />
          Print Summary
        </button>
      </div>
    </details>
  );
}

function QuickActionLink({
  href,
  label,
  icon,
  target,
  rel
}: {
  href: string;
  label: string;
  icon: ReactNode;
  target?: string;
  rel?: string;
}) {
  return (
    <Link
      href={href}
      target={target}
      rel={rel}
      className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-muted"
    >
      {icon}
      {label}
    </Link>
  );
}

function PreviewMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-3">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
      <p className="mt-2 text-sm font-medium text-slate-950">{value}</p>
    </div>
  );
}

function MobileValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium text-slate-950">{value}</span>
    </div>
  );
}

function toggleSort(filters: WorkOrderFilters, sortBy: WorkOrderListPagination["sortBy"]): WorkOrderFilters {
  const nextDirection =
    filters.sortBy === sortBy ? (filters.sortDir === "asc" ? "desc" : "asc") : sortBy === "dueDate" ? "asc" : "desc";

  return {
    ...filters,
    sortBy,
    sortDir: nextDirection,
    page: 1
  };
}

function rowToneClassName(row: WorkOrderListItem) {
  if (row.dueState === "overdue") {
    return "bg-rose-50/80";
  }

  if (row.priority === "EMERGENCY" || row.priority === "RUSH") {
    return "bg-amber-50/70";
  }

  if (!row.currentContractorId) {
    return "bg-sky-50/70";
  }

  if (row.dueState === "today") {
    return "bg-orange-50/70";
  }

  return "bg-white";
}

function dueVariant(dueState: WorkOrderListItem["dueState"]) {
  if (dueState === "overdue") {
    return "danger" as const;
  }

  if (dueState === "today") {
    return "warning" as const;
  }

  if (dueState === "upcoming") {
    return "info" as const;
  }

  return "default" as const;
}

function formatDueState(dueState: WorkOrderListItem["dueState"]) {
  return dueState === "none" ? "No due date" : dueState.replaceAll("_", " ");
}

function formatDate(value?: string | null) {
  if (!value) {
    return "N/A";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(new Date(value));
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));
}

function buildPageItems(page: number, totalPages: number) {
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  const values: number[] = [];

  for (let current = start; current <= end; current += 1) {
    values.push(current);
  }

  return values;
}

function downloadBlob(content: string, fileName: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}
