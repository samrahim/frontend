// src/components/group-details/StoppedEnrollmentDetailsModal.tsx
import { Box, Button, Card, Flex, Heading, Text } from "theme-ui";

interface StoppedEnrollmentDetailsModalProps {
  enrollment: any;
  formatDateTime: (dateStr?: string | null) => string;
  onClose: () => void;
}

export const StoppedEnrollmentDetailsModal: React.FC<
  StoppedEnrollmentDetailsModalProps
> = ({ enrollment, formatDateTime, onClose }) => (
  <Box
    sx={{
      position: "fixed",
      inset: 0,
      bg: "rgba(15, 23, 42, 0.55)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      p: 3,
      zIndex: 1000,
    }}
    onClick={onClose}
  >
    <Card
      sx={{
        width: "100%",
        maxWidth: 520,
        p: 4,
        bg: "tableBackground",
        borderRadius: "lg",
        border: "1px solid",
        borderColor: "border",
        boxShadow: "lg",
      }}
      onClick={(event) => event.stopPropagation()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="stopped-reason-title"
    >
      <Flex
        sx={{ justifyContent: "space-between", alignItems: "center", mb: 3 }}
      >
        <Heading id="stopped-reason-title" sx={{ fontSize: 3, m: 0 }}>
          Stopped Enrollment Details
        </Heading>
        <Button
          variant="secondary"
          onClick={onClose}
          sx={{ px: 3, cursor: "pointer" }}
        >
          Close
        </Button>
      </Flex>

      <Box sx={{ display: "grid", gap: 3 }}>
        <Box>
          <Text sx={{ fontWeight: "bold", mb: 1 }}>Student:</Text>
          <Text sx={{ color: "textSecondary" }}>
            {enrollment.student?.firstName} {enrollment.student?.lastName}
          </Text>
        </Box>
        <Box>
          <Text sx={{ fontWeight: "bold", mb: 1 }}>Stopped At:</Text>
          <Text sx={{ color: "textSecondary" }}>
            {formatDateTime(enrollment.endAt)}
          </Text>
        </Box>
        <Box>
          <Text sx={{ fontWeight: "bold", mb: 1 }}>Reason / Note:</Text>
          <Text
            sx={{
              color: "textSecondary",
              bg: "muted",
              p: 3,
              borderRadius: "md",
              fontStyle: enrollment.note ? "normal" : "italic",
            }}
          >
            {enrollment.note || "No note provided."}
          </Text>
        </Box>
      </Box>

      <Flex sx={{ justifyContent: "flex-end", pt: 3 }}>
        <Button onClick={onClose} sx={{ cursor: "pointer" }}>
          Done
        </Button>
      </Flex>
    </Card>
  </Box>
);
