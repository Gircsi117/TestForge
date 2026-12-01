import { MAX_LIST_LIMIT } from "../consts";
import { errorHandler } from "../modules/error.module";
import AuthService from "../services/auth.service";
import { GraphQLResolverParams, ResolverType } from "../types/graphql.types";

interface GraphQLDefinition {
  (type?: ResolverType): MethodDecorator;
  Auth(): MethodDecorator;
}

//*--------------------------------------------------------------------------------------------------------------------
//* Limit Args
//*--------------------------------------------------------------------------------------------------------------------
// A lapozható mezők (amelyeknek van "limit" argumentuma) limit értékének korlátozása 1 és MAX_LIST_LIMIT közé
function limitArgs({ args, info }: GraphQLResolverParams) {
  const field = info?.parentType.getFields()[info.fieldName];
  if (!field?.args.some((arg) => arg.name === "limit")) return args;

  const limit = typeof args?.limit === "number" ? args.limit : MAX_LIST_LIMIT;
  const offset = typeof args?.offset === "number" ? Math.max(Math.trunc(args.offset), 0) : 0;
  return { ...args, limit: Math.min(Math.max(Math.trunc(limit), 1), MAX_LIST_LIMIT), offset };
}

//*--------------------------------------------------------------------------------------------------------------------
//* Resolver creation and Error handling
//*--------------------------------------------------------------------------------------------------------------------
// A resolver a (parent, args, context, info) paraméterek helyett egy objektumot kap: { parent, args, context, info }
function GraphQLFunction(type?: ResolverType) {
  return function (target: any, propertyName: string | symbol, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    if (typeof originalMethod !== "function") return descriptor;

    descriptor.value = async function (this: unknown, ...args: unknown[]) {
      const objectifiedArgs = {
        parent: args[0],
        args: args[1],
        context: args[2],
        info: args[3],
      } as GraphQLResolverParams;
      objectifiedArgs.args = limitArgs(objectifiedArgs);

      try {
        return await originalMethod.call(this, objectifiedArgs);
      } catch (err) {
        const { reply, request } = objectifiedArgs.context;
        const { info } = objectifiedArgs;
        const source = info ? `${info.parentType.name}.${info.fieldName}` : undefined;
        return errorHandler(err as Error, request, reply, source);
      }
    };

    if (target.constructor.addResolver && type)
      target.constructor.addResolver({
        type,
        name: propertyName.toString(),
        resolver: descriptor.value,
      });

    return descriptor;
  } as MethodDecorator;
}

//*------------------------------------------------------------------------------------------------------------------
//* Check User Authentication
//*------------------------------------------------------------------------------------------------------------------
// A GraphQL() alatt kell állnia (előbb fut le), mert már az objektummá alakított paramétereket kapja
GraphQLFunction.Auth = function () {
  return function (_target: object, _propertyName: string | symbol, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    if (typeof originalMethod !== "function") return descriptor;

    descriptor.value = async function (this: unknown, ...args: unknown[]) {
      const { context } = args[0] as GraphQLResolverParams;
      const { request, reply } = context;

      // A párhuzamosan futó mezők ugyanazt a hitelesítést várják meg, így a checkAuth kérésenként csak egyszer fut
      if (!context.user) {
        context.authPromise ??= AuthService.checkAuth(request, reply);
        context.user = await context.authPromise;
        request.currentUser = context.user;
      }

      return await originalMethod.call(this, ...args);
    };

    return descriptor;
  } as MethodDecorator;
};

const GraphQL = GraphQLFunction as GraphQLDefinition;
export default GraphQL;
