import { ErrorBoundary } from "react-error-boundary";
import { Outlet, useLocation, useNavigation } from "react-router";

import ErrorPage from "../../pages/Error/ErrorPage";
import Header from "../header/Header";
import PageLoader from "../loader/PageLoader";
import Navbar from "../navigation/Navbar";

const Layout = () => {
  const { pathname } = useLocation();

  // Másik oldalra navigáláskor, amíg az új oldal loadere fut
  const navigation = useNavigation();
  const pageLoading = navigation.state === "loading" && navigation.location.pathname !== pathname;

  return (
    <>
      <Navbar />
      <div className="content">
        <Header />
        <ErrorBoundary FallbackComponent={ErrorPage} resetKeys={[pathname]}>
          {/* A key miatt útvonalváltáskor az oldal újra mountol (az állapota a loaderből indul) */}
          {pageLoading ? <PageLoader /> : <Outlet key={pathname} />}
        </ErrorBoundary>
      </div>
    </>
  );
};

export default Layout;
