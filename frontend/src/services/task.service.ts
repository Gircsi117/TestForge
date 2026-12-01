import { gqlRequest, graphql, type ResultOf } from "../modules/graphql.module";
import type { ImportTask, Task, TaskOptions, TaskType } from "../types/task.type";

export const TaskFields = graphql(`
  fragment TaskFields on Task @_unmask {
    id
    type
    description
    categoryId
    options
    createdBy
    createdAt
    updatedAt
  }
`);

const TasksQuery = graphql(
  `
    query Tasks($categoryId: UUID!) {
      task {
        all(categoryId: $categoryId) {
          items {
            ...TaskFields
          }
        }
      }
    }
  `,
  [TaskFields],
);

const TaskQuery = graphql(
  `
    query Task($id: UUID!) {
      task {
        one(id: $id) {
          ...TaskFields
        }
      }
    }
  `,
  [TaskFields],
);

const CreateTaskMutation = graphql(
  `
    mutation CreateTask($input: TaskCreateInput!) {
      task {
        create(input: $input) {
          ...TaskFields
        }
      }
    }
  `,
  [TaskFields],
);

const UpdateTaskMutation = graphql(
  `
    mutation UpdateTask($id: UUID!, $input: TaskUpdateInput!) {
      task {
        update(id: $id, input: $input) {
          ...TaskFields
        }
      }
    }
  `,
  [TaskFields],
);

const DeleteTaskMutation = graphql(`
  mutation DeleteTask($id: UUID!) {
    task {
      delete(id: $id) {
        id
      }
    }
  }
`);

// Az options mező az API-ban JSON: a szerkezetét a feladat típusa adja meg (types/task.type.ts)
export const toTask = (task: ResultOf<typeof TaskFields>): Task => ({
  ...task,
  type: task.type as TaskType,
  options: (task.options ?? null) as TaskOptions,
});

export const getTasks = async (categoryId: string) => {
  const data = await gqlRequest(TasksQuery, { categoryId });
  return (data.task?.all.items ?? []).map(toTask);
};

export const getTask = async (id: string) => {
  const data = await gqlRequest(TaskQuery, { id });
  return toTask(data.task!.one);
};

export const createTask = async (categoryId: string, input: ImportTask) => {
  const data = await gqlRequest(CreateTaskMutation, {
    input: { categoryId, type: input.type, description: input.description, options: input.options },
  });
  return toTask(data.task!.create);
};

export const updateTask = async (
  id: string,
  input: Partial<Pick<Task, "description" | "options">>,
) => {
  const data = await gqlRequest(UpdateTaskMutation, { id, input });
  return toTask(data.task!.update);
};

export const deleteTask = async (id: string) => {
  await gqlRequest(DeleteTaskMutation, { id });
};
