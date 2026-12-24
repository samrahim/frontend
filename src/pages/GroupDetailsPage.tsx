import { useEffect, useState } from "react";
import { useMutation } from "@apollo/client";
import { useNavigate, useParams } from "react-router-dom";
import { t } from "i18next";
import { Box, Button, Flex, Text } from "theme-ui";
import {
  UpdateGroupDocument,
  useGetGroupDetailsCompleteQuery,
  useUpdateCourseEnrollmentMutation,
} from "../graphql/generated";
import { Layout } from "../components/Layout";
import TeachingAssignmentsCard from "../components/groupTeachingCard";
import { StudentEnrollmentModal } from "../components/StudentComponents/StudentEnrollmentModal";
import { GroupOverviewCard } from "../components/GroupComponents/group-details/GroupOverviewCard";
import { EnrolledStudentsCard } from "../components/GroupComponents/group-details/EnrolledStudentsCard";
import { EditGroupModal } from "../components/GroupComponents/group-details/EditGroupModal";
import { StopEnrollmentModal } from "../components/GroupComponents/group-details/StopEnrollmentModal";
import { StoppedEnrollmentDetailsModal } from "../components/GroupComponents/group-details/StoppedEnrollmentDetailsModal";
import { DEFAULT_GROUP_COLOR, hexToInt, intToHex } from "../utils/groupColors";

const formatDate = (dateStr?: string) => {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("T")[0].split("-");
  return `${day}-${month}-${year}`;
};

const formatDateTime = (dateStr?: string | null) => {
  if (!dateStr) return "N/A";
  const date = new Date(dateStr);
  return Number.isNaN(date.getTime()) ? "N/A" : date.toLocaleString();
};

const GroupDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [enrollmentModalOpen, setEnrollmentModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [stopEnrollmentModalOpen, setStopEnrollmentModalOpen] = useState(false);
  const [enrollmentToStop, setEnrollmentToStop] = useState<any>(null);
  const [selectedEnrollment, setSelectedEnrollment] = useState<any>(null);
  const [showStoppedReason, setShowStoppedReason] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupColor, setGroupColor] = useState(DEFAULT_GROUP_COLOR);
  const [stopNote, setStopNote] = useState("");

  const {
    data: groupDetails,
    loading,
    error,
    refetch,
  } = useGetGroupDetailsCompleteQuery({
    variables: { id: id || "" },
    skip: !id,
  });
  const group = groupDetails?.groupDetails;

  const [updateGroup, { loading: updatingGroup }] =
    useMutation(UpdateGroupDocument);
  const [updateCourseEnrollment, { loading: updatingEnrollment }] =
    useUpdateCourseEnrollmentMutation();

  useEffect(() => {
    if (!group) return;
    setGroupName(group.name || "");
    setGroupColor(intToHex(group.color));
  }, [group]);

  const handleSaveGroup = async () => {
    const trimmedName = groupName.trim();
    if (!group?.id || !trimmedName) {
      window.alert("Group name is required");
      return;
    }
    try {
      await updateGroup({
        variables: {
          id: group.id,
          input: { name: trimmedName, color: hexToInt(groupColor) },
        },
      });
      setEditModalOpen(false);
    } catch (saveError) {
      console.error("Failed to update group:", saveError);
      window.alert("Failed to update group. Please try again.");
    }
  };

  const handleStopEnrollment = async () => {
    if (!enrollmentToStop?.id) return;
    try {
      await updateCourseEnrollment({
        variables: {
          id: enrollmentToStop.id,
          input: {
            stopped: true,
            endAt: new Date().toISOString(),
            note: stopNote,
          },
        },
      });
      setStopNote("");
      setStopEnrollmentModalOpen(false);
      setEnrollmentToStop(null);
      await refetch();
    } catch (stopError) {
      console.error("Failed to stop enrollment:", stopError);
      window.alert("Failed to stop the student. Please try again.");
    }
  };

  if (loading) {
    return (
      <Layout>
        <Box sx={{ p: 4, textAlign: "center" }}>
          <Text>Loading group details...</Text>
        </Box>
      </Layout>
    );
  }
  if (error || !group) {
    return (
      <Layout>
        <Box sx={{ p: 4 }}>
          <Text sx={{ color: "danger", mb: 3 }}>
            {error
              ? `Error loading group: ${error.message}`
              : "Group not found"}
          </Text>
          <Button onClick={() => navigate("/groups")} sx={{ bg: "primary" }}>
            {t("common.back")}
          </Button>
        </Box>
      </Layout>
    );
  }

  return (
    <Layout>
      <Box sx={{ p: 4, margin: 6, gap: 3, borderColor: "border" }}>
        <Flex sx={{ alignItems: "center", px: 6, gap: 4 }}>
          <Button
            onClick={() => navigate("/groups")}
            sx={{ bg: "muted", color: "text" }}
          >
            {t("common.back")}
          </Button>
          <Text as="h1" sx={{ fontSize: 5, fontWeight: "bold" }}>
            {t("session.groupDetails")}
          </Text>
        </Flex>

        <GroupOverviewCard
          group={group}
          formatDate={formatDate}
          onEdit={() => {
            setGroupName(group.name || "");
            setGroupColor(intToHex(group.color));
            setEditModalOpen(true);
          }}
        />

        <EnrolledStudentsCard
          enrollments={group.course ?? []}
          onOpenEnrollModal={() => setEnrollmentModalOpen(true)}
          onStopEnrollment={(enrollment) => {
            setEnrollmentToStop(enrollment);
            setStopEnrollmentModalOpen(true);
          }}
          onInspectStopped={(enrollment) => {
            setSelectedEnrollment(enrollment);
            setShowStoppedReason(true);
          }}
        />

        <TeachingAssignmentsCard group={group} onUpdated={() => refetch()} />

        <StudentEnrollmentModal
          groupId={group.id}
          isOpen={enrollmentModalOpen}
          onClose={async () => {
            await refetch();
            setEnrollmentModalOpen(false);
          }}
          onSuccess={() => refetch()}
          enrolledStudentIds={
            group.course?.map((e: any) => e.student?.id).filter(Boolean) || []
          }
        />

        {editModalOpen && (
          <EditGroupModal
            name={groupName}
            color={groupColor}
            saving={updatingGroup}
            onChangeName={setGroupName}
            onChangeColor={setGroupColor}
            onClose={() => setEditModalOpen(false)}
            onSave={handleSaveGroup}
          />
        )}

        {stopEnrollmentModalOpen && enrollmentToStop && (
          <StopEnrollmentModal
            enrollment={enrollmentToStop}
            note={stopNote}
            submitting={updatingEnrollment}
            onChangeNote={setStopNote}
            onClose={() => setStopEnrollmentModalOpen(false)}
            onConfirm={handleStopEnrollment}
          />
        )}

        {showStoppedReason && selectedEnrollment && (
          <StoppedEnrollmentDetailsModal
            enrollment={selectedEnrollment}
            formatDateTime={formatDateTime}
            onClose={() => setShowStoppedReason(false)}
          />
        )}
      </Box>
    </Layout>
  );
};

export default GroupDetailsPage;
