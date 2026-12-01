import "./styles/style.scss";
import { createRoot } from "react-dom/client";
import { loadSession } from "./services/auth.service";

await loadSession();
const { default: Route } = await import("./pages/Route");

createRoot(document.getElementById("root")!).render(<Route />);
