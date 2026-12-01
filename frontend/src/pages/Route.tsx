import {
  createBrowserRouter,
  useRevalidator,
  useRouteError,
  type RouteObject,
} from "react-router";
import { RouterProvider } from "react-router/dom";

import Layout from "../components/layout/Layout";
import RootLayout from "../components/layout/RootLayout";
import PageLoader from "../components/loader/PageLoader";
import { authMiddleware, guestMiddleware } from "../middlewares/auth.middleware";
import type { ComponentType } from "react";

import LoginPage from "./Auth/LoginPage";
import RegisterPage from "./Auth/RegisterPage";
import { categoriesLoader, categoryEditLoader } from "./Category/category.data";
import ErrorPage from "./Error/ErrorPage";
import { homeLoader } from "./Home/home.data";
import NotFoundPage from "./NotFound/NotFoundPage";
import { shareLoader } from "./Share/share.data";
import { taskEditLoader } from "./Task/task.data";
import { practiceLoader, testEditLoader, testNewLoader, testsLoader } from "./Test/test.data";

// Lusta betöltés: az oldal kódja csak az első megnyitáskor töltődik le (a loaderrel párhuzamosan)
const page =
  <P extends object>(load: () => Promise<{ default: ComponentType<P> }>, props?: P) =>
  async () => {
    const { default: Page } = await load();
    return props ? () => <Page {...props} /> : (Page as ComponentType);
  };

const RouteErrorPage = () => {
  const error = useRouteError();
  const { revalidate } = useRevalidator();
  return <ErrorPage error={error} resetErrorBoundary={() => revalidate()} />;
};

// A bejelentkezést igénylő oldalak közös beállításai
const authRoute = (route: RouteObject): RouteObject => ({
  HydrateFallback: PageLoader,
  ErrorBoundary: RouteErrorPage,
  middleware: [authMiddleware],
  loader: async () => {},
  ...route,
});

const router = createBrowserRouter([
  {
    Component: RootLayout,
    children: [
      //* Bejelentkezés, regisztráció (csak vendégnek)
      {
        path: "/auth",
        ErrorBoundary: RouteErrorPage,
        children: [
          {
            path: "login",
            Component: LoginPage,
            middleware: [guestMiddleware],
            loader: async () => {},
          },
          {
            path: "register",
            Component: RegisterPage,
            middleware: [guestMiddleware],
            loader: async () => {},
          },
          { path: "*", Component: NotFoundPage },
        ],
      },

      //* Az alkalmazás (bejelentkezve)
      {
        Component: Layout,
        children: [
          authRoute({
            index: true,
            lazy: { Component: page(() => import("./Home/HomePage")) },
            loader: homeLoader,
          }),

          //* Kategóriák
          authRoute({
            path: "/categories",
            lazy: { Component: page(() => import("./Category/CategoriesPage")) },
            loader: categoriesLoader,
          }),
          authRoute({
            path: "/categories/new",
            lazy: {
              Component: page(() => import("./Category/CategoryControllerPage"), { type: "new" }),
            },
          }),
          authRoute({
            path: "/categories/edit/:id",
            lazy: {
              Component: page(() => import("./Category/CategoryControllerPage"), { type: "edit" }),
            },
            loader: categoryEditLoader,
          }),
          authRoute({
            path: "/categories/:id/share",
            lazy: { Component: page(() => import("./Share/SharePage")) },
            loader: shareLoader("category"),
          }),

          //* Feladatok
          authRoute({
            path: "/tasks/:categoryId",
            lazy: { Component: page(() => import("./Task/TaskControllerPage")) },
          }),
          authRoute({
            path: "/tasks/:categoryId/:taskId",
            lazy: { Component: page(() => import("./Task/TaskControllerPage")) },
            loader: taskEditLoader,
          }),

          //* Tesztek
          authRoute({
            path: "/tests",
            lazy: { Component: page(() => import("./Test/TestPage")) },
            loader: testsLoader,
          }),
          authRoute({
            path: "/tests/new",
            lazy: {
              Component: page(() => import("./Test/TestControllerPage"), { type: "new" }),
            },
            loader: testNewLoader,
          }),
          authRoute({
            path: "/tests/edit/:id",
            lazy: {
              Component: page(() => import("./Test/TestControllerPage"), { type: "edit" }),
            },
            loader: testEditLoader,
          }),
          authRoute({
            path: "/tests/:id",
            lazy: { Component: page(() => import("./Test/PracticePage")) },
            loader: practiceLoader,
          }),
          authRoute({
            path: "/tests/:id/share",
            lazy: { Component: page(() => import("./Share/SharePage")) },
            loader: shareLoader("test"),
          }),

          //* Fiók
          authRoute({
            path: "/profile",
            lazy: { Component: page(() => import("./Profile/ProfilePage")) },
          }),

          { path: "*", Component: NotFoundPage, ErrorBoundary: RouteErrorPage },
        ],
      },
    ],
  },
]);

const Route = () => {
  return <RouterProvider router={router} />;
};

export default Route;
