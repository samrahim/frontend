// src/components/group-details/EditGroupModal.tsx
import { Box, Button, Card, Flex, Heading, Input, Label, Text } from "theme-ui";

interface EditGroupModalProps {
  name: string;
  color: string;
  saving: boolean;
  onChangeName: (value: string) => void;
  onChangeColor: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
}

export const EditGroupModal: React.FC<EditGroupModalProps> = ({
  name,
  color,
  saving,
  onChangeName,
  onChangeColor,
  onClose,
  onSave,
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
      aria-labelledby="edit-group-title"
    >
      <Flex
        sx={{ justifyContent: "space-between", alignItems: "center", mb: 3 }}
      >
        <Heading id="edit-group-title" sx={{ fontSize: 3, m: 0 }}>
          Edit Group
        </Heading>
        <Button variant="secondary" onClick={onClose} sx={{ px: 3 }}>
          Close
        </Button>
      </Flex>

      <Box sx={{ display: "grid", gap: 3 }}>
        <Box>
          <Label htmlFor="group-name" sx={{ mb: 2, display: "block" }}>
            Group name
          </Label>
          <Input
            id="group-name"
            value={name}
            onChange={(event) => onChangeName(event.target.value)}
            placeholder="Enter group name"
          />
        </Box>

        <Box>
          <Label htmlFor="group-color" sx={{ mb: 2, display: "block" }}>
            Group color
          </Label>
          <Flex sx={{ alignItems: "center", gap: 3 }}>
            <Input
              id="group-color"
              type="color"
              value={color}
              onChange={(event) => onChangeColor(event.target.value)}
              sx={{ width: 72, height: 48, p: 0, cursor: "pointer" }}
            />
            <Text sx={{ color: "textSecondary", fontSize: 1 }}>
              {color.toUpperCase()}
            </Text>
          </Flex>
        </Box>

        <Flex sx={{ gap: 2, justifyContent: "flex-end", pt: 2 }}>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={onSave} disabled={saving}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </Flex>
      </Box>
    </Card>
  </Box>
);
