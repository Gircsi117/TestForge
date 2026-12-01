import DataLoader from "dataloader";

import type { Category } from "../database/models/category.model";
import type { Task } from "../database/models/task.model";
import type { Test } from "../database/models/test.model";
import type { User } from "../database/models/user.model";
import CategoryService from "../services/category.service";
import TaskService from "../services/task.service";
import TestService from "../services/test.service";
import UserService from "../services/user.service";

// Kérésenkénti DataLoaderek: egy lista elemeinek ugyanazt a mezőjét (pl. 20 kategória létrehozója) egyetlen
// "WHERE ... IN (...)" lekérdezéssel töltik be, elemenkénti külön lekérdezés (N+1) és join helyett.
//
// cache: false: az egy tickben érkező kéréseket így is összevonja, de a kérés további részében (pl. egy mutáció
// után) nem ad vissza elavult értéket.
const OPTIONS = { cache: false } as const;

type PublicUser = Awaited<ReturnType<typeof UserService.getPublicByIds>>[number];

//*--------------------------------------------------------------------------------------------------------------------
//* Helpers
//*--------------------------------------------------------------------------------------------------------------------
// A sorok a kulcsok sorrendjében (a DataLoader ezt várja); ami nincs meg, az a fallback
function byKey<K, R, V>(
  keys: readonly K[],
  rows: R[],
  getKey: (row: R) => K,
  getValue: (row: R) => V,
  fallback: V,
) {
  const map = new Map<K, V>();
  for (const row of rows) map.set(getKey(row), getValue(row));
  return keys.map((key) => (map.has(key) ? map.get(key)! : fallback));
}

// A sorok kulcsonként csoportosítva, a kulcsok sorrendjében
function groupByKey<K, R, V>(
  keys: readonly K[],
  rows: R[],
  getKey: (row: R) => K,
  getValue: (row: R) => V,
) {
  const map = new Map<K, V[]>();
  for (const row of rows) {
    const key = getKey(row);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(getValue(row));
  }
  return keys.map((key) => map.get(key) ?? []);
}

// Felhasználónként külön DataLoader (egy kérésben gyakorlatilag mindig ugyanaz a felhasználó)
function perUser<K, V>(create: (userId: User["id"]) => DataLoader<K, V>) {
  const loaders = new Map<User["id"], DataLoader<K, V>>();
  return (userId: User["id"]) => {
    let loader = loaders.get(userId);
    if (!loader) {
      loader = create(userId);
      loaders.set(userId, loader);
    }
    return loader;
  };
}

//*--------------------------------------------------------------------------------------------------------------------
//* Create Loaders
//*--------------------------------------------------------------------------------------------------------------------
export function createLoaders() {
  return {
    //* Entitások azonosító alapján
    // Egy felhasználó nyilvános adatai (pl. a létrehozó)
    userById: new DataLoader<User["id"], PublicUser | null>(async (ids) => {
      const rows = await UserService.getPublicByIds([...ids]);
      return byKey(ids, rows, (row) => row.id, (row) => row, null);
    }, OPTIONS),

    // Egy kategória (pl. a teszt kategóriája; a hozzáférést a szülő már ellenőrizte)
    categoryById: new DataLoader<Category["id"], Category | null>(async (ids) => {
      const rows = await CategoryService.getByIds([...ids]);
      return byKey(ids, rows, (row) => row.id, (row) => row, null);
    }, OPTIONS),

    //* A bejelentkezett felhasználó jogai
    // Szerkesztheti-e a vele megosztott kategóriát (a tulajdonosnál nem kell lekérdezni)
    categoryCanEdit: perUser(
      (userId) =>
        new DataLoader<Category["id"], boolean>(async (ids) => {
          const rows = await CategoryService.getSharedAccesses(userId, [...ids]);
          return byKey(ids, rows, (row) => row.categoryId, (row) => row.canEdit, false);
        }, OPTIONS),
    ),

    // Szerkesztheti-e a vele megosztott tesztet (a tulajdonosnál nem kell lekérdezni)
    testCanEdit: perUser(
      (userId) =>
        new DataLoader<Test["id"], boolean>(async (ids) => {
          const rows = await TestService.getSharedAccesses(userId, [...ids]);
          return byKey(ids, rows, (row) => row.testId, (row) => row.canEdit, false);
        }, OPTIONS),
    ),

    // Egy teszt, ha a felhasználónak van hozzáférése (különben null), pl. History.test
    accessibleTest: perUser(
      (userId) =>
        new DataLoader<Test["id"], Test | null>(async (ids) => {
          const rows = await TestService.getByIds(userId, [...ids]);
          return byKey(ids, rows, (row) => row.id, (row) => row, null);
        }, OPTIONS),
    ),

    //* Kapcsolatok
    // A tesztek rögzített feladatai (Test.tasks)
    tasksByTest: new DataLoader<Test["id"], Task[]>(async (ids) => {
      const rows = await TaskService.getByTests([...ids]);
      return groupByKey(ids, rows, (row) => row.testId, (row) => row.task);
    }, OPTIONS),
  };
}

export type Loaders = ReturnType<typeof createLoaders>;
