import GraphQL from "../../decorators/graphql.decorator";
import Resolver from "../../modules/resolver.module";
import HealthService from "../../services/health.service";

class HealthResolvers extends Resolver {
  //*------------------------------------------------------------------------------------------------------------------
  //* Uptime
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Query")
  async uptime() {
    return HealthService.uptime();
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* About
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Query")
  async about() {
    return HealthService.about();
  }
}

export default HealthResolvers.resolvers;
