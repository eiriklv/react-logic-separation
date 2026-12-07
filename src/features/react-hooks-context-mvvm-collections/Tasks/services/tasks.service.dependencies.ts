import { Task } from "../types";

/**
 * This file contains the interface of the
 * dependencies for the unit, in addition
 * to the defaults for those dependencies
 */

export type TasksServiceDependencies = {
  initialTasks?: Task[];
};

const defaultDependencies: TasksServiceDependencies = {};

export default defaultDependencies;
