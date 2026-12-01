import { gql } from "graphql-tag";

import { pagination, timestamps } from "../global.args";

const typeDefs = gql`
  "A teszt kategóriájának alapadatai"
  type TestCategory {
    id: UUID!
    name: String!
  }

  "Egy kategória feladataiból összeállított teszt. A felhasználó a saját és a vele megosztott teszteket látja."
  type Test {
    id: UUID!
    name: String!
    "A gyakorláskor kapott feladatok száma (0: a kategória összes feladata)"
    questionCount: Int!
    "Időkorlát (0: nincs)"
    time: Int!
    "Visszaléphet-e a korábbi feladatokra"
    allowBack: Boolean!
    "Megosztási kód: csak a tulajdonos látja"
    shareCode: String
    categoryId: UUID!
    category: TestCategory!
    createdBy: UUID!
    creator: PublicUser!
    isOwner: Boolean!
    canEdit: Boolean!
    "A teszthez rögzített feladatok"
    tasks: [Task!]!
    ${timestamps}
  }

  input TestCreateInput {
    categoryId: UUID!
    name: String!
    questionCount: Int
    time: Int
    allowBack: Boolean
    "A rögzített feladatok (csak a kategória feladatai kerülnek be)"
    taskIds: [UUID!]
  }

  input TestUpdateInput {
    name: String
    questionCount: Int
    time: Int
    allowBack: Boolean
    "Megadása esetén a rögzített feladatok lecserélődnek"
    taskIds: [UUID!]
  }

  type TestQuery {
    all(ownership: Ownership = ALL, ${pagination}): TestList!
    one(id: UUID!): Test!
    "A gyakorlás feladatai: a rögzített feladatok kiegészítve a kategória véletlen feladataival, összekeverve"
    practice(id: UUID!): [Task!]!
  }

  type TestMutation {
    create(input: TestCreateInput!): Test!
    update(id: UUID!, input: TestUpdateInput!): Test!
    "Csak a tulajdonos törölheti"
    delete(id: UUID!): Test!
  }

  type Query {
    test: TestQuery
  }

  type Mutation {
    test: TestMutation
  }
`;

export default typeDefs;
