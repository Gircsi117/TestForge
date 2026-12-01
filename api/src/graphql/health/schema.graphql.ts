import { gql } from "graphql-tag";

const typeDefs = gql`
  type Uptime {
    seconds: Float!
    formatted: String!
  }

  type Health {
    timestamp: String!
    uptime: Uptime!
    environment: String!
  }

  type AboutCreator {
    name: String!
    github: String!
  }

  type About {
    name: String!
    description: String!
    creator: AboutCreator!
  }

  type HealthQuery {
    uptime: Health!
    about: About!
  }

  type Query {
    health: HealthQuery
  }
`;

export default typeDefs;
