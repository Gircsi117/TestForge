import { DateTimeResolver, JSONResolver, UUIDResolver, VoidResolver } from "graphql-scalars";

export default {
  DateTime: DateTimeResolver,
  UUID: UUIDResolver,
  JSON: JSONResolver,
  Void: VoidResolver,
};
