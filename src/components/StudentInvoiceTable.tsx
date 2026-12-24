import { useEffect, useMemo, useState } from "react";
import { Box, Button, Divider, Flex, Input, Text } from "theme-ui";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { t } from "i18next";
import i18n from "../i18n/i18n";
import {
  StudentInvoiceEdge,
  StudentInvoiceStatus,
  usePayInvoiceMutation,
  useStudentInvoicesQuery,
} from "../graphql";
import { printInvoice } from "../utils/printInvoice";
import { useNotifications } from "../providers/NotificationProvider";
import type { StudentInvoiceStatusFilter } from "../pages/StudentInvoicespage";

interface StudentInvoiceTableProps {
  search: string;
  status: StudentInvoiceStatusFilter;
}

interface StudentInvoiceRow {
  id: string;
  studentId: string;
  studentName: string;
  amount: number;
  paidAmount: number;
  remaining: number;
  status: StudentInvoiceStatus;
  parentName: string;
}

const columnHelper = createColumnHelper<StudentInvoiceRow>();

function normalizeStatus(raw?: string | null): StudentInvoiceStatus {
  const normalized = (raw ?? "").replace(/[_\s-]/g, "").toLowerCase();
  if (normalized === "paid") return StudentInvoiceStatus.Paid;
  if (normalized === "partial" || normalized === "partiallypaid") {
    return StudentInvoiceStatus.PartiallyPaid;
  }
  if (normalized === "cancelled" || normalized === "canceled") {
    return StudentInvoiceStatus.Cancelled;
  }
  return StudentInvoiceStatus.Unpaid;
}

