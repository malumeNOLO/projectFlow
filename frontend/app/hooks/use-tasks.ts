import type { CreateTaskFormData } from "@/components/task/create-task-dialog";
import { fetchData, postData, updateData } from "@/lib/fetch-utils";
import type { TaskStatus } from "@/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export const useCreateTaskMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      projectId: string;
      taskData: CreateTaskFormData;
    }) =>
      postData(
        `/tasks/${data.projectId}/create-task`,
        data.taskData
      ),

    onSuccess: async (_response, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ["project", variables.projectId],
      });
    },
  });
};


export const useUpdateTaskStatusMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      projectId: string;
      taskId: string;
      status: "To Do" | "In Progress" | "Done";
    }) => {
      console.log("Update task data:", data);

      return updateData(`/tasks/${data.taskId}`, {
        status: data.status,
      });
    },

    onSuccess: async (_response, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["project", variables.projectId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["task", variables.taskId],
        }),
      ]);
    },
  });
};

export const useTaskByIdQuery = (taskId: string) => {
  return useQuery({
    queryKey: ["task", taskId],
    queryFn: () => fetchData(`/tasks/${taskId}`),
  })
}

export const useUpdateTaskTitleMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { taskId: string; title: string }) =>
      updateData(`/tasks/${data.taskId}/update-title`, {
        title: data.title,
      }),

    onSuccess: async (_response, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ["task", variables.taskId],
      });
    },
  });
};


export const useUpdateTaskDescriptionMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { taskId: string; description: string }) =>
      updateData(`/tasks/${data.taskId}/description`, {
        description: data.description,
      }),

    onSuccess: async (_response, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ["task", variables.taskId],
      });
    },
  });
};

export const useUpdateTaskAssigneesMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      taskId: string;
      projectId: string;
      status: "To Do" | "In Progress" | "Done";
      assignees: string[];
    }) =>
      updateData(`/tasks/${data.taskId}`, {
        status: data.status,
        assignees: data.assignees,
      }),

    onSuccess: async (_response, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["task", variables.taskId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["project", variables.projectId],
        }),
      ]);
    },
  });
};