import { Link, useLocation } from "react-router";
import type { FallbackProps } from "react-error-boundary";
import { FaExclamationTriangle, FaLock, FaArrowLeft, FaRedo } from "react-icons/fa";

import {
  ForbiddenError,
  getErrorMessage,
  hasStatus,
  NotFoundError,
  UnauthorizedError,
} from "../../modules/error.module";
import NotFoundPage from "../NotFound/NotFoundPage";

type ErrorVariant = "unauthorized" | "forbidden" | "unknown";

const getErrorVariant = (error: unknown): ErrorVariant => {
  if (error instanceof UnauthorizedError || hasStatus(error, 401)) return "unauthorized";
  if (error instanceof ForbiddenError || hasStatus(error, 403)) return "forbidden";
  return "unknown";
};

const TITLES: Record<ErrorVariant, string> = {
  unauthorized: "Bejelentkezés szükséges",
  forbidden: "Hozzáférés megtagadva",
  unknown: "Váratlan hiba történt",
};

const ErrorPage = ({ error, resetErrorBoundary }: Partial<FallbackProps>) => {
  const location = useLocation();

  if (error instanceof NotFoundError || hasStatus(error, 404)) return <NotFoundPage />;

  const variant = getErrorVariant(error);
  const isLocked = variant !== "unknown";
  // Bejelentkezés után ugyanide térünk vissza
  const loginUrl = `/auth/login?redirect=${encodeURIComponent(location.pathname + location.search)}`;

  const description =
    variant === "unauthorized"
      ? "Jelentkezzen be az oldal tartalmának megtekintéséhez."
      : variant === "forbidden"
        ? getErrorMessage(error)
        : "Valami hiba lépett fel az oldal betöltése közben. Próbálja újra, vagy lépjen vissza a főoldalra.";

  return (
    <main
      className="page"
      style={{ display: "flex", alignItems: "center", justifyContent: "center" }}
      role="alert"
    >
      <div style={{ textAlign: "center", maxWidth: "440px" }}>
        <div
          style={{
            width: "72px",
            height: "72px",
            borderRadius: "50%",
            background: isLocked ? "rgba(251, 191, 36, 0.1)" : "rgba(248, 113, 113, 0.1)",
            border: `2px solid ${isLocked ? "rgba(251, 191, 36, 0.25)" : "rgba(248, 113, 113, 0.25)"}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 20px",
          }}
        >
          {isLocked ? (
            <FaLock style={{ fontSize: "28px", color: "#fbbf24" }} />
          ) : (
            <FaExclamationTriangle style={{ fontSize: "28px", color: "#f87171" }} />
          )}
        </div>

        <h1 style={{ fontSize: "22px", fontWeight: 700, marginBottom: "10px" }}>
          {TITLES[variant]}
        </h1>

        <p style={{ fontSize: "15px", color: "#64748b", marginBottom: "32px", lineHeight: 1.6 }}>
          {description}
        </p>

        <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
          {variant === "unauthorized" && (
            <Link to={loginUrl}>
              <button className="btn icon-btn-with-text" style={{ width: "auto" }}>
                <span className="btn-icon">
                  <FaLock />
                </span>
                <span className="btn-text">Bejelentkezés</span>
              </button>
            </Link>
          )}
          {variant === "unknown" && resetErrorBoundary && (
            <button
              className="btn icon-btn-with-text"
              style={{ width: "auto" }}
              onClick={resetErrorBoundary}
            >
              <span className="btn-icon">
                <FaRedo />
              </span>
              <span className="btn-text">Újrapróbálás</span>
            </button>
          )}

          <Link to="/">
            <button className="btn secondary-btn icon-btn-with-text" style={{ width: "auto" }}>
              <span className="btn-icon">
                <FaArrowLeft />
              </span>
              <span className="btn-text">Főoldal</span>
            </button>
          </Link>
        </div>

        {import.meta.env.DEV && error instanceof Error && (
          <details style={{ marginTop: "24px", textAlign: "left", color: "#64748b" }}>
            <summary>Hiba részletei</summary>
            <pre style={{ whiteSpace: "pre-wrap", fontSize: "12px" }}>
              {error.name}: {error.message}
            </pre>
          </details>
        )}
      </div>
    </main>
  );
};

export default ErrorPage;
