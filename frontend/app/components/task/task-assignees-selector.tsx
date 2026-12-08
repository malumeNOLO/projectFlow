
import type { ProjectMemberRole, Task, User } from "@/types";
import { useEffect, useMemo, useState } from "react";
import { useUpdateTaskAssigneesMutation } from "@/hooks/use-tasks";
import { toast } from "sonner";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "../ui/avatar";

interface TaskAssigneesSelectorProps {
  task: Task;
  assignees?: User[];
  projectMembers?: {
    user: User;
    role: ProjectMemberRole;
  }[];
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

const getUserId = (
  user: User | string | undefined | null
): string => {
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
}: TaskAssigneesSelectorProps) => {
  const taskData = task as TaskWithLegacyAssignee;

  const { mutate } = useUpdateTaskAssigneesMutation();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [dropDownOpen, setDropDownOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Get current task assignees, including legacy single assignee
  const assignedUsers = useMemo(() => {
    if (assignees !== undefined) {
      return assignees;
    }

    if (Array.isArray(taskData.assignees)) {
      return taskData.assignees;
    }

    if (taskData.assignee) {
      return [taskData.assignee];
    }

    return [];
  }, [
    assignees,
    taskData.assignees,
    taskData.assignee,
  ]);

  // Initialize selected IDs from the task
  useEffect(() => {
    const ids = assignedUsers
      .map((user) => getUserId(user))
      .filter(Boolean);

    setSelectedIds([...new Set(ids)]);
  }, [task._id, assignedUsers]);

  // Get project member IDs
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

  // Toggle a member's assignment
  const handleToggleAssignee = (userId: string) => {
    setSelectedIds((previous) =>
      previous.includes(userId)
        ? previous.filter((id) => id !== userId)
        : [...previous, userId]
    );
  };

  // Find selected members
  const selectedMembers = projectMembers.filter(
    (member) => {
      const userId = getUserId(member.user);

      return userId && selectedIds.includes(userId);
    }
  );

  // Save assignees
  const handleSave = () => {
    if (!task._id) {
      toast.error("Task ID is missing");
      return;
    }
  
    if (!task.project) {
      toast.error("Project ID is missing");
      return;
    }
  
    setIsSaving(true);
  
    mutate(
      {
        taskId: task._id,
        projectId: String(task.project),
        status: task.status,
        assignees: selectedIds,
      },
      {
        onSuccess: () => {
          setDropDownOpen(false);
          toast.success("Assignees updated successfully");
        },
        onError: (error: any) => {
          const errorMessage =
            error.response?.data?.message ||
            "An error occurred while updating assignees";
  
          toast.error(errorMessage);
        },
        onSettled: () => {
          setIsSaving(false);
        },
      }
    );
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
        onClick={() =>
          setDropDownOpen((previous) => !previous)
        }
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
              disabled={
                projectMemberIds.length === 0 ||
                isSaving
              }
              className="text-xs text-blue-600 disabled:opacity-50"
            >
              Select all
            </button>

            <button
              type="button"
              onClick={handleUnSelectAll}
              disabled={
                selectedIds.length === 0 ||
                isSaving
              }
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
                      disabled={isSaving}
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
              {isSaving
                ? "Saving..."
                : "Save Assignees"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
