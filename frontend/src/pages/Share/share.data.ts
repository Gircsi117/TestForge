import type { LoaderFunctionArgs } from "react-router";

import { getShareInfo, type ShareResourceType } from "../../services/share.service";

// A megosztott kategória / teszt neve és a megosztás adatai. A megosztást csak a tulajdonos kérheti le:
// másnak a backend 404-et ad, ilyenkor a hibaoldal jelenik meg.
export const shareLoader =
  (type: ShareResourceType) =>
  async ({ params }: LoaderFunctionArgs) => {
    const id = params.id ?? "";
    const { name, info } = await getShareInfo(type, id);

    return { type, id, name, info };
  };
