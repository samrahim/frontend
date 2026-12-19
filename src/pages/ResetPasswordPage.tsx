import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Box, Flex, Button, Text, Input, Label } from "theme-ui";
import { useAuth } from "../contexts/AuthContext";

export function ResetPasswordPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { confirmPasswordReset } = useAuth();

  const oobCode = searchParams.get("oobCode");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!oobCode) {
      setError("Invalid or missing reset link.");
      return;
    }

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      await confirmPasswordReset(oobCode, password);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password reset failed.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Flex
      dir={i18n.dir()}
      sx={{
        minHeight: "100vh",
        justifyContent: "center",
        alignItems: "center",
        p: 3,
      }}
    >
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
        <Text as="h2" sx={{ textAlign: "center", color: "primary" }}>
          {t("auth.resetPassword", "Reset Password")}
        </Text>

        {success ? (
          <>
            <Text sx={{ color: "success", textAlign: "center" }}>
              Password changed successfully!
            </Text>

            <Button
              sx={{ width: "100%", mt: 3 }}
              onClick={() => navigate("/login")}
            >
              Back to Login
            </Button>
          </>
        ) : (
          <Box
            as="form"
            onSubmit={handleSubmit}
            sx={{ display: "flex", flexDirection: "column", gap: 3 }}
          >
            <Box>
              <Label>New Password</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </Box>

            <Box>
              <Label>Confirm Password</Label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </Box>

            {error && (
              <Text sx={{ color: "danger", fontSize: 0 }}>{error}</Text>
            )}

            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Resetting..." : "Reset Password"}
            </Button>
          </Box>
        )}
      </Box>
    </Flex>
  );
}
