import { gql } from "graphql-tag";

import { TaskType } from "../../database/models/task.model";
import { pagination, timestamps } from "../global.args";

const typeDefs = gql`
  enum TaskType {
    ${Object.values(TaskType).join("\n    ")}
  }

  """
  Egy feladat. Az options szerkezete a típustól függ:
  SINGLE_PICK / MULTI_PICK: [{ text, isCorrect }], SORTING: [{ text, index }],
  MATCHING: { groups: [String], items: [{ text, group }] }, ESSAY: { content }
  """
  type Task {
    id: UUID!
    type: TaskType!
    description: String!
    categoryId: UUID!
    options: JSON
    createdBy: UUID!
    ${timestamps}
  }

  input TaskCreateInput {
    categoryId: UUID!
    type: TaskType!
    description: String!
    options: JSON
  }

  input TaskUpdateInput {
    type: TaskType
    description: String
    options: JSON
  }

  type TaskQuery {
    "Egy kategória feladatai"
    all(categoryId: UUID!, ${pagination}): TaskList!
    one(id: UUID!): Task!
  }

  type TaskMutation {
    create(input: TaskCreateInput!): Task!
    update(id: UUID!, input: TaskUpdateInput!): Task!
    delete(id: UUID!): Task!
  }

  type Query {
    task: TaskQuery
  }

  type Mutation {
    task: TaskMutation
  }
`;

export default typeDefs;
