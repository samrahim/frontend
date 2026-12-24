import { useState } from "react";
import { Box, Button, Flex, Input, Label, Text } from "theme-ui";
import { useTranslation } from "react-i18next";
import { LuHeart, LuMapPin, LuUser } from "react-icons/lu";
import { StudentGender, useParentQuery } from "../../graphql";
import { useDebounce } from "../Debouncer";
import { CreateParentModal } from "../CreateParentForm";

export interface StudentFormValues {
  firstName: string;
  lastName: string;
  gender: string;
  dateOfBirth: string;
  address: string;
  isSick: boolean;
  healthNote: string;
}

interface StudentInfoStepProps {
  form: StudentFormValues;
  onChangeForm: (next: StudentFormValues) => void;
  selectedParent: any | null;
  onSelectParent: (parent: any | null) => void;
  onReset: () => void;
  onNext: () => void;
}

export function StudentInfoStep({
  form,
  onChangeForm,
  selectedParent,
  onSelectParent,
  onReset,
  onNext,
}: StudentInfoStepProps) {
  const { t } = useTranslation();
  const [openParentModal, setOpenParentModal] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  // Only queries when on step 1 and user typed at least 2 characters.
  const { data: parentData, loading: parentLoading } = useParentQuery({
    variables: {
      where: {
        or: [
          { firstNameContains: debouncedSearch },
          { lastNameContains: debouncedSearch },
        ],
      },
    },
    skip: debouncedSearch.trim().length < 2,
  });

  const parentEdges = parentData?.parents?.edges ?? [];

  return (
    <>
      {/* Section 1: Personal Information */}
      <Box
        sx={{
          mb: 5,
          pb: 3,
          borderBottom: "1px solid",
          borderColor: "border",
        }}
      >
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
            <LuUser size={28} />
          </Box>
          <Text as="h2" sx={{ fontSize: 4, fontWeight: "bold", color: "text" }}>
            {t("students.personalInformation")}
          </Text>
        </Flex>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: ["1fr", "1fr 1fr"],
            columnGap: 4,
            rowGap: 3,
          }}
        >
          <Box>
            <Label htmlFor="firstName" sx={{ fontWeight: "bold", mb: 2 }}>
              {t("students.firstName")}
              <Text as="span" sx={{ color: "indigo", ml: 1 }}>
                *
              </Text>
            </Label>
            <Box sx={{ position: "relative", width: "100%" }}>
              <Box
                sx={{
                  position: "absolute",
                  top: "50%",
                  left: 3,
                  transform: "translateY(-50%)",
                  display: "flex",
                  alignItems: "center",
                  pointerEvents: "none",
                  color: "primary",
                }}
              >
                <LuUser size={22} />
              </Box>
              <Input
                id="firstName"
                name="firstName"
                value={form.firstName}
                placeholder="e.g. Ahmed"
                onChange={(e) =>
                  onChangeForm({ ...form, firstName: e.target.value })
                }
                sx={{ pl: "40px !important", width: "100%" }}
                required
              />
            </Box>
          </Box>

          <Box>
            <Label htmlFor="lastName" sx={{ fontWeight: "bold", mb: 2 }}>
              {t("students.lastName")}
              <Text as="span" sx={{ color: "indigo", ml: 1 }}>
                *
              </Text>
            </Label>
            <Box sx={{ position: "relative", width: "100%" }}>
              <Box
                sx={{
                  position: "absolute",
                  top: "50%",
                  left: 3,
                  transform: "translateY(-50%)",
                  display: "flex",
                  alignItems: "center",
                  pointerEvents: "none",
                  color: "primary",
                }}
              >
                <LuUser size={22} />
              </Box>
              <Input
                id="lastName"
                name="lastName"
                value={form.lastName}
                placeholder="e.g. Benali"
                onChange={(e) =>
                  onChangeForm({ ...form, lastName: e.target.value })
                }
                sx={{ pl: "40px !important", width: "100%" }}
                required
              />
            </Box>
          </Box>

          <Box sx={{ paddingBottom: 4, flex: 1, width: "100%" }}>
            <Label htmlFor="dateOfBirth" sx={{ fontWeight: "bold", mb: 2 }}>
              {t("students.dateOfBirth")}
              <Text as="span" sx={{ color: "indigo", ml: 1 }}>
                *
              </Text>
            </Label>
            <Input
              type="date"
              id="dateOfBirth"
              name="dateOfBirth"
              value={form.dateOfBirth?.split("T")[0] ?? ""}
              onChange={(e) =>
                onChangeForm({ ...form, dateOfBirth: e.target.value })
              }
              onClick={(e) =>
                (e.currentTarget as HTMLInputElement).showPicker?.()
              }
              max={new Date().toISOString().split("T")[0]}
              required
              sx={{
                height: "42px",
                boxSizing: "border-box",
                py: 2,
                borderColor: "border",
                width: "100%",
                cursor: "pointer",
              }}
            />
          </Box>

          <Box>
            <Label sx={{ fontWeight: "bold", mb: 2 }}>
              {t("students.gender")}
              <Text as="span" sx={{ color: "indigo", ml: 1 }}>
                *
              </Text>
            </Label>
            <Flex sx={{ gap: 2, height: "42px" }}>
              {[StudentGender.Male, StudentGender.Female].map((gender) => {
                const active = form.gender === gender;
                return (
                  <Box
                    key={gender}
                    onClick={() => onChangeForm({ ...form, gender })}
                    sx={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1px solid",
                      borderColor: active ? "primary" : "border",
                      bg: active ? "muted" : "transparent",
                      borderRadius: "md",
                      cursor: "pointer",
                      fontWeight: active ? "bold" : "normal",
                    }}
                  >
                    {gender === StudentGender.Male
                      ? t("students.male")
                      : t("students.female")}
                  </Box>
                );
              })}
            </Flex>
          </Box>
        </Box>
      </Box>

      {/* Section 2: Contact & Family */}
      <Box
        sx={{
          mb: 5,
          pb: 3,
          borderBottom: "1px solid",
          borderColor: "border",
        }}
      >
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
            <LuMapPin size={28} />
          </Box>
          <Text as="h2" sx={{ fontSize: 4, fontWeight: "bold", color: "text" }}>
            {t("students.addr&Family")}
          </Text>
        </Flex>

        <Box sx={{ mb: 4 }}>
          <Label htmlFor="address" sx={{ fontWeight: "bold", mb: 2 }}>
            {t("students.address")}
            <Text as="span" sx={{ color: "indigo", ml: 1 }}>
              *
            </Text>
          </Label>
          <Input
            id="address"
            name="address"
            value={form.address}
            onChange={(e) => onChangeForm({ ...form, address: e.target.value })}
            placeholder="street city country"
            required
          />
        </Box>

        <Box>
          <Label sx={{ fontWeight: "bold", mb: 2 }}>
            {t("parents.parent")}
            <Text as="span" sx={{ color: "indigo", ml: 1 }}>
              *
            </Text>
          </Label>
          <Flex sx={{ gap: 3, alignItems: "flex-start" }}>
            <Box sx={{ width: "70%", position: "relative" }}>
              <Input
                placeholder={t("parents.parentsearchplaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {debouncedSearch.trim().length >= 2 && (
                <Box
                  sx={{
                    border: "1px solid",
                    borderColor: "border",
                    borderRadius: "8px",
                    mt: 2,
                    maxHeight: 200,
                    overflowY: "auto",
                    bg: "background",
                    position: "absolute",
                    width: "100%",
                    zIndex: 10,
                  }}
                >
                  {parentLoading && <Text p={2}>Searching...</Text>}
                  {parentEdges.map((edge: any) => {
                    const p = edge?.node;
                    if (!p) return null;
                    const childCount = Array.isArray(p.children)
                      ? p.children.length
                      : 0;
                    return (
                      <Box
                        key={p.id}
                        sx={{
                          p: 2,
                          cursor: "pointer",
                          "&:hover": { bg: "muted" },
                        }}
                        onClick={() => {
                          onSelectParent(p);
                          setSearch("");
                        }}
                      >
                        <Text sx={{ fontWeight: 500, display: "block" }}>
                          {p.firstName} {p.lastName}
                        </Text>
                        <Text sx={{ fontSize: 0, color: "gray" }}>
                          {p.phones?.[0] ?? ""}
                          {childCount > 0 ? ` · ${childCount} children` : ""}
                        </Text>
                      </Box>
                    );
                  })}
                </Box>
              )}
            </Box>
            <Button
              type="button"
              sx={{ width: "30%", height: "42px" }}
              onClick={() => setOpenParentModal(true)}
            >
              {t("students.addNewParent")}
            </Button>
          </Flex>

          {selectedParent && (
            <Text sx={{ mt: 2, color: "green", fontWeight: "medium" }}>
              ✓ Selected: {selectedParent.firstName} {selectedParent.lastName}
            </Text>
          )}
        </Box>
      </Box>

      {/* Section 3: Health Status */}
      <Box sx={{ mb: 5 }}>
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
            <LuHeart size={28} />
          </Box>
          <Text as="h2" sx={{ fontSize: 4, fontWeight: "bold", color: "text" }}>
            {t("students.healthStatus")}
          </Text>
        </Flex>

        <Box
          sx={{
            border: "1px solid",
            borderColor: "border",
            borderRadius: "lg",
            p: 4,
            bg: "background",
          }}
        >
          <Flex
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
              gap: 3,
            }}
          >
            <Box sx={{ display: "flex", flexDirection: "column" }}>
              <Text sx={{ fontWeight: "bold", fontSize: 2, mb: 1 }}>
                {t("students.healthCondition")}
              </Text>
              <Text sx={{ color: "gray", fontSize: 1 }}>
                {form.isSick
                  ? t("students.medicalconditionflagged")
                  : t("students.nohealthconditionsreported")}
              </Text>
            </Box>

            <input
              type="checkbox"
              id="healthToggle"
              checked={form.isSick}
              onChange={(e) =>
                onChangeForm({
                  ...form,
                  isSick: e.target.checked,
                  healthNote: e.target.checked ? form.healthNote : "",
                })
              }
              style={{ width: "20px", height: "20px", cursor: "pointer" }}
            />
          </Flex>

          {form.isSick && (
            <Box
              sx={{
                mt: 4,
                pt: 3,
                borderTop: "1px solid",
                borderColor: "muted",
              }}
            >
              <Label htmlFor="healthNote" sx={{ fontWeight: "bold", mb: 2 }}>
                {t("students.healthConditionDetails")} *
              </Label>
              <Input
                id="healthNote"
                placeholder={t("students.describecondition")}
                value={form.healthNote}
                onChange={(e) =>
                  onChangeForm({ ...form, healthNote: e.target.value })
                }
                required
              />
            </Box>
          )}
        </Box>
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
          onClick={() => {
            setSearch("");
            onReset();
          }}
          sx={{ flex: 1, py: 3, fontSize: 2, bg: "muted", color: "text" }}
        >
          {t("students.resetForm")}
        </Button>
        <Button
          type="button"
          variant="primary"
          onClick={onNext}
          sx={{ flex: 2, py: 3, fontSize: 2, fontWeight: "bold" }}
        >
          {t("common.next") || "Next: Billing & Tuition"}
        </Button>
      </Flex>

      <CreateParentModal
        open={openParentModal}
        onClose={() => setOpenParentModal(false)}
        onCreated={(parent: any) => onSelectParent(parent)}
      />
    </>
  );
}
