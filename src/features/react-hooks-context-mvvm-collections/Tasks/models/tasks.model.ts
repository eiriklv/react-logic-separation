import { Task } from "../types";
import { ITasksService } from "../services/tasks.service";
import { useCallback, useMemo } from "react";
import { createCollection, useLiveQuery } from "@tanstack/react-db";
import { queryCollectionOptions } from "@tanstack/query-db-collection";
import { QueryClient } from "@tanstack/query-core";

export interface ITasksModel {
  tasks: Task[] | undefined;
  tasksCount: number;
  isLoading: boolean;
  isReady: boolean;

  useTasksByOwnerId(selectedOwnerId: string): Task[] | undefined;
  useTasksCountByOwnerId(selectedOwnerId: string): number;

  addTask(text: string, ownerId: string): void;
  deleteTask(taskId: string): void;
}

// Types and interfaces
export type TasksModelServicesDependencies = {
  tasksService: Pick<ITasksService, "addTask" | "deleteTask" | "listTasks">;
};

export type TasksModelDependencies = {
  generateId: () => string;
};

export function useTasksModel(
  queryClient: QueryClient,
  services: TasksModelServicesDependencies,
  dependencies: TasksModelDependencies,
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
          onInsert: async ({ transaction, collection }) => {
            await services.tasksService.addTask(
              transaction.mutations[0].modified,
            );
            await collection.utils.refetch();
          },
          onDelete: async ({ transaction, collection }) => {
            await services.tasksService.deleteTask(
              transaction.mutations[0].modified.id,
            );
            await collection.utils.refetch();
          },
        }),
      ),
    [queryClient, services.tasksService],
  );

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
  const addTask = (text: string, ownerId: string) => {
    // Validation
    if (!text) {
      throw new Error("Task text is missing");
    }

    if (!ownerId) {
      throw new Error("Owner id for task is missing");
    }

    tasksCollection.insert({ id: dependencies.generateId(), text, ownerId });
  };

  const deleteTask = (taskId: string) => {
    // Validation
    if (!taskId) {
      throw new Error("Task id must be provided");
    }

    tasksCollection.delete(taskId);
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
  };
}
