import { FastifyReply, FastifyRequest } from "fastify";

import { errorHandler } from "../modules/error.module";
import AuthService from "../services/auth.service";
import { HttpMehode } from "../types/http.type";

interface RouteDefinition {
  (method: HttpMehode, path: string): MethodDecorator;
  Auth(): MethodDecorator;
}

//*------------------------------------------------------------------------------------------------------------------
//* Route creation and Error handling
//*------------------------------------------------------------------------------------------------------------------
function RouteFunction(method: HttpMehode, path: string) {
  return function (target: any, _propertyName: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (request: FastifyRequest, reply: FastifyReply) {
      try {
        return await originalMethod.call(this, request, reply);
      } catch (err) {
        return errorHandler(err as Error, request, reply);
      }
    };

    target.constructor.addRoute({
      method,
      path,
      handler: descriptor.value,
    });

    return descriptor;
  } as MethodDecorator;
}

//*------------------------------------------------------------------------------------------------------------------
//* Check User Authentication
//*------------------------------------------------------------------------------------------------------------------
RouteFunction.Auth = function () {
  return function (_target: object, _propertyName: string | symbol, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    if (typeof originalMethod !== "function") return descriptor;

    descriptor.value = async function (this: unknown, ...args: unknown[]) {
      const [request, reply] = args as [FastifyRequest, FastifyReply];

      if (!request.currentUser) {
        request.currentUser = await AuthService.checkAuth(request, reply);
      }

      return await originalMethod.call(this, ...args);
    };

    return descriptor;
  } as MethodDecorator;
};

const Route = RouteFunction as RouteDefinition;
export default Route;
