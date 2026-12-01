import type { LoaderFunctionArgs } from "react-router";

import { getCategories, getCategoryWithTasks } from "../../services/category.service";

export const categoriesLoader = () => getCategories();

// A szerkesztett kategória a feladataival (egy GraphQL kérés)
export const categoryEditLoader = ({ params }: LoaderFunctionArgs) =>
  getCategoryWithTasks(params.id ?? "");
