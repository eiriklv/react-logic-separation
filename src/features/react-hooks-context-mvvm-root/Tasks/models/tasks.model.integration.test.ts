import { Task } from "../types";
import { TasksModelDependencies, useTasksModel } from "./tasks.model";
import { createQueryClient } from "../utils/create-query-client";
import { createTasksServiceMock } from "../services/tasks.service.mock";
import { renderHook, waitFor } from "@testing-library/react";

describe("TasksModel", () => {
  it("should work as expected when adding a single task", async () => {
    // arrange
    const initialTasks: Task[] = [];

    const tasksService = createTasksServiceMock(undefined, {
      initialTasks,
    });

    const mockDependencies: TasksModelDependencies = {
      tasksService,
    };

    const queryClient = createQueryClient();

    // Initialize model
    const { result: model } = renderHook(() =>
      useTasksModel(queryClient, mockDependencies),
    );

    // Pull out getters
    const { result: tasks } = renderHook(() => model.current.useTasks());

    // check that the tasks were loaded
    await waitFor(() => expect(tasks.current).toEqual(initialTasks));

    // add some tasks
    await model.current.addTask("Solve some hard bug", "user-1");

    // check that the list of tasks is correct
    await waitFor(() =>
      expect(tasks.current).toEqual([
        {
          id: expect.any(String),
          ownerId: "user-1",
          text: "Solve some hard bug",
        },
      ]),
    );
  });

  it("should work as expected when adding multiple tasks", async () => {
    // arrange
    const initialTasks: Task[] = [];

    const tasksService = createTasksServiceMock(undefined, {
      initialTasks,
    });

    const mockDependencies: TasksModelDependencies = {
      tasksService,
    };

    const queryClient = createQueryClient();

    // Initialize model
    const { result: model } = renderHook(() =>
      useTasksModel(queryClient, mockDependencies),
    );

    // Pull out getters
    const { result: tasks } = renderHook(() => model.current.useTasks());

    // check that the tasks were loaded
    await waitFor(() => expect(tasks.current).toEqual(initialTasks));

    // add some tasks
    await model.current.addTask("Paint house", "user-1");
    await model.current.addTask("Buy milk", "user-1");
    await model.current.addTask("Wash car", "user-1");

    // check that the list of tasks is correct
    await waitFor(() =>
      expect(tasks.current).toEqual([
        {
          id: expect.any(String),
          text: "Paint house",
          ownerId: "user-1",
        },
        {
          id: expect.any(String),
          text: "Buy milk",
          ownerId: "user-1",
        },
        {
          id: expect.any(String),
          text: "Wash car",
          ownerId: "user-1",
        },
      ]),
    );
  });

  it("should work as expected when deleting a task", async () => {
    // arrange
    const initialTasks: Task[] = [
      { id: "1", text: "Fake 1", ownerId: "user-1" },
    ];

    const tasksService = createTasksServiceMock(undefined, {
      initialTasks,
    });

    const mockDependencies: TasksModelDependencies = {
      tasksService,
    };

    const queryClient = createQueryClient();

    // Initialize model
    const { result: model } = renderHook(() =>
      useTasksModel(queryClient, mockDependencies),
    );

    // Pull out getters
    const { result: tasks } = renderHook(() => model.current.useTasks());

    // check that the tasks were loaded
    await waitFor(() => expect(tasks.current).toEqual(initialTasks));

    // add some tasks
    await model.current.deleteTask("1");

    // check that the list of tasks is correct
    await waitFor(() => expect(tasks.current).toEqual([]));
  });

  it("should not perform deletion if no task id is provided", async () => {
    // arrange
    const initialTasks: Task[] = [
      { id: "1", text: "Fake 1", ownerId: "user-1" },
    ];

    const tasksService = createTasksServiceMock(undefined, {
      initialTasks,
    });

    const mockDependencies: TasksModelDependencies = {
      tasksService,
    };

    const queryClient = createQueryClient();

    // Initialize model
    const { result: model } = renderHook(() =>
      useTasksModel(queryClient, mockDependencies),
    );

    // Pull out getters
    const { result: tasks } = renderHook(() => model.current.useTasks());

    // check that the tasks were loaded
    await waitFor(() => expect(tasks.current).toEqual(initialTasks));

    // add some tasks
    await expect(() => model.current.deleteTask("")).rejects.toThrowError(
      "Task id must be provided",
    );

    // check that the list of tasks is correct
    await waitFor(() => expect(tasks.current).toEqual(initialTasks));
  });

  it("should fail validation when adding empty task", async () => {
    // arrange
    const initialTasks: Task[] = [];

    const tasksService = createTasksServiceMock(undefined, {
      initialTasks,
    });

    const mockDependencies: TasksModelDependencies = {
      tasksService,
    };

    const queryClient = createQueryClient();

    // Initialize model
    const { result: model } = renderHook(() =>
      useTasksModel(queryClient, mockDependencies),
    );

    // Pull out getters
    const { result: tasks } = renderHook(() => model.current.useTasks());

    // check that the tasks were loaded
    await waitFor(() => expect(tasks.current).toEqual(initialTasks));

    // check that adding a task without a category fails
    await expect(() => model.current.addTask("Thing", "")).rejects.toThrowError(
      "Owner id for task is missing",
    );

    // check that adding a task without text fails
    await expect(() =>
      model.current.addTask("", "user-1"),
    ).rejects.toThrowError("Task text is missing");

    // check that the list of tasks is still the same as before
    await waitFor(() => expect(tasks.current).toEqual(initialTasks));
  });

  it("should provide tasks and counts filtered by category correctly", async () => {
    // arrange
    const initialTasks: Task[] = [
      { id: "1", text: "Task 1", ownerId: "user-1" },
      { id: "2", text: "Task 2", ownerId: "user-1" },
      { id: "3", text: "Task 3", ownerId: "user-2" },
      { id: "4", text: "Task 4", ownerId: "user-2" },
    ];

    const tasksService = createTasksServiceMock(undefined, {
      initialTasks,
    });

    const mockDependencies: TasksModelDependencies = {
      tasksService,
    };

    const queryClient = createQueryClient();

    // Initialize model
    const { result: model } = renderHook(() =>
      useTasksModel(queryClient, mockDependencies),
    );

    // Pull out getters
    const { result: tasks } = renderHook(() => model.current.useTasks());

    let selectedOwnerId = "user-1";

    // check that the tasks were loaded
    await waitFor(() => expect(tasks.current).toEqual(initialTasks));

    // create a reference to tasks filtered by category
    const {
      result: tasksByOwnerIdResult,
      rerender: rerenderUseTasksByOwnerId,
    } = renderHook(() => model.current.useTasksByOwnerId(selectedOwnerId));

    // check that correct filtered tasks are provided
    await waitFor(() =>
      expect(tasksByOwnerIdResult.current).toEqual([
        { id: "1", text: "Task 1", ownerId: "user-1" },
        { id: "2", text: "Task 2", ownerId: "user-1" },
      ]),
    );

    // change the selected category
    selectedOwnerId = "user-2";
    rerenderUseTasksByOwnerId(selectedOwnerId);

    // check that correct filtered tasks are provided
    await waitFor(() =>
      expect(tasksByOwnerIdResult.current).toEqual([
        { id: "3", text: "Task 3", ownerId: "user-2" },
        { id: "4", text: "Task 4", ownerId: "user-2" },
      ]),
    );
  });
});
