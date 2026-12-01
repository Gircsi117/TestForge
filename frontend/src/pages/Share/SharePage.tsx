import { useLoaderData, useNavigate } from "react-router";
import { FaArrowLeft } from "react-icons/fa";

import ShareSection from "../../components/share/ShareSection";
import Button from "../../components/button/Button";
import type { shareLoader } from "./share.data";

// A megosztás kezelése. A loader csak a tulajdonosnak ad adatot (másnak 404 → hibaoldal).
const SharePage = () => {
  const { type, id, name, info } = useLoaderData<ReturnType<typeof shareLoader>>();
  const navigate = useNavigate();

  const backPath = type === "category" ? `/categories/edit/${id}` : `/tests/edit/${id}`;

  return (
    <div className="page">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--input-padding)",
          marginBottom: "var(--content-padding)",
        }}
      >
        <Button icon={<FaArrowLeft />} onClick={() => navigate(backPath)} style={{ width: "auto" }}>
          Vissza
        </Button>
        <p style={{ fontSize: "16px", fontWeight: 600, color: "#f1f5f9" }}>
          {name} — Megosztás kezelése
        </p>
      </div>

      <ShareSection key={id} type={type} id={id} initialInfo={info} />
    </div>
  );
};

export default SharePage;
