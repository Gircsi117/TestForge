import { gqlRequest, graphql } from "../modules/graphql.module";

const HistoryQuery = graphql(`
  query History {
    history {
      all {
        items {
          id
          testId
          testName
          score
          maxScore
          timeTaken
          createdAt
        }
      }
    }
  }
`);

const CreateHistoryMutation = graphql(`
  mutation CreateHistory($input: HistoryCreateInput!) {
    history {
      create(input: $input) {
        id
      }
    }
  }
`);

// A bejelentkezett felhasználó eredményei, a legújabbal kezdve
export const getHistory = async () => {
  const data = await gqlRequest(HistoryQuery);
  return data.history?.all.items ?? [];
};

export type History = Awaited<ReturnType<typeof getHistory>>[number];

export type HistoryValues = {
  testId: string | null;
  testName: string;
  score: number;
  maxScore: number;
  timeTaken: number;
};

export const createHistory = async (input: HistoryValues) => {
  await gqlRequest(CreateHistoryMutation, { input });
};
