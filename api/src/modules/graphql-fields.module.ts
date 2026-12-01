import { GraphQLResolveInfo, Kind, SelectionSetNode } from "graphql";

//*--------------------------------------------------------------------------------------------------------------------
//* Collect Fields
//*--------------------------------------------------------------------------------------------------------------------
function collectFields(
  info: GraphQLResolveInfo,
  selectionSet: SelectionSetNode | undefined,
  fields: Set<string>,
) {
  for (const selection of selectionSet?.selections ?? []) {
    if (selection.kind === Kind.FIELD) fields.add(selection.name.value);
    else if (selection.kind === Kind.INLINE_FRAGMENT)
      collectFields(info, selection.selectionSet, fields);
    else if (selection.kind === Kind.FRAGMENT_SPREAD)
      collectFields(info, info.fragments[selection.name.value]?.selectionSet, fields);
  }
}

//*--------------------------------------------------------------------------------------------------------------------
//* Requested Fields
//*--------------------------------------------------------------------------------------------------------------------
// A mező alatt kért mezők nevei (a fragmentekkel együtt). Pl. "all { totalCount }" esetén: totalCount.
// Ezzel elkerülhető a felesleges munka (pl. a sorok lekérése, ha csak a darabszám kell).
export function requestedFields(info: GraphQLResolveInfo) {
  const fields = new Set<string>();
  for (const node of info.fieldNodes) collectFields(info, node.selectionSet, fields);
  fields.delete("__typename");
  return fields;
}
