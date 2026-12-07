
import type { ProjectMemberRole, Task, User } from "@/types";
import { useEffect, useMemo, useState } from "react";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "../ui/avatar";

interface TaskAssigneesSelectorProps {
  task: Task;

  // Populated task assignees, if provided by the parent
  assignees?: User[];

  // Project members
  projectMembers?: {
    user: User;
    role: ProjectMemberRole;
  }[];

  // Pass this callback to save selected assignees to the backend
  onSave?: (assigneeIds: string[]) => void | Promise<void>;
}

type UserWithOptionalFields = User & {
  name?: string;
  username?: string;
  profilePicture?: string;
};

type TaskWithLegacyAssignee = Task & {
  assignee?: string | User;
  assignees?: (User | string)[];
};

const getUserId = (user: User | string | undefined | null): string => {
  if (!user) return "";

  if (typeof user === "string") {
    return user;
  }

  return String(user._id ?? "");
};

const getUserName = (
  user: User | string | undefined | null
): string => {
  if (!user || typeof user === "string") {
    return "Unknown user";
  }

  const userData = user as UserWithOptionalFields;

  return (
    userData.username ||
    userData.name ||
    "Unknown user"
  );
};

const getUserPicture = (
  user: User | string | undefined | null
): string => {
  if (!user || typeof user === "string") {
    return "";
  }

  const userData = user as UserWithOptionalFields;

  return userData.profilePicture || "";
};

const getUserInitial = (
  user: User | string | undefined | null
): string => {
  const name = getUserName(user);

  if (name === "Unknown user") {
    return "U";
  }

  return name.charAt(0).toUpperCase();
};

export const TaskAssigneesSelector = ({
  task,
  assignees,
  projectMembers = [],
  onSave,
}: TaskAssigneesSelectorProps) => {
  const taskData = task as TaskWithLegacyAssignee;

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [dropDownOpen, setDropDownOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Support populated assignees and legacy task assignment
const assignedUsers = useMemo(() => {
  // Prefer populated assignees passed from the parent
  if (assignees && assignees.length > 0) {
    return assignees;
  }

  // Use assignees stored on the task
  if (taskData.assignees && taskData.assignees.length > 0) {
    return taskData.assignees;
  }

  // Support older tasks with a single assignee
  if (taskData.assignee) {
    return [taskData.assignee];
  }

  return [];
}, [assignees, taskData.assignees, taskData.assignee]);

// Synchronize selected IDs with task data
useEffect(() => {
  const ids = assignedUsers
    .map((user) => getUserId(user))
    .filter(Boolean);

  setSelectedIds([...new Set(ids)]);
}, [task._id, assignedUsers]);

  // All valid project member IDs
  const projectMemberIds = useMemo(() => {
    return projectMembers
      .map((member) => getUserId(member.user))
      .filter(Boolean);
  }, [projectMembers]);

  // Select all project members
  const handleSelectAll = () => {
    setSelectedIds([...new Set(projectMemberIds)]);
  };

  // Unselect all members
  const handleUnSelectAll = () => {
    setSelectedIds([]);
  };

  // Toggle one member
  const handleToggleAssignee = (userId: string) => {
    setSelectedIds((previous) =>
      previous.includes(userId)
        ? previous.filter((id) => id !== userId)
        : [...previous, userId]
    );
  };

  // Find selected members from the project member list
  const selectedMembers = projectMembers.filter((member) => {
    const userId = getUserId(member.user);

    return userId && selectedIds.includes(userId);
  });

  const handleSave = async () => {
  
    if (!onSave) {
      return;
    }
  
    try {
      setIsSaving(true);
  
      await onSave(selectedIds);
  
      setDropDownOpen(false);
    } catch (error) {
      console.error("Failed to save assignees", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mb-6">
      {/* Heading */}
      <h3 className="mb-2 text-sm font-medium text-muted-foreground">
        Assignees
      </h3>

      {/* Assigned users */}
      <div className="mb-3 flex flex-wrap gap-2">
        {selectedMembers.length === 0 ? (
          <span className="text-xs text-muted-foreground">
            Unassigned
          </span>
        ) : (
          selectedMembers.map((member) => {
            const user = member.user;
            const userId = getUserId(user);

            return (
              <div
                key={userId}
                className="flex items-center rounded bg-gray-100 px-2 py-1"
              >
                <Avatar className="mr-1 size-6">
                  <AvatarImage
                    src={getUserPicture(user)}
                    alt={getUserName(user)}
                  />

                  <AvatarFallback>
                    {getUserInitial(user)}
                  </AvatarFallback>
                </Avatar>

                <span className="text-xs text-muted-foreground">
                  {getUserName(user)}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Dropdown toggle */}
      <button
        type="button"
        onClick={() => setDropDownOpen((previous) => !previous)}
        className="rounded-md border px-3 py-2 text-sm hover:bg-gray-100"
      >
        {dropDownOpen
          ? "Close Assignees"
          : "Manage Assignees"}
      </button>

      {/* Assignee dropdown */}
      {dropDownOpen && (
        <div className="mt-2 space-y-3 rounded-md border p-3">
          {/* Select all / Unselect all */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleSelectAll}
              disabled={projectMemberIds.length === 0}
              className="text-xs text-blue-600 disabled:opacity-50"
            >
              Select all
            </button>

            <button
              type="button"
              onClick={handleUnSelectAll}
              disabled={selectedIds.length === 0}
              className="text-xs text-red-600 disabled:opacity-50"
            >
              Unselect all
            </button>
          </div>

          {/* Selected count */}
          <p className="text-xs text-muted-foreground">
            {selectedIds.length} selected
          </p>

          {/* Project members */}
          {projectMembers.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No project members found.
            </p>
          ) : (
            <div className="space-y-2">
              {projectMembers.map((member) => {
                const user = member.user;
                const userId = getUserId(user);

                if (!userId) {
                  return null;
                }

                return (
                  <label
                    key={userId}
                    className="flex cursor-pointer items-center gap-2"
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(userId)}
                      onChange={() =>
                        handleToggleAssignee(userId)
                      }
                    />

                    <Avatar className="size-7">
                      <AvatarImage
                        src={getUserPicture(user)}
                        alt={getUserName(user)}
                      />

                      <AvatarFallback>
                        {getUserInitial(user)}
                      </AvatarFallback>
                    </Avatar>

                    <span className="text-sm">
                      {getUserName(user)}
                    </span>

                    <span className="ml-auto text-xs text-muted-foreground">
                      {member.role}
                    </span>
                  </label>
                );
              })}
            </div>
          )}

          {/* Save changes */}
          <div className="flex justify-end border-t pt-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save Assignees"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
