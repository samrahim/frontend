import React, { useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Box,
  Card,
  Flex,
  Text,
  Badge,
  Button,
  Grid,
  Divider,
  Spinner,
} from "theme-ui";
import {
  Calendar,
  CreditCard,
  User,
  CheckCircle2,
  Clock,
  Receipt,
  FileText,
  AlertTriangle,
  AlertCircle,
} from "lucide-react";
import { useEnrollemntInfoQuery } from "../graphql";
import { Layout } from "../components/Layout";

const normalizeHex = (color: number | string | null | undefined): string => {
  if (color === null || color === undefined) return "#16a34a";

  if (typeof color === "string") {
    let clean = color.trim();
    if (!clean.startsWith("#")) clean = "#" + clean;
    if (clean.length === 9) clean = clean.slice(0, 7);
    return /^#[0-9A-Fa-f]{6}$/.test(clean) ? clean : "#16a34a";
  }

  if (typeof color === "number") {
    const hex = color.toString(16).padStart(6, "0");
    return `#${hex}`;
  }

  return "#16a34a";
};

type Edge = NonNullable<
  NonNullable<
    ReturnType<typeof useEnrollemntInfoQuery>["data"]
  >["courseEnrollments"]["edges"]
>[number];

export type CourseEnrollmentNode = NonNullable<NonNullable<Edge>["node"]>;

interface StudentEnrollmentCardProps {
  onRecordPayment?: (enrollmentNode: CourseEnrollmentNode) => void;
}

export const StudentEnrollmentCard: React.FC<StudentEnrollmentCardProps> = ({
  onRecordPayment,
}) => {
  const { t } = useTranslation();

  const { groupId, studentId } = useParams<{
    groupId: string;
    studentId: string;
  }>();

  const { data, loading, error } = useEnrollemntInfoQuery({
    variables: {
      where: {
        and: [
          {
            hasStudentWith: [
              {
                id: studentId,
              },
            ],
            hasGroupWith: [
              {
                id: groupId,
              },
            ],
          },
        ],
      },
    },
    skip: !groupId || !studentId,
    fetchPolicy: "cache-and-network",
  });

  if (loading) {
    return (
      <Flex
        sx={{
          justifyContent: "center",
          alignItems: "center",
          p: 5,
          gap: 2,
        }}
      >
        <Spinner size={32} color="primary" />
        <Text sx={{ fontSize: 1, color: "subtle" }}>
          {t("groups.loadingDetails")}
        </Text>
      </Flex>
    );
  }

  if (error) {
    return (
      <Card
        sx={{
          p: 4,
          m: 3,
          bg: "tableBackground",
          border: "1px solid",
          borderColor: "danger",
          borderRadius: "md",
        }}
      >
        <Flex sx={{ alignItems: "center", gap: 2, color: "danger", mb: 2 }}>
          <AlertTriangle size={20} />
          <Text sx={{ fontWeight: "bold", fontSize: 2 }}>
            {t("groups.errorFetchingTitle")}
          </Text>
        </Flex>
        <Text sx={{ fontSize: 1, color: "text", mb: 3 }}>{error.message}</Text>
      </Card>
    );
  }

  const rawNode = data?.courseEnrollments?.edges?.[0]?.node;
  const enrollmentNode: CourseEnrollmentNode | undefined = rawNode ?? undefined;

  if (!enrollmentNode) {
    return (
      <Card
        sx={{
          p: 4,
          m: 3,
          bg: "tableBackground",
          border: "1px dashed",
          borderColor: "border",
          borderRadius: "md",
          textAlign: "center",
        }}
      >
        <FileText size={32} style={{ opacity: 0.4 }} />
        <Text sx={{ fontSize: 2, fontWeight: "heading", mt: 2, color: "text" }}>
          {t("groups.noEnrollmentTitle")}
        </Text>
        <Text sx={{ fontSize: 1, color: "subtle", mt: 1 }}>
          {t("groups.studentLabel")} #{studentId} {t("groups.isNotEnrolledIn")}{" "}
          {t("groups.groupLabel")} #{groupId}.
        </Text>
      </Card>
    );
  }

  return (
    <Layout>
      <StudentEnrollmentView
        enrollment={enrollmentNode}
        onRecordPayment={onRecordPayment}
      />
    </Layout>
  );
};

