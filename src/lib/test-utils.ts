export function createTestIdGenerator(initialValue: number = 0) {
  return () => String(initialValue++);
}
