import { useState } from "react";
import { Badge, Box, Button, Card, Flex, Heading, Text } from "theme-ui";

interface EnrolledStudentsCardProps {
  enrollments?: any[];
  onOpenEnrollModal: () => void;
  onStopEnrollment: (enrollment: any) => void;
  onInspectStopped: (enrollment: any) => void;
}

export const EnrolledStudentsCard: React.FC<EnrolledStudentsCardProps> = ({
  enrollments = [],
  onOpenEnrollModal,
  onStopEnrollment,
  onInspectStopped,
}) => {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? enrollments : enrollments.slice(0, 5);

  return (
    <Card
      sx={{
        p: 4,
        margin: 6,
        display: "flex",
        flexDirection: "column",
        gap: 3,
        bg: "tableBackground",
        borderRadius: "lg",
        border: "1px solid",
        borderColor: "border",
        boxShadow: "sm",
      }}
    >
      <Flex
        sx={{
          justifyContent: "space-between",
          alignItems: "flex-start",
          mb: 3,
        }}
      >
        <Box>
          <Heading sx={{ fontSize: 3, m: 0, color: "text" }}>
            Enrolled Students
          </Heading>
          <Text sx={{ color: "textSecondary", fontSize: 1, mt: 1 }}>
            {enrollments.length} students enrolled
          </Text>
        </Box>
        <Text
          onClick={onOpenEnrollModal}
          sx={{
            color: "primary",
            cursor: "pointer",
            fontWeight: "bold",
            fontSize: 1,
            "&:hover": { textDecoration: "underline" },
          }}
        >
          + Enroll
        </Text>
      </Flex>

      {visible.map((enrollment) => (
        <Flex
          key={enrollment.id}
          sx={{
            justifyContent: "space-between",
            alignItems: "center",
            py: 3,
            borderBottom: "1px solid",
            borderColor: "border",
          }}
        >
          <Flex sx={{ gap: 3, alignItems: "center" }}>
            <Flex
              sx={{
                width: 42,
                height: 42,
                borderRadius: "50%",
                bg: "primary",
                color: "white",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "bold",
                flexShrink: 0,
              }}
            >
              {enrollment.student?.firstName?.charAt(0)}
            </Flex>
            <Box>
              <Text sx={{ fontWeight: "bold", color: "text" }}>
                {enrollment.student?.firstName} {enrollment.student?.lastName}
              </Text>
              <Text sx={{ fontSize: 1, color: "textSecondary" }}>
                {` ${enrollment.student?.email ?? ""}`}
              </Text>
            </Box>
          </Flex>

          <Flex>
            {enrollment.stopped ? (
              <Badge
                variant="danger"
                sx={{ cursor: "pointer" }}
                onClick={() => onInspectStopped(enrollment)}
              >
                Stopped
              </Badge>
            ) : (
              <Button
                variant="danger"
                onClick={() => onStopEnrollment(enrollment)}
                sx={{ ml: 2, flexShrink: 0 }}
              >
                Stop
              </Button>
            )}
          </Flex>
        </Flex>
      ))}

      {enrollments.length > 5 && (
        <Text
          onClick={() => setShowAll((prev) => !prev)}
          sx={{
            color: "primary",
            cursor: "pointer",
            fontWeight: "bold",
            fontSize: 1,
            "&:hover": { textDecoration: "underline" },
          }}
        >
          {showAll ? "Show less" : "View all"}
        </Text>
      )}
    </Card>
  );
};
