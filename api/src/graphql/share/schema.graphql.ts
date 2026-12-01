import { gql } from "graphql-tag";

import { ShareType } from "../../services/share.service";

const typeDefs = gql`
  enum ShareType {
    ${Object.values(ShareType).join("\n    ")}
  }

  "Egy felhasználó, akivel a kategória / teszt meg van osztva"
  type SharedUser {
    userId: UUID!
    name: String!
    canEdit: Boolean!
  }

  "Egy kategória / teszt megosztásának adatai (csak a tulajdonos láthatja)"
  type ShareInfo {
    code: String
    users: [SharedUser!]!
  }

  "A beváltott megosztási kód eredménye"
  type ShareAcceptResult {
    message: String!
    type: ShareType!
    id: UUID!
  }

  type ShareQuery {
    category(id: UUID!): ShareInfo!
    test(id: UUID!): ShareInfo!
  }

  type ShareMutation {
    "Megosztási kód beváltása (kategóriához vagy teszthez ad hozzáférést)"
    accept(code: String!): ShareAcceptResult!

    # A kezelő mutációkat csak a tulajdonos hívhatja, és a megosztás frissített adatait adják vissza

    "Új megosztási kód a kategóriához (a régi érvénytelenné válik)"
    createCategoryCode(id: UUID!): ShareInfo!
    deleteCategoryCode(id: UUID!): ShareInfo!
    updateCategoryAccess(id: UUID!, userId: UUID!, canEdit: Boolean!): ShareInfo!
    deleteCategoryAccess(id: UUID!, userId: UUID!): ShareInfo!

    "Új megosztási kód a teszthez (a régi érvénytelenné válik)"
    createTestCode(id: UUID!): ShareInfo!
    deleteTestCode(id: UUID!): ShareInfo!
    updateTestAccess(id: UUID!, userId: UUID!, canEdit: Boolean!): ShareInfo!
    deleteTestAccess(id: UUID!, userId: UUID!): ShareInfo!
  }

  type Query {
    share: ShareQuery
  }

  type Mutation {
    share: ShareMutation
  }
`;

export default typeDefs;
