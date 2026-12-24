import { useEffect, useState } from "react";
import { Box, Flex, Input, Select } from "theme-ui";
import { t } from "i18next";
import { Layout } from "../components/Layout";
import { PageLayout } from "../components/PageLayout";
import { StudentInvoiceTable } from "../components/StudentInvoiceTable";
import { StudentInvoiceStatus } from "../graphql";

export type StudentInvoiceStatusFilter = "" | StudentInvoiceStatus;

export function StudentInvoicesPage() {
  const [filters, setFilters] = useState<{
    search: string;
    status: StudentInvoiceStatusFilter;
  }>({
    search: "",
    status: "",
  });

  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 300);

    return () => clearTimeout(timer);
  }, [filters.search]);

  return (
    <Layout>
      <PageLayout
        title={t("invoices.title") || "Student Invoices"}
        description={
          t("invoices.description") ||
          "View and manage student invoice balances and payment status."
        }
        icon="🧾"
      >
        <Box
          sx={{
            p: 3,
            mb: 3,
            bg: "muted",
            borderRadius: 8,
            border: "1px solid",
            borderColor: "border",
          }}
        >
          <Flex sx={{ gap: 3, flexWrap: "wrap" }}>
            <Input
              placeholder={t("invoices.searchPlaceholder")}
              value={filters.search}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, search: e.target.value }))
              }
              sx={{
                flex: ["1 1 100%", "2 1 65%"],
                minWidth: 240,
              }}
            />

            <Select
              value={filters.status}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  status: e.target.value as StudentInvoiceStatusFilter,
                }))
              }
              sx={{
                flex: ["1 1 100%", "1 1 30%"],
                minWidth: 180,
              }}
            >
              <option value="">
                {t("common.allStatus") || "All Statuses"}
              </option>
              <option value={StudentInvoiceStatus.Paid}>
                {t("groups.fullyPaid") || "Paid"}
              </option>
              <option value={StudentInvoiceStatus.PartiallyPaid}>
                {t("groups.partiallyPaid") || "Partial"}
              </option>
              <option value={StudentInvoiceStatus.Unpaid}>
                {t("groups.unpaid") || "Unpaid"}
              </option>
            </Select>
          </Flex>
        </Box>

        <StudentInvoiceTable search={debouncedSearch} status={filters.status} />
      </PageLayout>
    </Layout>
  );
}
