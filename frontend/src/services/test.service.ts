import { gqlRequest, graphql, type ResultOf } from "../modules/graphql.module";
import { TaskFields, toTask } from "./task.service";

const TestFields = graphql(`
  fragment TestFields on Test @_unmask {
    id
    name
    questionCount
    time
    allowBack
    shareCode
    categoryId
    category {
      id
      name
    }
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

const TestsQuery = graphql(
  `
    query Tests {
      test {
        all {
          items {
            ...TestFields
          }
        }
      }
    }
  `,
  [TestFields],
);

const TestQuery = graphql(
  `
    query Test($id: UUID!) {
      test {
        one(id: $id) {
          ...TestFields
          tasks {
            ...TaskFields
          }
        }
      }
    }
  `,
  [TestFields, TaskFields],
);

const PracticeQuery = graphql(
  `
    query Practice($id: UUID!) {
      test {
        one(id: $id) {
          ...TestFields
        }
        practice(id: $id) {
          ...TaskFields
        }
      }
    }
  `,
  [TestFields, TaskFields],
);

const CreateTestMutation = graphql(
  `
    mutation CreateTest($input: TestCreateInput!) {
      test {
        create(input: $input) {
          ...TestFields
        }
      }
    }
  `,
  [TestFields],
);

const UpdateTestMutation = graphql(
  `
    mutation UpdateTest($id: UUID!, $input: TestUpdateInput!) {
      test {
        update(id: $id, input: $input) {
          ...TestFields
        }
      }
    }
  `,
  [TestFields],
);

const DeleteTestMutation = graphql(`
  mutation DeleteTest($id: UUID!) {
    test {
      delete(id: $id) {
        id
      }
    }
  }
`);

export type Test = ResultOf<typeof TestFields>;

export type TestValues = {
  name: string;
  questionCount: number;
  time: number;
  allowBack: boolean;
  taskIds: string[];
};

export const getTests = async () => {
  const data = await gqlRequest(TestsQuery);
  return data.test?.all.items ?? [];
};

// A teszt a rögzített feladataival
export const getTest = async (id: string) => {
  const data = await gqlRequest(TestQuery, { id });
  const test = data.test!.one;
  return { ...test, tasks: test.tasks.map(toTask) };
};

// A teszt és a gyakorlás (összekevert) feladatai
export const getPractice = async (id: string) => {
  const data = await gqlRequest(PracticeQuery, { id });
  return { test: data.test!.one, tasks: data.test!.practice.map(toTask) };
};

export const createTest = async (categoryId: string, input: TestValues) => {
  const data = await gqlRequest(CreateTestMutation, { input: { ...input, categoryId } });
  return data.test!.create;
};

export const updateTest = async (id: string, input: TestValues) => {
  const data = await gqlRequest(UpdateTestMutation, { id, input });
  return data.test!.update;
};

// Csak a tulajdonos törölheti (a backend ellenőrzi)
export const deleteTest = async (id: string) => {
  await gqlRequest(DeleteTestMutation, { id });
};
