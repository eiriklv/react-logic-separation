import { useMemo } from "react";
import { useSignalValue } from "../../../../../lib/use-signal-value";
import defaultDependencies, {
  TaskListViewModelDependencies,
} from "./TaskList.view-model.dependencies";

/**
 * The main purpose of this file is to
 * bridge the business logic and the React view
 *
 * Access to business logic is facilitated
 * by providing custom hooks with appropriate
 * interfaces - taking care not to expose
 * implementation details of the business
 * logic itself or libraries used
 *
 * It can also be used for 3rd party library hooks,
 * so that you avoid coupling your component directly.
 * Instead you can provide a nice interface and map
 * the custom hooks into it
 */

type Props = {
  dependencies?: TaskListViewModelDependencies;
};

export const useTaskListViewModel = ({
  dependencies = defaultDependencies,
}: Props = {}) => {
  // Get dependencies
  const { useModels } = dependencies;

  // Get models from the shared models provider
  const models = useModels();

  // Pull out what we need from the models
  const { tasksModel, selectedFiltersModel } = models;

  // Create any applicable signal instances
  const tasksByOwnerId = useMemo(
    () => tasksModel.getTasksByOwnerId(selectedFiltersModel.selectedOwnerId),
    [selectedFiltersModel.selectedOwnerId, tasksModel],
  );

  const tasksCountByOwnerId = useMemo(
    () =>
      tasksModel.getTasksCountByOwnerId(selectedFiltersModel.selectedOwnerId),
    [selectedFiltersModel.selectedOwnerId, tasksModel],
  );

  return {
    tasks: useSignalValue(tasksByOwnerId),
    tasksCount: useSignalValue(tasksCountByOwnerId),
    isLoading: useSignalValue(tasksModel.isLoading),
    isFetching: useSignalValue(tasksModel.isFetching),
    isSaving: useSignalValue(tasksModel.isSaving),
  };
};
