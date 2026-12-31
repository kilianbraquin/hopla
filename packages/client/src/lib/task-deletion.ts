import { type Mutation, mutationOptions, useMutationState } from "@tanstack/react-query";
import { deleteTask } from "@/lib/api";

const TASK_DELETION_MUTATION_KEY = ["task-deletion"];

export const taskDeletionMutationOptions = mutationOptions({
  mutationKey: TASK_DELETION_MUTATION_KEY,
  mutationFn: (taskId: number) => deleteTask(taskId),
  // The dialog of a task can stay open for long, with the deleted task in the order of its
  // navigation.
  gcTime: Infinity,
});

export function useDeletedTaskIds(): (number | undefined)[] {
  return useMutationState({
    filters: { mutationKey: TASK_DELETION_MUTATION_KEY, status: "success" },
    select: (mutation: Mutation<void, Error, number>) => mutation.state.variables,
  });
}