const StudentEnrollmentView: React.FC<{
  enrollment: CourseEnrollmentNode;
  onRecordPayment?: (enrollmentNode: CourseEnrollmentNode) => void;
}> = ({ enrollment, onRecordPayment }) => {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState<"schedule" | "invoices">(
    "schedule"
  );

  const pad = (n: number) => String(n).padStart(2, "0");

  const formatDate = (value?: Date | string | number | null) => {
    if (!value) return "";

    const date = new Date(value);
    if (isNaN(date.getTime())) return "";

    return `${pad(date.getDate())}-${pad(
      date.getMonth() + 1
    )}-${date.getFullYear()}`;
  };

  const formatWeekday = (value?: Date | string | number | null) => {
    if (!value) return "";

    const date = new Date(value);
    if (isNaN(date.getTime())) return "";

    const locale =
      i18n.language === "ar"
        ? "ar-DZ"
        : i18n.language === "fr"
        ? "fr-FR"
        : "en-US";

    return date.toLocaleDateString(locale, { weekday: "long" });
  };

  const {
    student,
    group,
    paymentPlans = [],
    invoices = [],
    discount,
    startAt,
    endAt,
  } = enrollment;

  const totalAmountDue =
    invoices?.reduce((acc, inv) => acc + (inv?.amountDue || 0), 0) || 0;
  const totalAmountPaid =
    invoices?.reduce((acc, inv) => acc + (inv?.amountPaid || 0), 0) || 0;
  const remainingBalance = totalAmountDue - totalAmountPaid;

  const getStatusBadge = () => {
    if (remainingBalance <= 0 && totalAmountDue > 0) {
      return <Badge variant="success">{t("groups.fullyPaid")}</Badge>;
    }
    if (totalAmountPaid > 0) {
      return <Badge variant="warning">{t("groups.partiallyPaid")}</Badge>;
    }
    return <Badge variant="danger">{t("groups.pendingPayment")}</Badge>;
  };

  return (
    <Card
      sx={{
        m: 3,
        bg: "tableBackground",
        borderRadius: "lg",
        border: "1px solid",
        borderColor: "border",
        boxShadow: "sm",
        overflow: "hidden",
      }}
    >
      {/* 1. Header Banner */}
      <Box
        sx={{
          p: 3,
          bg: "primaryLight",
          borderBottom: "1px solid",
          borderColor: "border",
          borderLeft: "6px solid",
          borderLeftColor: normalizeHex(group?.color) || "primary",
        }}
      >
        <Flex sx={{ justifyContent: "space-between", alignItems: "center" }}>
          <Flex sx={{ alignItems: "center", gap: 2 }}>
            <Box
              sx={{
                p: 2,
                borderRadius: "full",
                bg: "primary",
                color: "white",
                display: "flex",
              }}
            >
              <User size={18} />
            </Box>
            <Box>
              <Text sx={{ fontSize: 2, fontWeight: "bold", color: "text" }}>
                {student?.firstName || ""} {student?.lastName || ""}
              </Text>
              <Text sx={{ fontSize: 0, color: "subtle" }}>
                {t("groups.groupLabel")}: <strong>{group?.name}</strong> •{" "}
                {t("groups.billingLabel")}:{" "}
                <strong style={{ textTransform: "capitalize" }}>
                  {group?.billingUnit}
                </strong>
              </Text>
            </Box>
          </Flex>

          <Flex sx={{ alignItems: "center", gap: 2 }}>
            {getStatusBadge()}
            {discount ? (
              <Badge variant="info">
                {t("groups.discountLabel")}: {discount}%
              </Badge>
            ) : null}
          </Flex>
        </Flex>
      </Box>

      {/* 2. Key Summary Grid */}
      <Grid columns={[1, 3]} sx={{ p: 3, bg: "tableRowStripe", gap: 3 }}>
        <Box>
          <Text sx={{ fontSize: 0, color: "subtle" }}>
            {t("groups.enrollmentDuration")}
          </Text>
          <Flex sx={{ alignItems: "center", gap: 1, mt: 1 }}>
            <Calendar size={14} />
            <Text sx={{ fontSize: 1, fontWeight: "heading" }}>
              {formatDate(startAt)} -{" "}
              {endAt ? formatDate(endAt) : t("groups.ongoing")}
            </Text>
          </Flex>
        </Box>

        <Box>
          <Text sx={{ fontSize: 0, color: "subtle" }}>
            {t("groups.totalDuePaid")}
          </Text>
          <Text sx={{ fontSize: 1, fontWeight: "heading", color: "text" }}>
            ${totalAmountDue.toFixed(2)} /{" "}
            <span style={{ color: "var(--theme-ui-colors-success, #10B981)" }}>
              ${totalAmountPaid.toFixed(2)}
            </span>
          </Text>
        </Box>

        <Box sx={{ textAlign: ["left", "right"] }}>
          <Text sx={{ fontSize: 0, color: "subtle" }}>
            {t("groups.remainingBalance")}
          </Text>
          <Text
            sx={{
              fontSize: 2,
              fontWeight: "bold",
              color: remainingBalance > 0 ? "danger" : "success",
            }}
          >
            ${remainingBalance.toFixed(2)}
          </Text>
        </Box>
      </Grid>

      <Divider sx={{ my: 0, borderColor: "border" }} />

      {/* 3. Tab Navigation */}
      <Flex
        sx={{
          bg: "muted",
          borderBottom: "1px solid",
          borderColor: "border",
        }}
      >
        <Button
          onClick={() => setActiveTab("schedule")}
          sx={{
            bg: activeTab === "schedule" ? "tableBackground" : "transparent",
            color: activeTab === "schedule" ? "primary" : "text",
            borderRadius: 0,
            py: 2,
            px: 3,
            fontSize: 1,
            fontWeight: "heading",
            borderBottom: activeTab === "schedule" ? "2px solid" : "none",
            borderColor: "primary",
            "&:hover": { bg: "tableRowHover" },
          }}
        >
          <Flex sx={{ alignItems: "center", gap: 2 }}>
            <Clock size={16} />
            {group?.billingUnit === "monthly"
              ? t("groups.monthlyPaymentSchedule")
              : t("groups.paymentPlan")}
          </Flex>
        </Button>

        <Button
          onClick={() => setActiveTab("invoices")}
          sx={{
            bg: activeTab === "invoices" ? "tableBackground" : "transparent",
            color: activeTab === "invoices" ? "primary" : "text",
            borderRadius: 0,
            py: 2,
            px: 3,
            fontSize: 1,
            fontWeight: "heading",
            borderBottom: activeTab === "invoices" ? "2px solid" : "none",
            borderColor: "primary",
            "&:hover": { bg: "tableRowHover" },
          }}
        >
          <Flex sx={{ alignItems: "center", gap: 2 }}>
            <Receipt size={16} />
            {t("groups.invoicesAndReceipts")} ({invoices?.length || 0})
          </Flex>
        </Button>
      </Flex>

      {/* 4. Tab Body Content */}
      <Box sx={{ p: 3 }}>
        {activeTab === "schedule" && (
          <Box>
            {group?.billingUnit === "monthly" ? (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <Text
                  sx={{
                    fontSize: 1,
                    fontWeight: "heading",
                    mb: 2,
                    color: "text",
                  }}
                >
                  {t("groups.expectedMonthlyDueDates")}
                </Text>
                {paymentPlans && paymentPlans.length > 0 ? (
                  paymentPlans.map((plan, idx) => {
                    const dueDate = new Date(plan?.dueDate);
                    const isPastDue = new Date() > dueDate;

                    return (
                      <Flex
                        key={idx}
                        sx={{
                          justifyContent: "space-between",
                          alignItems: "center",
                          p: 2,
                          px: 3,
                          borderRadius: "base",
                          bg: "tableRowStripe",
                          border: "1px solid",
                          borderColor: "tableBorder",
                          "&:hover": { bg: "tableRowHover" },
                        }}
                      >
                        <Flex sx={{ alignItems: "center", gap: 3 }}>
                          <Box
                            sx={{
                              width: 32,
                              height: 32,
                              borderRadius: "full",
                              bg: "primaryLight",
                              color: "primary",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontWeight: "bold",
                              fontSize: 0,
                            }}
                          >
                            {t("groups.monthPrefix")}
                            {plan?.monthIndex || idx + 1}
                          </Box>

                          <Box>
                            <Text sx={{ fontSize: 1, fontWeight: "heading" }}>
                              {formatDate(dueDate)}
                            </Text>
                            <Text sx={{ fontSize: 0, color: "subtle" }}>
                              {formatWeekday(dueDate)}
                            </Text>
                          </Box>
                        </Flex>

                        <Flex sx={{ alignItems: "center", gap: 3 }}>
                          <Text sx={{ fontSize: 1, fontWeight: "bold" }}>
                            ${plan?.amount ? plan.amount.toFixed(2) : "0.00"}
                          </Text>
                          {isPastDue ? (
                            <Badge variant="danger">
                              <Flex sx={{ alignItems: "center", gap: 1 }}>
                                <AlertCircle size={12} /> {t("groups.overdue")}
                              </Flex>
                            </Badge>
                          ) : (
                            <Badge variant="info">{t("groups.upcoming")}</Badge>
                          )}
                        </Flex>
                      </Flex>
                    );
                  })
                ) : (
                  <Text sx={{ fontSize: 1, color: "subtle" }}>
                    {t("groups.noMonthlyPlan")}
                  </Text>
                )}
              </Box>
            ) : (
              <Box
                sx={{
                  p: 3,
                  textAlign: "center",
                  bg: "tableRowStripe",
                  borderRadius: "md",
                }}
              >
                <FileText size={24} style={{ opacity: 0.5 }} />
                <Text sx={{ fontSize: 1, color: "subtle", mt: 1 }}>
                  {t("groups.nonMonthlyBillingNote")}{" "}
                  <strong>{group?.billingUnit}</strong>{" "}
                  {t("groups.billingSuffix")}
                </Text>
              </Box>
            )}
          </Box>
        )}

        {activeTab === "invoices" && (
          <Box>
            {invoices && invoices.length > 0 ? (
              invoices.map((inv) => {
                if (!inv) return null;
                const isPaid = (inv.amountPaid || 0) >= (inv.amountDue || 0);
                return (
                  <Box
                    key={inv.id}
                    sx={{
                      p: 3,
                      mb: 2,
                      borderRadius: "base",
                      border: "1px solid",
                      borderColor: "tableBorder",
                      bg: "tableBackground",
                    }}
                  >
                    <Flex
                      sx={{
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <Flex sx={{ alignItems: "center", gap: 2 }}>
                        {isPaid ? (
                          <CheckCircle2
                            size={18}
                            color="var(--theme-ui-colors-success, #10B981)"
                          />
                        ) : (
                          <Clock
                            size={18}
                            color="var(--theme-ui-colors-warning, #D97706)"
                          />
                        )}
                        <Text sx={{ fontSize: 1, fontWeight: "heading" }}>
                          {t("groups.invoicePrefix")} #{inv.id.slice(-6)}
                        </Text>
                      </Flex>

                      <Text sx={{ fontSize: 1, fontWeight: "bold" }}>
                        ${inv.amountPaid?.toFixed(2) || "0.00"} / $
                        {inv.amountDue?.toFixed(2) || "0.00"}
                      </Text>
                    </Flex>

                    {inv.transactions && inv.transactions.length > 0 && (
                      <Box
                        sx={{
                          mt: 2,
                          pt: 2,
                          borderTop: "1px dashed",
                          borderColor: "tableBorder",
                        }}
                      >
                        <Text
                          sx={{
                            fontSize: 0,
                            fontWeight: "heading",
                            color: "subtle",
                            mb: 1,
                          }}
                        >
                          {t("groups.transactionsLabel")}
                        </Text>
                        {inv.transactions.map((tx, tIdx) => {
                          if (!tx) return null;
                          return (
                            <Flex
                              key={tIdx}
                              sx={{
                                justifyContent: "space-between",
                                fontSize: 0,
                                color: "text",
                                py: 0.5,
                              }}
                            >
                              <Text sx={{ color: "subtle" }}>
                                {tx.note || t("groups.paymentReceived")}
                                {tx.cashier &&
                                  ` (${t("groups.cashierLabel")}: ${
                                    tx.cashier.firstName
                                  })`}
                              </Text>
                              <Text
                                sx={{
                                  fontWeight: "bold",
                                  color: "success",
                                }}
                              >
                                +${tx.amount?.toFixed(2) || "0.00"}
                              </Text>
                            </Flex>
                          );
                        })}
                      </Box>
                    )}
                  </Box>
                );
              })
            ) : (
              <Text sx={{ fontSize: 1, color: "subtle" }}>
                {t("groups.noInvoicesRecorded")}
              </Text>
            )}
          </Box>
        )}
      </Box>

      {/* 5. Footer Quick Action */}
      {onRecordPayment && remainingBalance > 0 && (
        <Flex
          sx={{
            p: 3,
            bg: "tableRowStripe",
            borderTop: "1px solid",
            borderColor: "border",
            justifyContent: "flex-end",
          }}
        >
          <Button
            variant="primary"
            onClick={() => onRecordPayment(enrollment)}
            sx={{ display: "flex", alignItems: "center", gap: 2 }}
          >
            <CreditCard size={16} /> {t("groups.recordPayment")}
          </Button>
        </Flex>
      )}
    </Card>
  );
};

export default StudentEnrollmentCard;
