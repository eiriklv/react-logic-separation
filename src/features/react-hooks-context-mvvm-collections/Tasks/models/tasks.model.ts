import { Task } from "../types";
import { ITasksService } from "../services/tasks.service";
import { useCallback, useMemo } from "react";
import {
  createCollection,
  createOptimisticAction,
  useLiveQuery,
} from "@tanstack/react-db";
import { queryCollectionOptions } from "@tanstack/query-db-collection";
import { QueryClient } from "@tanstack/query-core";
import { generateId } from "../../../../lib/utils";

export interface ITasksModel {
  tasks: Task[] | undefined;
  tasksCount: number;
  isLoading: boolean;
  isReady: boolean;

  useTasksByOwnerId(selectedOwnerId: string): Task[] | undefined;
  useTasksCountByOwnerId(selectedOwnerId: string): number;

  addTask(text: string, ownerId: string): Promise<void>;
  deleteTask(taskId: string): Promise<void>;
  completeTask(taskId: string): Promise<void>;
}

// Types and interfaces
export type TasksModelServicesDependencies = {
  tasksService: Pick<
    ITasksService,
    "addTask" | "deleteTask" | "listTasks" | "completeTask"
  >;
};

export type TasksModelDependencies = {
  generateId: () => string;
};

export function useTasksModel(
  queryClient: QueryClient,
  services: TasksModelServicesDependencies,
  dependencies: TasksModelDependencies = { generateId },
): ITasksModel {
  // Collections
  const tasksCollection = useMemo(
    () =>
      createCollection(
        queryCollectionOptions<Task>({
          id: "tasks",
          queryKey: ["tasks"],
          queryClient,
          queryFn: () => services.tasksService.listTasks(),
          getKey: (item) => item.id,
        }),
      ),
    [queryClient, services.tasksService],
  );

  // Actions
  const addTodoAction = createOptimisticAction<Task>({
    onMutate: (task) => {
      // Instantly applies local optimistic state
      tasksCollection.insert(task);
    },
    mutationFn: async (task) => {
      // Persist the todo to your backend
      const result = await services.tasksService.addTask(task);

      // IMPORTANT: Ensure server writes have synced back before returning
      // This ensures the optimistic state can be safely discarded
      await tasksCollection.utils.refetch();

      return result;
    },
  });

  const deleteTaskAction = createOptimisticAction<string>({
    onMutate: (taskId) => {
      // Instantly applies local optimistic state
      tasksCollection.delete(taskId);
    },
    mutationFn: async (taskId) => {
      // Persist the todo to your backend
      await services.tasksService.deleteTask(taskId);

      // IMPORTANT: Ensure server writes have synced back before returning
      // This ensures the optimistic state can be safely discarded
      await tasksCollection.utils.refetch();
    },
  });

  const completeTaskAction = createOptimisticAction<string>({
    onMutate: () => {
      // This action does not have any optimistic update,
      // to simulate a case where the server action might be non-deterministic
      // or somehow too complex to model in the consumer layer
    },
    mutationFn: async (taskId) => {
      // Persist the todo to your backend
      await services.tasksService.completeTask(taskId);

      // IMPORTANT: Ensure server writes have synced back before returning
      // This ensures the optimistic state can be safely discarded
      await tasksCollection.utils.refetch();
    },
  });

  // Queries
  const tasksQuery = useLiveQuery({
    query: (q) => q.from({ task: tasksCollection }),
  });

  // Getters
  const useTasksByOwnerId = useCallback(
    (selectedOwnerId: string) => {
      const selectedOwnerIdValue = selectedOwnerId;
      return tasksQuery.data?.filter(
        (task) =>
          !selectedOwnerIdValue || task.ownerId === selectedOwnerIdValue,
      );
    },
    [tasksQuery.data],
  );

  const useTasksCountByOwnerId = useCallback(
    (selectedOwnerId: string) => {
      const selectedOwnerIdValue = selectedOwnerId;
      return (
        tasksQuery.data?.filter(
          (task) =>
            !selectedOwnerIdValue || task.ownerId === selectedOwnerIdValue,
        ).length || 0
      );
    },
    [tasksQuery.data],
  );

  // Computed values
  const tasks = tasksQuery.data;
  const tasksCount = tasksQuery.data?.length || 0;
  const isLoading = tasksQuery.isLoading;
  const isReady = tasksQuery.isReady;

  // Commands
  const addTask = async (text: string, ownerId: string) => {
    // Validation
    if (!text) {
      throw new Error("Task text is missing");
    }

    if (!ownerId) {
      throw new Error("Owner id for task is missing");
    }

    // Apply the action
    await addTodoAction({
      id: dependencies.generateId(),
      text,
      ownerId,
    }).when("settled");
  };

  const deleteTask = async (taskId: string) => {
    // Validation
    if (!taskId) {
      throw new Error("Task id must be provided");
    }

    // Apply the action
    await deleteTaskAction(taskId).when("settled");
  };

  // Domain operations
  const completeTask = async (taskId: string) => {
    if (!taskId) {
      throw new Error("Task id must be provided");
    }

    // Apply the action
    await completeTaskAction(taskId).when("settled");

    // Refresh the collection
    await tasksCollection.utils.refetch();
  };

  return {
    tasks,
    tasksCount,
    isLoading,
    isReady,
    useTasksByOwnerId,
    useTasksCountByOwnerId,
    addTask,
    deleteTask,
    completeTask,
  };
}
