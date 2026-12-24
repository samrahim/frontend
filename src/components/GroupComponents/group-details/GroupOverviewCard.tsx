import { Box, Button, Card, Flex, Text } from "theme-ui";
import {
  LuCalendar,
  LuClock3,
  LuGraduationCap,
  LuUser,
  LuUsers,
} from "react-icons/lu";
import { InfoItem } from "../../InfoItem";

interface GroupOverviewCardProps {
  group: any;
  formatDate: (dateStr?: string) => string;
  onEdit: () => void;
}

export const GroupOverviewCard: React.FC<GroupOverviewCardProps> = ({
  group,
  formatDate,
  onEdit,
}) => (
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
    <Flex sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
      <Flex sx={{ gap: 3 }}>
        <Flex
          sx={{
            width: 64,
            height: 64,
            borderRadius: "50%",
            bg: "primary",
            color: "white",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 4,
            fontWeight: "bold",
            flexShrink: 0,
          }}
        >
          {group?.name?.charAt(0).toUpperCase()}
        </Flex>

        <Box>
          <Text
            sx={{ fontSize: 4, fontWeight: "bold", mb: 2, display: "block" }}
          >
            {group?.name}
          </Text>

          <Flex sx={{ gap: 4, alignItems: "center", flexWrap: "wrap" }}>
            <Flex sx={{ alignItems: "center", gap: 1 }}>
              <LuCalendar />
              <Text>
                {group?.academicYear
                  ? group.academicYear.name.toString()
                  : "N/A"}
              </Text>
            </Flex>
            <Flex sx={{ alignItems: "center", gap: 1 }}>
              <LuGraduationCap />
              <Text>{group?.assignments?.length ?? 0} Teachers</Text>
            </Flex>
            <Flex sx={{ alignItems: "center", gap: 1 }}>
              <LuUsers />
              <Text>{group?.course?.length ?? 0} Students</Text>
            </Flex>
          </Flex>
        </Box>
      </Flex>

      <Button
        sx={{
          bg: "primary",
          color: "white",
          px: 3,
          py: 2,
          fontWeight: "bold",
          cursor: "pointer",
        }}
        onClick={onEdit}
      >
        Edit
      </Button>
    </Flex>

    <Box
      sx={{ mt: 4, mb: 4, borderBottom: "1px solid", borderColor: "border" }}
    />

    <Flex sx={{ flexWrap: "wrap", gap: 4, justifyContent: "space-between" }}>
      <InfoItem
        icon={<LuGraduationCap />}
        title="Academic Year"
        value={group?.academicYear?.name ? ` ${group.academicYear.name}` : ""}
      />
      <InfoItem
        icon={<LuUser />}
        title="Created By"
        value={` ${group?.creator?.firstName ?? ""} ${
          group?.creator?.lastName ?? ""
        }`}
      />
      <InfoItem
        icon={<LuClock3 />}
        title="Created At"
        value={formatDate(group?.createdAt) || "N/A"}
      />
    </Flex>
  </Card>
);
