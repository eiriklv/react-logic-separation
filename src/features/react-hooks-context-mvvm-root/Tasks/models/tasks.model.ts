import { Task } from "../types";
import { ITasksService } from "../services/tasks.service";
import { QueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { useStableEnvelope } from "../../../../lib/use-stable-envelope";

export interface ITasksModel {
  useTasks: () => Task[] | undefined;
  useTasksCount: () => number;
  useIsLoading: () => boolean;
  useIsFetching: () => boolean;
  useIsSaving: () => boolean;

  useTasksByOwnerId(selectedOwnerId: string): Task[] | undefined;
  useTasksCountByOwnerId(selectedOwnerId: string): number;

  addTask(text: string, ownerId: string): Promise<void>;
  deleteTask(taskId: string): Promise<void>;
}

// Types and interfaces
export type TasksModelDependencies = {
  tasksService: Pick<ITasksService, "addTask" | "deleteTask" | "listTasks">;
};

export function useTasksModel(
  queryClient: QueryClient,
  dependencies: TasksModelDependencies,
): ITasksModel {
  // Queries
  const useTasksQuery = () => {
    const tasksQuery = useQuery<Task[]>(
      {
        queryKey: ["tasks"],
        queryFn: () => dependencies.tasksService.listTasks(),
      },
      queryClient,
    );
    return tasksQuery;
  };

  // Mutations
  const addTaskMutation = useMutation(
    {
      mutationFn: ({ text, ownerId }: { text: string; ownerId: string }) =>
        dependencies.tasksService.addTask(text, ownerId),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["tasks"] });
      },
    },
    queryClient,
  );

  const deleteTaskMutation = useMutation(
    {
      mutationFn: ({ taskId }: { taskId: string }) =>
        dependencies.tasksService.deleteTask(taskId),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["tasks"] });
      },
    },
    queryClient,
  );

  // Getters
  const useTasksByOwnerId = (selectedOwnerId: string) => {
    const selectedOwnerIdValue = selectedOwnerId;
    return useTasksQuery().data?.filter(
      (task) => !selectedOwnerIdValue || task.ownerId === selectedOwnerIdValue,
    );
  };

  const useTasksCountByOwnerId = (selectedOwnerId: string) => {
    const selectedOwnerIdValue = selectedOwnerId;
    return (
      useTasksQuery().data?.filter(
        (task) =>
          !selectedOwnerIdValue || task.ownerId === selectedOwnerIdValue,
      ).length || 0
    );
  };

  // Computed values
  const useTasks = () => {
    return useTasksQuery().data;
  };

  const useTasksCount = () => {
    return useTasksQuery().data?.length || 0;
  };

  const useIsLoading = () => {
    return useTasksQuery().isLoading;
  };

  const useIsFetching = () => {
    return useTasksQuery().isFetching;
  };

  const useIsSaving = () => {
    return useTasksQuery().isPending;
  };

  // Commands
  const addTask = async (text: string, ownerId: string) => {
    // Validation
    if (!text) {
      throw new Error("Task text is missing");
    }

    if (!ownerId) {
      throw new Error("Owner id for task is missing");
    }

    await addTaskMutation.mutateAsync({ text, ownerId });
  };

  const deleteTask = async (taskId: string) => {
    // Validation
    if (!taskId) {
      throw new Error("Task id must be provided");
    }

    await deleteTaskMutation.mutateAsync({ taskId });
  };

  return useStableEnvelope({
    useTasks,
    useTasksCount,
    useIsLoading,
    useIsFetching,
    useIsSaving,
    useTasksByOwnerId,
    useTasksCountByOwnerId,
    addTask,
    deleteTask,
  });
}
