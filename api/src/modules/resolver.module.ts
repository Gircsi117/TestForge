import { ResolverType } from "../types/graphql.types";

type NewResolverType = {
  type: ResolverType;
  name: string;
  resolver: Function;
};

const resolversMap = new Map<typeof Resolver, NewResolverType[]>();

class Resolver {
  static get resolvers() {
    const name = this.name.replace("Resolvers", "").replace("Resolver", "");
    const resolvers = resolversMap.get(this) || [];

    if (resolvers.length === 0) return {};

    const result: any = {};

    const firstName = name.charAt(0).toLowerCase() + name.slice(1);

    const items: NewResolverType[] = [
      {
        type: "Query",
        name: `${name}Query`,
        resolver: () => {
          result.Query = {};
          result.Query[firstName] = () => ({});
        },
      },
      {
        type: "Mutation",
        name: `${name}Mutation`,
        resolver: () => {
          result.Mutation = {};
          result.Mutation[firstName] = () => ({});
        },
      },
      {
        type: "Self",
        name: `${name}`,
        resolver: () => ({}),
      },
    ];

    items.forEach((item) => {
      const query: any = {};
      const queries = resolvers.filter((r) => r.type === item.type);
      if (queries.length === 0) return;

      item.resolver();
      queries.forEach((r) => {
        query[r.name] = r.resolver;
      });
      result[item.name] = query;
    });

    return result;
  }

  protected static addResolver(resolver: NewResolverType) {
    if (!resolversMap.has(this)) {
      resolversMap.set(this, []);
    }
    resolversMap.get(this)!.push(resolver);
  }
}

export default Resolver;
