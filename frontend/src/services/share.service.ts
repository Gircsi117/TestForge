import { gqlRequest, graphql, type ResultOf } from "../modules/graphql.module";

export type ShareResourceType = "category" | "test";

const ShareInfoFields = graphql(`
  fragment ShareInfoFields on ShareInfo @_unmask {
    code
    users {
      userId
      name
      canEdit
    }
  }
`);

export type ShareInfo = ResultOf<typeof ShareInfoFields>;

//*--------------------------------------------------------------------------------------------------------------------
//* Accept
//*--------------------------------------------------------------------------------------------------------------------
const AcceptShareMutation = graphql(`
  mutation AcceptShare($code: String!) {
    share {
      accept(code: $code) {
        message
        type
        id
      }
    }
  }
`);

export const acceptShare = async (code: string) => {
  const data = await gqlRequest(AcceptShareMutation, { code });
  return data.share!.accept;
};

//*--------------------------------------------------------------------------------------------------------------------
//* Category
//*--------------------------------------------------------------------------------------------------------------------
const CategoryShareQuery = graphql(
  `
    query CategoryShare($id: UUID!) {
      category {
        one(id: $id) {
          name
        }
      }
      share {
        category(id: $id) {
          ...ShareInfoFields
        }
      }
    }
  `,
  [ShareInfoFields],
);

const CategoryShareMutation = graphql(
  `
    mutation CategoryShare(
      $id: UUID!
      $userId: UUID!
      $canEdit: Boolean!
      $createCode: Boolean!
      $deleteCode: Boolean!
      $updateAccess: Boolean!
      $deleteAccess: Boolean!
    ) {
      share {
        createCategoryCode(id: $id) @include(if: $createCode) {
          ...ShareInfoFields
        }
        deleteCategoryCode(id: $id) @include(if: $deleteCode) {
          ...ShareInfoFields
        }
        updateCategoryAccess(id: $id, userId: $userId, canEdit: $canEdit)
          @include(if: $updateAccess) {
          ...ShareInfoFields
        }
        deleteCategoryAccess(id: $id, userId: $userId) @include(if: $deleteAccess) {
          ...ShareInfoFields
        }
      }
    }
  `,
  [ShareInfoFields],
);

//*--------------------------------------------------------------------------------------------------------------------
//* Test
//*--------------------------------------------------------------------------------------------------------------------
const TestShareQuery = graphql(
  `
    query TestShare($id: UUID!) {
      test {
        one(id: $id) {
          name
        }
      }
      share {
        test(id: $id) {
          ...ShareInfoFields
        }
      }
    }
  `,
  [ShareInfoFields],
);

const TestShareMutation = graphql(
  `
    mutation TestShare(
      $id: UUID!
      $userId: UUID!
      $canEdit: Boolean!
      $createCode: Boolean!
      $deleteCode: Boolean!
      $updateAccess: Boolean!
      $deleteAccess: Boolean!
    ) {
      share {
        createTestCode(id: $id) @include(if: $createCode) {
          ...ShareInfoFields
        }
        deleteTestCode(id: $id) @include(if: $deleteCode) {
          ...ShareInfoFields
        }
        updateTestAccess(id: $id, userId: $userId, canEdit: $canEdit) @include(if: $updateAccess) {
          ...ShareInfoFields
        }
        deleteTestAccess(id: $id, userId: $userId) @include(if: $deleteAccess) {
          ...ShareInfoFields
        }
      }
    }
  `,
  [ShareInfoFields],
);

//*--------------------------------------------------------------------------------------------------------------------
//* Get Share Info
//*--------------------------------------------------------------------------------------------------------------------
// A megosztott kategória / teszt neve és a megosztás adatai egy kérésben: csak a tulajdonos kérheti le
// (különben 404)
export const getShareInfo = async (
  type: ShareResourceType,
  id: string,
): Promise<{ name: string; info: ShareInfo }> => {
  if (type === "category") {
    const data = await gqlRequest(CategoryShareQuery, { id });
    return { name: data.category!.one.name, info: data.share!.category };
  }

  const data = await gqlRequest(TestShareQuery, { id });
  return { name: data.test!.one.name, info: data.share!.test };
};

//*--------------------------------------------------------------------------------------------------------------------
//* Share Actions
//*--------------------------------------------------------------------------------------------------------------------
// Egy kezelő művelet (kód létrehozása / törlése, hozzáférés módosítása / törlése); a megosztás frissített adatait adja
type ShareAction =
  | { action: "createCode" }
  | { action: "deleteCode" }
  | { action: "updateAccess"; userId: string; canEdit: boolean }
  | { action: "deleteAccess"; userId: string };

const runShareAction = async (
  type: ShareResourceType,
  id: string,
  payload: ShareAction,
): Promise<ShareInfo> => {
  const variables = {
    id,
    // A nem használt változóknak is kell érték (az ide nem tartozó mezők kimaradnak)
    userId: "userId" in payload ? payload.userId : id,
    canEdit: "canEdit" in payload ? payload.canEdit : false,
    createCode: payload.action === "createCode",
    deleteCode: payload.action === "deleteCode",
    updateAccess: payload.action === "updateAccess",
    deleteAccess: payload.action === "deleteAccess",
  };

  if (type === "category") {
    const { share } = await gqlRequest(CategoryShareMutation, variables);
    const result =
      share?.createCategoryCode ??
      share?.deleteCategoryCode ??
      share?.updateCategoryAccess ??
      share?.deleteCategoryAccess;
    if (!result) throw new Error("A megosztás módosítása nem sikerült.");
    return result;
  }

  const { share } = await gqlRequest(TestShareMutation, variables);
  const result =
    share?.createTestCode ??
    share?.deleteTestCode ??
    share?.updateTestAccess ??
    share?.deleteTestAccess;
  if (!result) throw new Error("A megosztás módosítása nem sikerült.");
  return result;
};

export const createShareCode = (type: ShareResourceType, id: string) =>
  runShareAction(type, id, { action: "createCode" });

export const deleteShareCode = (type: ShareResourceType, id: string) =>
  runShareAction(type, id, { action: "deleteCode" });

export const updateShareAccess = (
  type: ShareResourceType,
  id: string,
  userId: string,
  canEdit: boolean,
) => runShareAction(type, id, { action: "updateAccess", userId, canEdit });

export const deleteShareAccess = (type: ShareResourceType, id: string, userId: string) =>
  runShareAction(type, id, { action: "deleteAccess", userId });
