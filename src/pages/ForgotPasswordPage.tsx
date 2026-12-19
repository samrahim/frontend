import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Box, Flex, Button, Text, Input, Label } from "theme-ui";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { useAuth } from "../contexts/AuthContext";

export function ForgotPasswordPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { sendPasswordReset } = useAuth();

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const isRtl = i18n.dir() === "rtl";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsLoading(true);

    try {
      await sendPasswordReset(email);
      setSuccess(
        t(
          "auth.resetLinkSent",
          "Password reset link sent. Check your email inbox."
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("auth.resetError", "Failed to send password reset email.")
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Flex
      dir={i18n.dir()}
      sx={{
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        p: 3,
        position: "relative",
      }}
    >
      <Box sx={{ position: "absolute", top: 5, right: 5 }}>
        <LanguageSwitcher />
      </Box>

      <Box
        sx={{
          bg: "background",
          borderRadius: "lg",
          boxShadow: "lg",
          p: 5,
          width: "100%",
          maxWidth: "420px",
          color: "text",
        }}
      >
        <Box sx={{ textAlign: "center", mb: 4 }}>
          <Text
            as="h1"
            sx={{
              m: 0,
              mb: 2,
              fontSize: 5,
              color: "primary",
              fontWeight: "heading",
            }}
          >
            {t("common.appName")}
          </Text>
          <Text sx={{ m: 0, color: "muted", fontSize: 0 }}>
            {t("auth.forgotPasswordTitle", "Reset your password")}
          </Text>
        </Box>

        <Box
          as="form"
          onSubmit={handleSubmit}
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 3,
          }}
        >
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
            <Label htmlFor="reset-email" sx={{ fontWeight: 600, fontSize: 0 }}>
              {t("auth.email")}
            </Label>
            <Input
              id="reset-email"
              type="email"
              placeholder={t("auth.enterEmail")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </Box>

          {error && (
            <Box
              sx={{
                bg: "dangerLight",
                color: "dangerDark",
                p: 2,
                borderRadius: "md",
                fontSize: 0,
                borderLeft: isRtl ? "none" : "4px solid",
                borderRight: isRtl ? "4px solid" : "none",
                borderColor: "danger",
              }}
            >
              {error}
            </Box>
          )}

          {success && (
            <Box
              sx={{
                bg: "successLight",
                color: "successDark",
                p: 2,
                borderRadius: "md",
                fontSize: 0,
                borderLeft: isRtl ? "none" : "4px solid",
                borderRight: isRtl ? "4px solid" : "none",
                borderColor: "success",
              }}
            >
              {success}
            </Box>
          )}

          <Button
            type="submit"
            disabled={isLoading}
            sx={{
              p: 2,
              color: "white",
              borderRadius: "md",
              fontSize: 2,
              fontWeight: "heading",
              cursor: "pointer",
            }}
          >
            {isLoading
              ? t("auth.sendingResetLink", "Sending link...")
              : t("auth.sendResetLink", "Send Reset Link")}
          </Button>
        </Box>

        <Box sx={{ textAlign: "center", mt: 3 }}>
          <Text
            onClick={() => navigate("/login")}
            sx={{
              color: "primary",
              cursor: "pointer",
              fontSize: 0,
              fontWeight: 600,
              "&:hover": { textDecoration: "underline" },
            }}
          >
            {t("auth.backToLogin", "Back to Login")}
          </Text>
        </Box>
      </Box>
    </Flex>
  );
}
