export type ListArgs = {
  limit?: number;
  offset?: number;
};

export type List<T = any> = {
  items: T[];
  totalCount: number;
};

export const EMPTY_LIST: List = {
  items: [],
  totalCount: 0,
};

// A kategóriák és tesztek listázásánál: a sajátok, csak a megosztottak, vagy mindkettő
export enum Ownership {
  ALL = "ALL",
  OWN = "OWN",
  SHARED = "SHARED",
}
