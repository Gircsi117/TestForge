import { Outlet } from "react-router";
import { ToastContainer } from "react-toastify";

// Minden oldal közös kerete: az értesítések (toast) tárolója
const RootLayout = () => {
  return (
    <>
      <Outlet />
      <ToastContainer
        position="top-right"
        autoClose={3000}
        closeOnClick
        pauseOnFocusLoss
        pauseOnHover
        theme="dark"
      />
    </>
  );
};

export default RootLayout;
