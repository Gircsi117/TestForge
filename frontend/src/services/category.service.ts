import { gqlRequest, graphql, type ResultOf } from "../modules/graphql.module";
import { NotFoundError } from "../modules/error.module";
import { TaskFields, toTask } from "./task.service";

const CategoryFields = graphql(`
  fragment CategoryFields on Category @_unmask {
    id
    name
    description
    shareCode
    createdBy
    creator {
      id
      name
    }
    isOwner
    canEdit
    createdAt
    updatedAt
  }
`);

const CategoriesQuery = graphql(
  `
    query Categories {
      category {
        all {
          items {
            ...CategoryFields
          }
        }
      }
    }
  `,
  [CategoryFields],
);

const CategoryWithTasksQuery = graphql(
  `
    query CategoryWithTasks($id: UUID!) {
      category {
        one(id: $id) {
          ...CategoryFields
          tasks {
            items {
              ...TaskFields
            }
          }
        }
      }
    }
  `,
  [CategoryFields, TaskFields],
);

const CreateCategoryMutation = graphql(
  `
    mutation CreateCategory($input: CategoryCreateInput!) {
      category {
        create(input: $input) {
          ...CategoryFields
        }
      }
    }
  `,
  [CategoryFields],
);

const UpdateCategoryMutation = graphql(
  `
    mutation UpdateCategory($id: UUID!, $input: CategoryUpdateInput!) {
      category {
        update(id: $id, input: $input) {
          ...CategoryFields
        }
      }
    }
  `,
  [CategoryFields],
);

const DeleteCategoryMutation = graphql(`
  mutation DeleteCategory($id: UUID!) {
    category {
      delete(id: $id) {
        id
      }
    }
  }
`);

export type Category = ResultOf<typeof CategoryFields>;

export type CategoryValues = { name: string; description: string };

export const getCategories = async () => {
  const data = await gqlRequest(CategoriesQuery);
  return data.category?.all.items ?? [];
};

// A kategória a feladataival, egy kérésben
export const getCategoryWithTasks = async (id: string) => {
  const data = await gqlRequest(CategoryWithTasksQuery, { id });
  if (!data.category) throw new NotFoundError("A kategória nem található.");

  const { tasks, ...category } = data.category.one;
  return { category, tasks: tasks.items.map(toTask) };
};

export const createCategory = async (input: CategoryValues) => {
  const data = await gqlRequest(CreateCategoryMutation, { input });
  return data.category!.create;
};

export const updateCategory = async (id: string, input: CategoryValues) => {
  const data = await gqlRequest(UpdateCategoryMutation, { id, input });
  return data.category!.update;
};

// Csak a tulajdonos törölheti (a backend ellenőrzi)
export const deleteCategory = async (id: string) => {
  await gqlRequest(DeleteCategoryMutation, { id });
};
