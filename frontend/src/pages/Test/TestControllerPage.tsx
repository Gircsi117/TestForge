import React, { useRef, useState } from "react";
import type { Task } from "../../types/task.type";
import InputHolder from "../../components/input/InputHolder";
import Button from "../../components/button/Button";
import { FaSave, FaTrash, FaShare } from "react-icons/fa";
import { toast } from "react-toastify";
import { getErrorMessage } from "../../modules/error.module";
import { useLoaderData, useNavigate } from "react-router";
import { BiSolidCategory } from "react-icons/bi";
import { TASK_TYPE_META } from "../../constants/taskTypeMeta";
import Section from "../../components/section/Section";
import Label from "../../components/label/Label";
import { getTasks } from "../../services/task.service";
import { createTest, deleteTest, updateTest } from "../../services/test.service";
import type { TestControllerData } from "./test.data";

type Props = {
  type: "new" | "edit";
};

const TestControllerPage: React.FC<Props> = ({ type }) => {
  const navigate = useNavigate();
  const { categories, test, ...data } = useLoaderData() as TestControllerData;

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    test?.categoryId ?? null,
  );
  const [availableTasks, setAvailableTasks] = useState<Task[]>(data.availableTasks);
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>(
    (test?.tasks ?? []).map((t) => t.id),
  );
  const [allowBack, setAllowBack] = useState<boolean>(test?.allowBack ?? true);

  const nameRef = useRef<HTMLInputElement>(null);
  const questionCountRef = useRef<HTMLInputElement>(null);
  const timeRef = useRef<HTMLInputElement>(null);

  // A kiválasztott kategória feladatai (új tesztnél, kategóriaváltáskor)
  const loadTasks = async (categoryId: string) => {
    try {
      setAvailableTasks(await getTasks(categoryId));
    } catch (error) {
      toast.error(getErrorMessage(error));
      setAvailableTasks([]);
    }
  };

  const readValues = () => ({
    name: nameRef.current?.value ?? "",
    questionCount: questionCountRef.current?.valueAsNumber || 0,
    time: timeRef.current?.valueAsNumber || 0,
    allowBack,
    taskIds: selectedTaskIds,
  });

  const toggleTask = (taskId: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(taskId)
        ? prev.filter((i) => i !== taskId)
        : [...prev, taskId],
    );
  };

  const selectCategory = (categoryId: string) => {
    if (selectedCategoryId === categoryId) return;
    setSelectedCategoryId(categoryId);
    setSelectedTaskIds([]);
    loadTasks(categoryId);
  };

  const handleCreate = async () => {
    const values = readValues();
    if (!values.name || !selectedCategoryId) {
      toast.error("Kérem töltse ki az összes mezőt!");
      return;
    }

    try {
      const created = await createTest(selectedCategoryId, values);
      toast.success("Teszt sikeresen létrehozva!");
      navigate(`/tests/edit/${created.id}`, { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleUpdate = async () => {
    if (!test) return;
    const values = readValues();
    if (!values.name) {
      toast.error("Kérem töltse ki az összes mezőt!");
      return;
    }

    try {
      await updateTest(test.id, values);
      toast.success("Teszt sikeresen módosítva!");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleDelete = async () => {
    if (!test) return;
    try {
      await deleteTest(test.id);
      toast.success("Teszt sikeresen törölve!");
      navigate("/tests");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const isOwner = test ? test.isOwner : true;
  const canEdit = test ? test.canEdit : true;

  return (
    <div className="page">
      {/* Action bar */}
      <div
        style={{
          display: "flex",
          gap: "var(--input-padding)",
          justifyContent: "flex-end",
          marginBottom: "var(--content-padding)",
        }}
      >
        {type === "new" && (
          <Button icon={<FaSave />} onClick={handleCreate} style={{ width: "auto" }}>
            Létrehozás
          </Button>
        )}
        {type === "edit" && canEdit && (
          <Button icon={<FaSave />} onClick={handleUpdate} style={{ width: "auto" }}>
            Módosítás
          </Button>
        )}
        {type === "edit" && isOwner && (
          <Button
            icon={<FaTrash />}
            onClick={handleDelete}
            style={{
              width: "auto",
              background: "linear-gradient(180deg,#b91c1c,#991b1b)",
              boxShadow: "0 1px 3px rgba(0,0,0,0.4)",
            }}
          >
            Törlés
          </Button>
        )}
      </div>

      {/* Form section */}
      <Section sectionTitle="Alapadatok">
        <InputHolder text="Teszt neve">
          <input
            type="text"
            ref={nameRef}
            defaultValue={test?.name ?? ""}
            placeholder="Add meg a teszt nevét..."
          />
        </InputHolder>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "var(--content-padding)",
          }}
        >
          <InputHolder text="Kérdések száma">
            <input
              type="number"
              min={0}
              ref={questionCountRef}
              defaultValue={test?.questionCount ?? 0}
            />
          </InputHolder>
          <InputHolder text="Kitöltési idő (perc)">
            <input type="number" min={0} ref={timeRef} defaultValue={test?.time ?? 0} />
          </InputHolder>
        </div>

        <div
          onClick={() => setAllowBack((v) => !v)}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 14px",
            borderRadius: "var(--border-radius)",
            border: `1px solid ${allowBack ? "rgba(52,211,153,0.4)" : "var(--border-color)"}`,
            backgroundColor: allowBack
              ? "rgba(38,95,24,0.18)"
              : "var(--input-color)",
            cursor: "pointer",
            userSelect: "none",
            transition: "border-color 0.15s ease, background-color 0.15s ease",
          }}
        >
          <div>
            <p
              style={{
                fontSize: "14px",
                fontWeight: 600,
                color: allowBack ? "#f1f5f9" : "#94a3b8",
                marginBottom: "2px",
              }}
            >
              Visszalépés engedélyezése
            </p>
            <p style={{ fontSize: "12px", color: "#475569" }}>
              {allowBack
                ? "A kitöltő visszatérhet a már megválaszolt kérdésekre"
                : "A kitöltő nem léphet vissza a korábbi kérdésekre"}
            </p>
          </div>
          <div
            style={{
              width: "44px",
              height: "24px",
              borderRadius: "999px",
              backgroundColor: allowBack ? "#34d399" : "#334155",
              position: "relative",
              flexShrink: 0,
              transition: "background-color 0.2s ease",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: "3px",
                left: allowBack ? "23px" : "3px",
                width: "18px",
                height: "18px",
                borderRadius: "50%",
                backgroundColor: "#fff",
                transition: "left 0.2s ease",
              }}
            />
          </div>
        </div>
      </Section>

      {/* Category picker (only for new) */}
      {type === "new" && (
        <Section sectionTitle="Kategória kiválasztása">
          {categories.length === 0 ? (
            <p style={{ color: "#475569", fontSize: "14px" }}>
              Nincs elérhető kategória.
            </p>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                gap: "10px",
              }}
            >
              {categories.map((cat) => {
                const selected = selectedCategoryId === cat.id;
                return (
                  <div
                    key={cat.id}
                    onClick={() => selectCategory(cat.id)}
                    style={{
                      padding: "12px 14px",
                      borderRadius: "var(--border-radius)",
                      border: `1px solid ${selected ? "rgba(52,211,153,0.5)" : "var(--border-color)"}`,
                      backgroundColor: selected
                        ? "rgba(38,95,24,0.22)"
                        : "var(--input-color)",
                      borderTop: `3px solid ${selected ? "#34d399" : "transparent"}`,
                      cursor: "pointer",
                      userSelect: "none",
                      transition:
                        "border-color 0.15s ease, background-color 0.15s ease",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <div
                      style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "8px",
                        backgroundColor: selected
                          ? "rgba(52,211,153,0.2)"
                          : "rgba(255,255,255,0.06)",
                        border: `1px solid ${selected ? "rgba(52,211,153,0.3)" : "rgba(255,255,255,0.08)"}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <BiSolidCategory
                        style={{
                          fontSize: "14px",
                          color: selected ? "#34d399" : "#475569",
                        }}
                      />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p
                        style={{
                          fontSize: "14px",
                          fontWeight: selected ? 600 : 400,
                          color: selected ? "#f1f5f9" : "#94a3b8",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {cat.name}
                      </p>
                      {cat.description && (
                        <p
                          style={{
                            fontSize: "12px",
                            color: "#475569",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {cat.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Section>
      )}

      {/* Task picker */}
      {availableTasks.length > 0 && (
        <Section>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "var(--content-padding)",
            }}
          >
            <p className="section-title" style={{ marginBottom: 0 }}>
              Rögzített feladatok
            </p>
            <span
              style={{
                fontSize: "12px",
                padding: "2px 10px",
                borderRadius: "999px",
                backgroundColor:
                  selectedTaskIds.length > 0
                    ? "rgba(38,95,24,0.25)"
                    : "rgba(255,255,255,0.05)",
                color: selectedTaskIds.length > 0 ? "#34d399" : "#64748b",
                border: `1px solid ${selectedTaskIds.length > 0 ? "rgba(52,211,153,0.3)" : "rgba(255,255,255,0.08)"}`,
              }}
            >
              {selectedTaskIds.length} / {availableTasks.length} kiválasztva
            </span>
          </div>

          <div className="card-grid">
            {availableTasks.map((task) => {
              const selected = selectedTaskIds.includes(task.id);
              const meta = TASK_TYPE_META[task.type];
              return (
                <div
                  key={task.id}
                  onClick={() => toggleTask(task.id)}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "var(--border-radius)",
                    border: `1px solid ${selected ? "rgba(52,211,153,0.4)" : "var(--border-color)"}`,
                    borderTop: `3px solid ${selected ? "#34d399" : "transparent"}`,
                    backgroundColor: selected
                      ? "rgba(38,95,24,0.18)"
                      : "var(--input-color)",
                    cursor: "pointer",
                    userSelect: "none",
                    transition:
                      "border-color 0.15s ease, background-color 0.15s ease",
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                    }}
                  >
                    <Label background={meta.bg} color={meta.color}>
                      {meta.label}
                    </Label>
                    <div
                      style={{
                        width: "18px",
                        height: "18px",
                        borderRadius: "50%",
                        border: `2px solid ${selected ? "#34d399" : "#334155"}`,
                        backgroundColor: selected ? "#34d399" : "transparent",
                        flexShrink: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        transition: "all 0.15s ease",
                      }}
                    >
                      {selected && (
                        <span
                          style={{
                            fontSize: "10px",
                            color: "#000",
                            fontWeight: 700,
                          }}
                        >
                          ✓
                        </span>
                      )}
                    </div>
                  </div>
                  <p
                    style={{
                      fontSize: "14px",
                      color: selected ? "#f1f5f9" : "#94a3b8",
                      lineHeight: "1.4",
                    }}
                  >
                    {task.description}
                  </p>
                </div>
              );
            })}
          </div>
        </Section>
      )}

      {type === "edit" && test && isOwner && (
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "var(--content-padding)" }}>
          <Button
            icon={<FaShare />}
            onClick={() => navigate(`/tests/${test.id}/share`)}
            style={{ width: "auto" }}
          >
            Megosztás kezelése
          </Button>
        </div>
      )}
    </div>
  );
};

export default TestControllerPage;
