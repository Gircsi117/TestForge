import { gql } from "graphql-tag";

import { pagination, timestamps } from "../global.args";

const typeDefs = gql`
  "Feladatok csoportja. A felhasználó a saját és a vele megosztott kategóriákat látja."
  type Category {
    id: UUID!
    name: String!
    description: String
    shareCode: String
    createdBy: UUID!
    creator: PublicUser!
    isOwner: Boolean!
    canEdit: Boolean!
    tasks(${pagination}): TaskList!
    ${timestamps}
  }

  input CategoryCreateInput {
    name: String!
    description: String
  }

  input CategoryUpdateInput {
    name: String
    description: String
  }

  type CategoryQuery {
    all(ownership: Ownership = ALL, ${pagination}): CategoryList!
    one(id: UUID!): Category!
  }

  type CategoryMutation {
    create(input: CategoryCreateInput!): Category!
    update(id: UUID!, input: CategoryUpdateInput!): Category!
    delete(id: UUID!): Category!
  }

  type Query {
    category: CategoryQuery
  }

  type Mutation {
    category: CategoryMutation
  }
`;

export default typeDefs;
