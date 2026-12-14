import * as uuid from "uuid";
import type { WithoutVirtualProps } from "@tanstack/db";

export async function sleep(timeInMs: number) {
  return new Promise((resolve) => setTimeout(resolve, timeInMs));
}

export function generateId() {
  return uuid.v4();
}

export function noop() {}

export function toPlain<T extends object>(rows: T[]): WithoutVirtualProps<T[]> {
  const output = rows.map((row) =>
    Object.entries(row).reduce(
      (plain, [key, value]) =>
        key.includes("$") ? plain : { ...plain, [key]: value },
      {},
    ),
  ) as WithoutVirtualProps<T[]>;

  return output;
}
