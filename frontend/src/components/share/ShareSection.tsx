import { useState } from "react";
import { toast } from "react-toastify";
import { getErrorMessage } from "../../modules/error.module";
import {
  createShareCode,
  deleteShareAccess,
  deleteShareCode,
  updateShareAccess,
  type ShareInfo,
  type ShareResourceType,
} from "../../services/share.service";
import Section from "../section/Section";
import Button from "../button/Button";
import { FaCopy, FaTrash } from "react-icons/fa";
import { FaKey } from "react-icons/fa6";

type Props = {
  type: ShareResourceType;
  id: string;
  // A megosztás adatai a route loaderéből
  initialInfo: ShareInfo;
};

// A műveletek a megosztás frissített adatait adják vissza: ezzel frissül a lista
const ShareSection: React.FC<Props> = ({ type, id, initialInfo }) => {
  const [info, setInfo] = useState<ShareInfo>(initialInfo);

  const generateCode = async () => {
    try {
      setInfo(await createShareCode(type, id));
      toast.success("Megosztási kód létrehozva!");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const removeCode = async () => {
    try {
      setInfo(await deleteShareCode(type, id));
      toast.success("Megosztási kód törölve!");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const copyCode = () => {
    if (info?.code) {
      navigator.clipboard.writeText(info.code);
      toast.success("Kód vágólapra másolva!");
    }
  };

  const toggleEdit = async (userId: string, currentCanEdit: boolean) => {
    try {
      setInfo(await updateShareAccess(type, id, userId, !currentCanEdit));
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const removeUser = async (userId: string) => {
    try {
      setInfo(await deleteShareAccess(type, id, userId));
      toast.success("Hozzáférés eltávolítva!");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <Section sectionTitle="Megosztás">
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {/* Code section */}
        <div>
          <p style={{ fontSize: "13px", color: "#94a3b8", marginBottom: "10px" }}>
            Megosztási kód
          </p>
          {info?.code ? (
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <div
                style={{
                  fontFamily: "monospace",
                  fontSize: "14px",
                  padding: "8px 14px",
                  borderRadius: "var(--border-radius)",
                  backgroundColor: "rgba(255,255,255,0.05)",
                  border: "1px solid var(--border-color)",
                  letterSpacing: "0.04em",
                  color: "#f1f5f9",
                  wordBreak: "break-all",
                }}
              >
                {info.code}
              </div>
              <Button icon={<FaCopy />} onClick={copyCode} style={{ width: "auto" }}>
                Másolás
              </Button>
              <Button
                icon={<FaTrash />}
                onClick={removeCode}
                style={{
                  width: "auto",
                  background: "linear-gradient(180deg,#b91c1c,#991b1b)",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.4)",
                }}
              >
                Törlés
              </Button>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "14px", color: "#475569" }}>Nincs megosztási kód</span>
              <Button icon={<FaKey />} onClick={generateCode} style={{ width: "auto" }}>
                Kód generálása
              </Button>
            </div>
          )}
        </div>

        {/* Users section */}
        {info && info.users.length > 0 && (
          <div>
            <p style={{ fontSize: "13px", color: "#94a3b8", marginBottom: "10px" }}>
              Hozzáférők ({info.users.length})
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {info.users.map((u) => (
                <div
                  key={u.userId}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: "10px 14px",
                    borderRadius: "var(--border-radius)",
                    backgroundColor: "rgba(255,255,255,0.04)",
                    border: "1px solid var(--border-color)",
                  }}
                >
                  <span style={{ flex: 1, fontSize: "14px" }}>{u.name}</span>

                  {/* canEdit toggle */}
                  <div
                    onClick={() => toggleEdit(u.userId, u.canEdit)}
                    title={u.canEdit ? "Szerkesztési jog megvonása" : "Szerkesztési jog adása"}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      cursor: "pointer",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      fontSize: "12px",
                      fontWeight: 600,
                      border: "1px solid",
                      transition: "all 0.15s ease",
                      backgroundColor: u.canEdit ? "rgba(52,211,153,0.12)" : "rgba(255,255,255,0.05)",
                      borderColor: u.canEdit ? "rgba(52,211,153,0.35)" : "rgba(255,255,255,0.1)",
                      color: u.canEdit ? "#34d399" : "#64748b",
                      userSelect: "none",
                    }}
                  >
                    {u.canEdit ? "Szerkesztő" : "Csak olvasó"}
                  </div>

                  <button
                    onClick={() => removeUser(u.userId)}
                    title="Hozzáférés eltávolítása"
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "#64748b",
                      padding: "4px",
                      display: "flex",
                      alignItems: "center",
                      transition: "color 0.15s",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = "#ef4444")}
                    onMouseLeave={(e) => (e.currentTarget.style.color = "#64748b")}
                  >
                    <FaTrash style={{ fontSize: "13px" }} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {info && info.users.length === 0 && (
          <p style={{ fontSize: "13px", color: "#475569" }}>
            Még senki sem váltotta be ezt a kódot.
          </p>
        )}
      </div>
    </Section>
  );
};

export default ShareSection;
