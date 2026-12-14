import { User } from "../types";
import { IUsersService } from "../services/users.service";
import { QueryClient } from "@tanstack/query-core";
import { useMemo } from "react";
import { createCollection, findProblems } from "@tanstack/db";
import { queryCollectionOptions } from "@tanstack/query-db-collection";
import { useLiveQuery } from "@tanstack/react-db";
import { toPlain } from "../../../../lib/utils";

export interface IUsersModel {
  users: User[] | undefined;
  isLoading: boolean;
  error: Error | null | undefined;
}

// Types and interfaces
export type UsersModelDependencies = {
  usersService: Pick<IUsersService, "listUsers">;
};

export function useUsersModel(
  queryClient: QueryClient,
  dependencies: UsersModelDependencies,
): IUsersModel {
  // Collections
  const usersCollection = useMemo(
    () =>
      createCollection(
        queryCollectionOptions<User>({
          id: "users",
          queryKey: ["users"],
          queryClient,
          queryFn: () => dependencies.usersService.listUsers(),
          getKey: (item) => item.id,
          retry: false,
        }),
      ),
    [dependencies.usersService, queryClient],
  );

  // Queries
  const usersQuery = useLiveQuery({
    query: (q) =>
      q.from({ user: usersCollection }).orderBy(({ user }) => user.name, "asc"),
  });

  // Computed values
  const users = toPlain(usersQuery.data);
  const isLoading = usersQuery.isLoading;
  const problems = usersQuery.health ? findProblems(usersQuery.health) : [];
  const error = problems[0] ? (problems[0].error?.cause as Error) : undefined;

  return {
    users,
    isLoading,
    error,
  };
}
