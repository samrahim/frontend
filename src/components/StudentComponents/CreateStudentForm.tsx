import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Box, Button, Flex, Text } from "theme-ui";
import {
  createTheme,
  ThemeProvider as MuiThemeProvider,
} from "@mui/material/styles";
import Stepper from "@mui/material/Stepper";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import {
  InvoicePricingInput,
  StudentGender,
  useCreateStudentMutation,
} from "../../graphql";
import { useAuth } from "../../contexts/AuthContext";
import { StudentInfoStep, type StudentFormValues } from "./StudentInfoStep";
import { BillingStep, type PricingValues } from "./BillingStep";
import { client } from "../../lib/apolloClient";

const STEPS = ["Student Info", "Billing & Tuition"] as const;

const INITIAL_FORM: StudentFormValues = {
  firstName: "",
  lastName: "",
  gender: StudentGender.Male,
  dateOfBirth: "",
  address: "",
  isSick: false,
  healthNote: "",
};

const INITIAL_PRICING: PricingValues = {
  amount: "",
  discountPercent: "0",
  mode: "amount",
};

export function CreateStudentForm() {
  const { t, i18n } = useTranslation();
  const direction = i18n.dir() === "rtl" ? "rtl" : "ltr";
  const muiStepperTheme = useMemo(
    () =>
      createTheme({
        direction,
      }),
    [direction]
  );

  const [createStudent, { loading }] = useCreateStudentMutation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [activeStep, setActiveStep] = useState(1);
  const [form, setForm] = useState<StudentFormValues>(INITIAL_FORM);
  const [pricing, setPricing] = useState<PricingValues>(INITIAL_PRICING);
  const [selectedParent, setSelectedParent] = useState<any | null>(null);

  const handleNext = () => {
    if (!form.firstName.trim() || !form.lastName.trim()) {
      alert(
        t("students.firstAndLastRequired") ||
          "Please enter first and last name."
      );
      return;
    }
    if (!selectedParent) {
      alert(
        t("students.selectParentRequired") ||
          "Please select or create a parent."
      );
      return;
    }
    if (form.isSick && !form.healthNote.trim()) {
      alert(
        t("students.healthNoteRequired") ||
          "Please describe the health condition."
      );
      return;
    }
    setActiveStep(1);
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setPricing(INITIAL_PRICING);
    setSelectedParent(null);
    setActiveStep(0);
  };

  const handleSubmit = async () => {
    if (!user) {
      alert(t("students.userNotAuthenticated"));
      return;
    }
    if (!selectedParent) {
      alert("Please select or create a parent");
      setActiveStep(0);
      return;
    }

    const numericDiscount = Math.min(
      100,
      Math.max(0, Number(pricing.discountPercent) || 0)
    );
    const numericAmount = Math.max(0, Number(pricing.amount) || 0);

    const pricingInput = (
      pricing.mode === "percent" && numericDiscount > 0
        ? { discountPercent: numericDiscount }
        : { amount: numericAmount }
    ) as InvoicePricingInput;

    try {
      const res = await createStudent({
        variables: {
          pricing: pricingInput,
          input: {
            firstName: form.firstName.trim(),
            lastName: form.lastName.trim(),
            phone: "",
            creatorID: String(user.id),
            dateOfBirth: form.dateOfBirth
              ? new Date(form.dateOfBirth).toISOString()
              : undefined,
            gender: (form.gender || undefined) as StudentGender | undefined,
            address: form.address || undefined,
            isSick: form.isSick,
            healthNote: form.isSick ? form.healthNote : undefined,
            parentID: selectedParent?.id
              ? String(selectedParent.id)
              : undefined,
          },
        },
      });
      const created = res.data?.createStudent;
      const parentId = created?.parent?.id ?? selectedParent?.id;

      if (created?.id && parentId) {
        const parentCacheId = client.cache.identify({
          __typename: "Parent",
          id: parentId,
        });

        client.cache.modify({
          id: parentCacheId,
          fields: {
            children(existingRefs = [], { readField, toReference }) {
              const newRef = toReference({
                __typename: "Student",
                id: created.id,
              });
              if (!newRef) return existingRefs;

              const alreadyPresent = existingRefs.some(
                (ref: any) => readField("id", ref) === created.id
              );
              return alreadyPresent ? existingRefs : [...existingRefs, newRef];
            },
          },
        });
      }
      navigate(-1);
    } catch (error) {
      console.error("Create student error:", error);
    }
  };

  return (
    <Box sx={{ maxWidth: "800px", mx: "auto", p: 3 }} dir={direction}>
      <Flex sx={{ alignItems: "center", gap: 3, mb: 4 }}>
        <Button
          onClick={() => navigate(-1)}
          sx={{ bg: "muted", color: "text" }}
        >
          {t("common.back")}
        </Button>
        <Text as="h1" sx={{ fontSize: 5, fontWeight: "bold" }}>
          {t("students.createStudent")}
        </Text>
      </Flex>

      <Box sx={{ mb: 4 }} dir={direction}>
        <MuiThemeProvider theme={muiStepperTheme}>
          <Stepper
            key={direction}
            activeStep={activeStep}
            alternativeLabel
            sx={
              direction === "rtl"
                ? {
                    "& .MuiStepConnector-root": {
                      left: "calc(50% + 20px)",
                      right: "calc(-50% + 20px)",
                    },
                  }
                : undefined
            }
          >
            {STEPS.map((label, index) => (
              <Step key={label}>
                <StepLabel
                  onClick={() => {
                    if (index === 0 || selectedParent) {
                      setActiveStep(index);
                    }
                  }}
                  sx={{
                    cursor:
                      index === 0 || selectedParent ? "pointer" : "default",
                  }}
                >
                  {index === 0
                    ? t("students.personalInformation") || "Student Info"
                    : t("students.billingAndTuition") || "Billing & Tuition"}
                </StepLabel>
              </Step>
            ))}
          </Stepper>
        </MuiThemeProvider>
      </Box>

      <Box
        sx={{
          p: [3, 4],
          borderRadius: "xl",
          boxShadow:
            "0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)",
          border: "1px solid",
          borderColor: "border",
        }}
      >
        {activeStep === 0 ? (
          <StudentInfoStep
            form={form}
            onChangeForm={setForm}
            selectedParent={selectedParent}
            onSelectParent={setSelectedParent}
            onReset={handleReset}
            onNext={handleNext}
          />
        ) : (
          <BillingStep
            selectedParent={selectedParent}
            pricing={pricing}
            onChangePricing={setPricing}
            onBack={() => setActiveStep(0)}
            onSubmit={handleSubmit}
            submitting={loading}
          />
        )}
      </Box>
    </Box>
  );
}