export function StudentInvoiceTable({
  search,
  status,
}: StudentInvoiceTableProps) {
  const limit = 10;
  const [after, setAfter] = useState<string | null>(null);
  const [cursorHistory, setCursorHistory] = useState<string[]>([]);
  const [page, setPage] = useState(1);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] =
    useState<StudentInvoiceRow | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>("");
  const [paymentNote, setPaymentNote] = useState<string>("");

  const { addNotification } = useNotifications();
  const [payInvoice, { loading: isPaying }] = usePayInvoiceMutation();

  const where = useMemo(() => {
    const w: Record<string, unknown> = {};

    const trimmed = search.trim();
    if (trimmed) {
      w.hasStudentWith = {
        or: [
          { firstNameContainsFold: trimmed },
          { lastNameContainsFold: trimmed },
          {
            hasParentWith: {
              or: [
                { firstNameContainsFold: trimmed },
                { lastNameContainsFold: trimmed },
              ],
            },
          },
        ],
      };
    }

    if (status) {
      w.status = status;
    }

    return Object.keys(w).length > 0 ? w : undefined;
  }, [search, status]);

  const { data, loading, refetch } = useStudentInvoicesQuery({
    variables: {
      first: limit,
      after,
      where,
    },
    notifyOnNetworkStatusChange: true,
  });

  useEffect(() => {
    setAfter(null);
    setCursorHistory([]);
    setPage(1);
  }, [search, status]);

  const { rows, edges, pageInfo, totalCount } = useMemo(() => {
    const connection = data?.studentInvoices;
    const rawEdges = (connection?.edges ?? []).filter(
      (edge): edge is StudentInvoiceEdge => edge != null && edge.node != null
    );

    const mappedRows: StudentInvoiceRow[] = rawEdges.map((edge) => {
      const node = edge.node!;
      const amount = node.amount ?? 0;
      const paidAmount = node.paidAmount ?? 0;
      const remaining = node.remaining ?? Math.max(0, amount - paidAmount);
      const student = node.student;
      const parent = student?.parent;
      return {
        id: node.id,
        studentId: student?.id ?? "",
        studentName: student
          ? `${student.firstName ?? ""} ${student.lastName ?? ""}`.trim()
          : "-",
        amount,
        paidAmount,
        remaining,
        status: normalizeStatus(node.status),
        parentName: parent
          ? `${parent.firstName ?? ""} ${parent.lastName ?? ""}`.trim()
          : "-",
      };
    });

    return {
      rows: mappedRows,
      edges: rawEdges,
      pageInfo: connection?.pageInfo,
      totalCount: connection?.totalCount ?? 0,
    };
  }, [data]);

  const hasNext = Boolean(pageInfo?.hasNextPage && pageInfo?.endCursor);
  const hasPrev = cursorHistory.length > 0;
  const isRTL = i18n.dir() === "rtl";

  const handleNext = () => {
    if (!hasNext || loading || !pageInfo?.endCursor) return;
    setCursorHistory((prev) => [...prev, after ?? ""]);
    setAfter(pageInfo.endCursor);
    setPage((p) => p + 1);
  };

  const handlePrev = () => {
    if (!hasPrev || loading) return;
    const nextHistory = [...cursorHistory];
    const previousCursor = nextHistory.pop() ?? "";
    setCursorHistory(nextHistory);
    setAfter(previousCursor || null);
    setPage((p) => Math.max(1, p - 1));
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setSelectedInvoice(null);
    setPaymentAmount("");
    setPaymentNote("");
  };

  const handleConfirmPayment = async () => {
    if (!selectedInvoice || isPaying) return;

    const numericAmount = Number(paymentAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      // addNotification?.({
      //   type: "error",
      //   message: t("payment.invalidAmount") || "Enter a valid payment amount.",
      // });
      return;
    }

    try {
      await payInvoice({
        variables: {
          studentID: selectedInvoice.studentId,
          amount: numericAmount,
          note: paymentNote.trim() || undefined,
        },
      });

      await refetch();

      // addNotification?.({
      //   type: "success",
      //   message: t("payment.success") || "Invoice updated.",
      // });

      closeDialog();
    } catch (err) {
      // addNotification?.({
      //   type: "error",
      //   message:
      //     err instanceof Error
      //       ? err.message
      //       : t("payment.error") || "Failed to record payment.",
      // });
    }
  };

  const columns = useMemo(
    () => [
      columnHelper.accessor("studentName", {
        header: () => t("students.name"),
      }),
      columnHelper.accessor("amount", {
        header: () => t("invoices.amountDue") || "Amount",
      }),
      columnHelper.accessor("paidAmount", {
        header: () => t("invoices.amountpaid"),
      }),
      columnHelper.accessor("remaining", {
        header: () => t("invoices.remaining") || "Remaining",
      }),
      columnHelper.accessor("status", {
        header: () => t("session.status"),
        cell: (info) => {
          const val = info.getValue();
          if (val === StudentInvoiceStatus.Paid) {
            return `✅ ${t("groups.fullyPaid") || "Paid"}`;
          }
          if (val === StudentInvoiceStatus.PartiallyPaid) {
            return `🟡 ${t("groups.partiallyPaid") || "Partial"}`;
          }

          return `❌ ${t("groups.unpaid") || "Unpaid"}`;
        },
      }),
      columnHelper.accessor("parentName", {
        header: () => t("parents.parent") || "Parent",
      }),
      columnHelper.display({
        id: "actions",
        header: () => t("common.actions"),
        cell: (info) => {
          const row = info.row.original;
          const isCancelled = row.status === StudentInvoiceStatus.Cancelled;
          const isPaid =
            row.remaining <= 0 || row.status === StudentInvoiceStatus.Paid;
          const isPayDisabled = isPaid || isCancelled;

          return (
            <Flex sx={{ gap: 2 }}>
              <Button
                type="button"
                disabled={isPayDisabled}
                onClick={() => {
                  if (isPayDisabled) return;
                  setSelectedInvoice(row);
                  setPaymentAmount(String(row.remaining));
                  setPaymentNote("");
                  setIsDialogOpen(true);
                }}
                sx={{
                  px: 3,
                  py: 2,
                  bg: isPayDisabled ? "muted" : "primary",
                  color: "white",
                  fontSize: 0,
                  fontWeight: 500,
                  cursor: isPayDisabled ? "not-allowed" : "pointer",
                  borderRadius: "md",
                  border: "none",
                  opacity: isPayDisabled ? 0.6 : 1,
                }}
              >
                {isCancelled
                  ? t("invoices.cancelled") || "Cancelled"
                  : isPaid
                  ? t("invoices.paid") || "Paid"
                  : t("invoices.pay") || "Pay"}
              </Button>

              <Button
                type="button"
                onClick={() => printInvoice([row])}
                sx={{
                  px: 3,
                  py: 2,
                  bg: "secondary",
                  color: "white",
                  fontSize: 0,
                  fontWeight: 500,
                  cursor: "pointer",
                  borderRadius: "md",
                  border: "none",
                }}
              >
                {t("invoices.print")}
              </Button>
            </Flex>
          );
        },
      }),
    ],
    []
  );

  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const totalColumns = columns.length;

  return (
    <Box
      sx={{
        overflowX: "auto",
        mb: 2,
        mt: 4,
        direction: isRTL ? "rtl" : "ltr",
        flex: 1,
        width: "100%",
        bg: "tableBackground",
        p: 3,
        borderRadius: "md",
        border: "1px solid",
        borderColor: "border",
      }}
    >
      {isDialogOpen && selectedInvoice && (
        <Box
          sx={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            bg: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <Box
            sx={{
              width: "100%",
              maxWidth: "400px",
              p: 4,
              borderRadius: "lg",
              bg: "background",
              color: "text",
              border: "1px solid",
              borderColor: "muted",
              boxShadow: "0px 10px 25px rgba(0, 0, 0, 0.15)",
            }}
          >
            <Text
              sx={{ fontSize: 3, fontWeight: "bold", mb: 2, display: "block" }}
            >
              {t("payment.confirmTitle") || "Confirm Payment"}
            </Text>
            <Text
              sx={{
                fontSize: 1,
                color: "text",
                opacity: 0.8,
                mb: 3,
                display: "block",
              }}
            >
              {selectedInvoice.studentName} —{" "}
              {t("invoices.remaining") || "Remaining"}:{" "}
              {selectedInvoice.remaining}
            </Text>
            <Box sx={{ mb: 3 }}>
              <Text
                sx={{ fontSize: 1, fontWeight: 500, mb: 1, display: "block" }}
              >
                {t("invoices.amount") || "Amount"}
              </Text>
              <Input
                type="number"
                step="any"
                min="0"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                sx={{
                  width: "100%",
                  p: 2,
                  borderRadius: "md",
                  border: "1px solid",
                  borderColor: "muted",
                  bg: "background",
                  color: "text",
                }}
              />
            </Box>

            <Box sx={{ mb: 4 }}>
              <Text
                sx={{ fontSize: 1, fontWeight: 500, mb: 1, display: "block" }}
              >
                {t("payment.note") || "Note (optional)"}
              </Text>
              <Input
                type="text"
                value={paymentNote}
                onChange={(e) => setPaymentNote(e.target.value)}
                sx={{
                  width: "100%",
                  p: 2,
                  borderRadius: "md",
                  border: "1px solid",
                  borderColor: "muted",
                  bg: "background",
                  color: "text",
                }}
              />
            </Box>

            <Flex sx={{ justifyContent: "flex-end", gap: 3 }}>
              <Button
                type="button"
                disabled={isPaying}
                onClick={closeDialog}
                sx={{
                  px: 3,
                  py: 2,
                  bg: "transparent",
                  color: "text",
                  border: "1px solid",
                  borderColor: "muted",
                  borderRadius: "md",
                  cursor: isPaying ? "not-allowed" : "pointer",
                }}
              >
                {t("common.cancel") || "Cancel"}
              </Button>
              <Button
                type="button"
                disabled={isPaying}
                onClick={handleConfirmPayment}
                sx={{
                  px: 3,
                  py: 2,
                  bg: isPaying ? "muted" : "primary",
                  color: "white",
                  border: "none",
                  borderRadius: "md",
                  cursor: isPaying ? "not-allowed" : "pointer",
                }}
              >
                {isPaying
                  ? t("common.saving") || "Saving..."
                  : t("common.confirm") || "Confirm"}
              </Button>
            </Flex>
          </Box>
        </Box>
      )}

      <Box as="table" sx={{ width: "100%", borderCollapse: "collapse" }}>
        <Box as="thead">
          {table.getHeaderGroups().map((headerGroup) => (
            <Box as="tr" key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <Box
                  as="th"
                  key={header.id}
                  sx={{
                    bg: "tableHeaderBackground",
                    color: "tableHeaderText",
                    p: 3,
                    borderBottom: "2px solid",
                    borderColor: "tableBorder",
                    textAlign: isRTL ? "right" : "left",
                  }}
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                </Box>
              ))}
            </Box>
          ))}
        </Box>
        <Box as="tbody">
          {loading && rows.length === 0 ? (
            <Box as="tr">
              <td colSpan={totalColumns} style={{ padding: 0 }}>
                <Box
                  sx={{
                    p: 3,
                    textAlign: "center",
                    borderBottom: "1px solid",
                    borderColor: "tableBorder",
                    color: "tableText",
                  }}
                >
                  {t("invoices.loading") || "Loading student invoices..."}
                </Box>
              </td>
            </Box>
          ) : rows.length === 0 ? (
            <Box as="tr">
              <td colSpan={totalColumns} style={{ padding: 0 }}>
                <Box
                  sx={{
                    p: 3,
                    textAlign: "center",
                    borderBottom: "1px solid",
                    borderColor: "tableBorder",
                    color: "tableText",
                  }}
                >
                  {t("invoices.noRecords")}
                </Box>
              </td>
            </Box>
          ) : (
            table.getRowModel().rows.map((row) => (
              <Box
                as="tr"
                key={row.id}
                sx={{
                  opacity: loading ? 0.6 : 1,
                  transition: "opacity 0.2s ease, background-color 0.2s ease",
                  "&:hover": { bg: "tableRowHover" },
                  "&:nth-of-type(odd)": { bg: "tableRowStripe" },
                }}
              >
                {row.getVisibleCells().map((cell) => (
                  <Box
                    as="td"
                    key={cell.id}
                    sx={{
                      p: 3,
                      borderBottom: "1px solid",
                      borderColor: "tableBorder",
                      textAlign: isRTL ? "right" : "left",
                      fontSize: 2,
                      color: "tableText",
                    }}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </Box>
                ))}
              </Box>
            ))
          )}
        </Box>
      </Box>

      <Divider sx={{ my: 3 }} />

      <Flex sx={{ justifyContent: "space-between", alignItems: "center" }}>
        <Button
          type="button"
          onClick={handlePrev}
          disabled={!hasPrev || loading}
        >
          {t("common.previous")}
        </Button>
        <Text sx={{ fontSize: 2, fontWeight: "bold", color: "text" }}>
          Page {page} ({edges.length} / {totalCount})
        </Text>
        <Button
          type="button"
          onClick={handleNext}
          disabled={!hasNext || loading}
        >
          {t("common.next")}
        </Button>
      </Flex>
    </Box>
  );
}
