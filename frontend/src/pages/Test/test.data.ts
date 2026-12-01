import type { LoaderFunctionArgs } from "react-router";

import { getCategories, type Category } from "../../services/category.service";
import { getTasks } from "../../services/task.service";
import { getPractice, getTest, getTests } from "../../services/test.service";
import type { Task } from "../../types/task.type";

export type TestControllerData = {
  // Új tesztnél a választható kategóriák (szerkesztéskor a kategória nem módosítható)
  categories: Category[];
  test: Awaited<ReturnType<typeof getTest>> | null;
  // A teszt kategóriájának feladatai (ezek közül rögzíthetők a teszt feladatai)
  availableTasks: Task[];
};

export const testsLoader = () => getTests();

export const testNewLoader = async (): Promise<TestControllerData> => ({
  categories: await getCategories(),
  test: null,
  availableTasks: [],
});

export const testEditLoader = async ({ params }: LoaderFunctionArgs): Promise<TestControllerData> => {
  const test = await getTest(params.id ?? "");
  // Ha a kategória nincs megosztva a felhasználóval, a feladatai nem kérhetők le: ilyenkor csak a teszt
  // rögzített feladatai választhatók
  const availableTasks = await getTasks(test.categoryId).catch(() => test.tasks);
  return { categories: [], test, availableTasks };
};

export const practiceLoader = ({ params }: LoaderFunctionArgs) => getPractice(params.id ?? "");
