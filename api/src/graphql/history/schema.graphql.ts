import { gql } from "graphql-tag";

import { pagination, timestamps } from "../global.args";

const typeDefs = gql`
  "Egy kitöltött teszt eredménye"
  type History {
    id: UUID!
    userId: UUID!
    "A teszt azonosítója (null, ha a tesztet azóta törölték)"
    testId: UUID
    "A teszt (null, ha törölték, vagy a felhasználó már nem fér hozzá)"
    test: Test
    testName: String!
    score: Int!
    maxScore: Int!
    "A kitöltés ideje másodpercben"
    timeTaken: Int!
    ${timestamps}
  }

  input HistoryCreateInput {
    testId: UUID
    testName: String!
    score: Int!
    maxScore: Int!
    timeTaken: Int!
  }

  type HistoryQuery {
    "A bejelentkezett felhasználó eredményei, a legújabbal kezdve"
    all(${pagination}): HistoryList!
  }

  type HistoryMutation {
    create(input: HistoryCreateInput!): History!
  }

  type Query {
    history: HistoryQuery
  }

  type Mutation {
    history: HistoryMutation
  }
`;

export default typeDefs;
