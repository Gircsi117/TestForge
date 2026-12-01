import {
  DateTimeTypeDefinition,
  JSONDefinition,
  UUIDDefinition,
  VoidTypeDefinition,
} from "graphql-scalars";
import { gql } from "graphql-tag";

import { Ownership } from "../../types/list.type";

// A lapozható listák típusai: <Név>List { items, totalCount }
const LIST_TYPES = ["Category", "Task", "Test", "History"];

const generateList = (name: string) => `
  type ${name}List {
    items: [${name}!]!
    totalCount: Int!
  }
`;

const typeDefs = gql`
  ${DateTimeTypeDefinition}
  ${UUIDDefinition}
  ${JSONDefinition}
  ${VoidTypeDefinition}

  "A kategóriák / tesztek listázása: ALL = a sajátok és a megosztottak, OWN = csak a sajátok, SHARED = csak a megosztottak"
  enum Ownership {
    ${Object.values(Ownership).join("\n    ")}
  }

  "Egy felhasználó nyilvános adatai (pl. egy kategória létrehozója)"
  type PublicUser {
    id: UUID!
    name: String!
  }

  ${LIST_TYPES.map(generateList).join("")}
`;

export default typeDefs;
