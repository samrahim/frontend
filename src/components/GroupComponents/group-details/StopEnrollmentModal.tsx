// src/components/group-details/StopEnrollmentModal.tsx
import { Button, Card, Flex, Heading, Input, Text, Box } from "theme-ui";

interface StopEnrollmentModalProps {
  enrollment: any;
  note: string;
  submitting: boolean;
  onChangeNote: (value: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export const StopEnrollmentModal: React.FC<StopEnrollmentModalProps> = ({
  enrollment,
  note,
  submitting,
  onChangeNote,
  onClose,
  onConfirm,
}) => (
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
      aria-labelledby="stop-enrollment-title"
    >
      <Heading id="stop-enrollment-title" sx={{ fontSize: 3, mb: 2 }}>
        Stop student enrollment?
      </Heading>
      <Text sx={{ color: "textSecondary", mb: 3 }}>
        This will stop {enrollment.student?.firstName}{" "}
        {enrollment.student?.lastName} from this group and set the end date to
        now.
      </Text>
      <Input value={note} onChange={(e) => onChangeNote(e.target.value)} />
      <Flex sx={{ gap: 2, justifyContent: "flex-end", pt: 2 }}>
        <Button variant="secondary" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={submitting}>
          {submitting ? "Stopping..." : "Stop student"}
        </Button>
      </Flex>
    </Card>
  </Box>
);
