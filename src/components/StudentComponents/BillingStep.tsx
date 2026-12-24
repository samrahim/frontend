import { useEffect, useMemo, useRef } from "react";
import { Box, Button, Flex, Input, Label, Text } from "theme-ui";
import { useTranslation } from "react-i18next";
import { LuReceipt } from "react-icons/lu";
import { useSchoolQuery } from "../../graphql";

export interface PricingValues {
  amount: string;
  discountPercent: string;
  mode: "amount" | "percent";
}

interface BillingStepProps {
  selectedParent: any | null;
  pricing: PricingValues;
  onChangePricing: (next: PricingValues) => void;
  onBack: () => void;
  onSubmit: () => void;
  submitting: boolean;
}

export function BillingStep({
  selectedParent,
  pricing,
  onChangePricing,
  onBack,
  onSubmit,
  submitting,
}: BillingStepProps) {
  const { t } = useTranslation();
  const initializedRef = useRef(false);

  const children = useMemo(() => {
    if (!Array.isArray(selectedParent?.children)) return [];
    return selectedParent.children.filter(Boolean);
  }, [selectedParent]);

  const { data: schoolInfo } = useSchoolQuery();
  const defaultFee =
    schoolInfo?.infos?.edges?.[0]?.node?.defaultschoolfee ?? 300;

  // وضع الرسوم الافتراضية للمدرسة كقيمة ابتدائية في حقل المبلغ مرة واحدة عند التحميل
  useEffect(() => {
    if (!initializedRef.current && defaultFee > 0 && pricing.amount === "") {
      initializedRef.current = true;
      onChangePricing({
        ...pricing,
        amount: String(defaultFee),
        mode: "amount",
      });
    }
  }, [defaultFee, pricing, onChangePricing]);

  const numericDiscount = Math.min(
    100,
    Math.max(0, Number(pricing.discountPercent) || 0)
  );

  // المبلغ المعروض في الحقل: إذا كان الإدخال بالنسبة المئوية، نُظهر المبلغ بعد الخصم للمعاينة
  const displayedAmountInput =
    pricing.mode === "percent"
      ? String(Number((defaultFee * (1 - numericDiscount / 100)).toFixed(2)))
      : pricing.amount;

  const numericEnteredAmount = Number(pricing.amount) || 0;

  const subtotal = defaultFee;
  const finalAmount =
    pricing.mode === "percent"
      ? Math.max(0, subtotal * (1 - numericDiscount / 100))
      : Math.max(0, numericEnteredAmount);

  const discountValue = Math.max(0, subtotal - finalAmount);
  const effectiveDiscountPercent =
    pricing.mode === "percent"
      ? numericDiscount
      : subtotal > 0
      ? Math.max(0, ((subtotal - finalAmount) / subtotal) * 100)
      : 0;

  return (
    <>
      <Flex sx={{ alignItems: "center", gap: 3, mb: 4 }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            p: 2,
            bg: "muted",
            borderRadius: "md",
            color: "primary",
          }}
        >
          <LuReceipt size={28} />
        </Box>
        <Text as="h2" sx={{ fontSize: 4, fontWeight: "bold", color: "text" }}>
          {t("students.billingAndTuition") || "Billing & Tuition"}
        </Text>
      </Flex>

      {selectedParent && (
        <Box
          sx={{
            p: 3,
            mb: 4,
            borderRadius: "lg",
            border: "1px solid",
            borderColor: children.length > 0 ? "primary" : "border",
            bg: "muted",
          }}
        >
          <Text sx={{ fontWeight: "bold", display: "block", mb: 1 }}>
            {t("parents.parent")}: {selectedParent.firstName}{" "}
            {selectedParent.lastName}
          </Text>

          {children.length > 0 ? (
            <>
              <Text
                sx={{
                  fontSize: 1,
                  color: "primary",
                  mb: 2,
                  display: "block",
                }}
              >
                {t("students.siblingDiscountHint") ||
                  `This parent already has ${children.length} enrolled child(ren) — consider a sibling discount:`}
              </Text>
              <Flex sx={{ gap: 2, flexWrap: "wrap" }}>
                {children.map((child: any, idx: number) => (
                  <Box
                    key={child?.id ?? idx}
                    sx={{
                      px: 3,
                      py: 1,
                      borderRadius: "md",
                      bg: "background",
                      border: "1px solid",
                      borderColor: "border",
                      fontSize: 1,
                    }}
                  >
                    {child?.firstName} {child?.lastName}
                  </Box>
                ))}
              </Flex>
            </>
          ) : (
            <Text sx={{ fontSize: 1, color: "gray" }}>
              {t("students.noOtherChildren") ||
                "No other enrolled children found for this parent."}
            </Text>
          )}
        </Box>
      )}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: ["1fr", "1fr 1fr"],
          columnGap: 4,
          rowGap: 3,
          mb: 4,
        }}
      >
        {/* حقل المبلغ: يبدأ بالرسوم الافتراضية ويمكن تعديله يدوياً */}
        <Box>
          <Label htmlFor="pricingAmount" sx={{ fontWeight: "bold", mb: 2 }}>
            {t("invoices.amountDue") || "Amount"} *
          </Label>
          <Input
            id="pricingAmount"
            type="number"
            min="0"
            max={defaultFee}
            step="any"
            value={displayedAmountInput}
            onChange={(e) =>
              onChangePricing({
                amount: e.target.value,
                discountPercent: "0",
                mode: "amount",
              })
            }
            placeholder={String(defaultFee)}
          />
        </Box>

        {/* حقل نسبة الخصم: عند الكتابة فيه يظل المبلغ ظاهراً ويُرسل فقط discountPercent */}
        <Box>
          <Label htmlFor="discountPercent" sx={{ fontWeight: "bold", mb: 2 }}>
            {t("invoices.discountPercent") || "Discount (%)"}
          </Label>
          <Input
            id="discountPercent"
            type="number"
            min="0"
            max="100"
            step="any"
            value={pricing.discountPercent}
            onChange={(e) => {
              const val = e.target.value;
              const pct = Number(val) || 0;
              onChangePricing({
                amount: pricing.amount || String(defaultFee),
                discountPercent: val,
                mode: pct > 0 ? "percent" : "amount",
              });
            }}
            placeholder="0"
          />
        </Box>
      </Box>

      {/* ملخص الفاتورة */}
      <Box
        sx={{
          p: 3,
          mb: 4,
          borderRadius: "md",
          border: "1px solid",
          borderColor: "border",
        }}
      >
        <Flex sx={{ justifyContent: "space-between", mb: 1 }}>
          <Text sx={{ color: "gray" }}>
            {t("invoices.subtotal") || "Base Fee"}
          </Text>
          <Text sx={{ fontWeight: "bold" }}>{subtotal.toFixed(2)}</Text>
        </Flex>
        <Flex sx={{ justifyContent: "space-between", mb: 2 }}>
          <Text sx={{ color: "gray" }}>
            {t("invoices.discount") || "Discount"} (
            {effectiveDiscountPercent.toFixed(0)}%)
          </Text>
          <Text sx={{ color: "primary" }}>-{discountValue.toFixed(2)}</Text>
        </Flex>
        <Flex
          sx={{
            justifyContent: "space-between",
            pt: 2,
            borderTop: "1px solid",
            borderColor: "border",
          }}
        >
          <Text sx={{ fontWeight: "bold" }}>
            {t("invoices.total") || "Total"}
          </Text>
          <Text sx={{ fontWeight: "bold", fontSize: 3 }}>
            {finalAmount.toFixed(2)}
          </Text>
        </Flex>
      </Box>

      <Flex
        sx={{
          gap: 3,
          mt: 5,
          pt: 3,
          borderTop: "1px solid",
          borderColor: "border",
        }}
      >
        <Button
          type="button"
          variant="secondary"
          onClick={onBack}
          sx={{ flex: 1, py: 3, fontSize: 2, bg: "muted", color: "text" }}
        >
          {t("common.previous") || "Back"}
        </Button>
        <Button
          type="button"
          variant="primary"
          onClick={onSubmit}
          disabled={submitting}
          sx={{ flex: 2, py: 3, fontSize: 2, fontWeight: "bold" }}
        >
          {submitting ? t("students.creating") : t("dashboard.enrollStudent")}
        </Button>
      </Flex>
    </>
  );
}
