import { useCallback, useEffect } from "react";
import { MdDragIndicator } from "react-icons/md";

import { useSortable } from "../../../hooks/useSortable";
import { randomSort } from "../../../modules/random.module";
import { isSortItemCorrect } from "../../../modules/sort.module";
import { usePracticeStore } from "../../../stores/practice.store";
import type { SortOptions } from "../../../types/task.type";

const SortTask = () => {
  const { currentTask, answers, setAnswer, isDone } = usePracticeStore();
  const taskId = currentTask?.id || "";

  useEffect(() => {
    const answer = answers.get(taskId) as SortOptions;
    if (answer) return;

    const options = structuredClone(currentTask?.options as unknown as SortOptions);
    setAnswer(taskId, randomSort(options));
  }, []);

  const items = (answers.get(taskId) as SortOptions | undefined) ?? [];

  const handleChange = useCallback(
    (next: SortOptions) => setAnswer(taskId, next),
    [setAnswer, taskId],
  );

  const { draggingKey, itemProps } = useSortable({
    items,
    getKey: (option) => option.index,
    onChange: handleChange,
    disabled: isDone,
  });

  return (
    <div>
      <p style={{ marginBottom: "8px" }}>{currentTask?.description}</p>
      {!isDone && (
        <p className="sort-hint">
          Húzd az elemeket a helyes sorrendbe (vagy jelöld ki, és mozgasd a fel/le nyilakkal).
        </p>
      )}

      <ol className="sort-list" aria-label="Rendezendő elemek">
        {items.map((option, index) => {
          // Kiértékelés után: a helyén van-e az elem
          const state = isDone
            ? isSortItemCorrect(items, currentTask?.options as SortOptions, index)
              ? "correct"
              : "wrong"
            : "";

          return (
            <li
              key={option.index}
              {...itemProps(option, index)}
              className={[
                "sort-item",
                draggingKey === option.index && "dragging",
                isDone && "disabled",
                state,
              ]
                .filter(Boolean)
                .join(" ")}
              aria-roledescription="húzható elem"
              aria-label={`${index + 1}. ${option.text}`}
            >
              <span className="sort-item-handle" data-sort-handle aria-hidden="true">
                <MdDragIndicator />
              </span>
              <span className="sort-item-index">{index + 1}.</span>
              <span className="sort-item-text">{option.text}</span>
            </li>
          );
        })}
      </ol>

      {isDone && (
        <div style={{ marginTop: "20px" }}>
          <p style={{ marginBottom: "10px", color: "#94a3b8", fontSize: "14px" }}>
            Helyes sorrend:
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {[...(currentTask?.options as SortOptions)]
              .sort((a, b) => a.index - b.index)
              .map((option, index) => (
                <div
                  key={option.index}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "6px 10px",
                    borderRadius: "var(--border-radius)",
                    backgroundColor: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.06)",
                  }}
                >
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "bold",
                      color: "#fb923c",
                      minWidth: "22px",
                    }}
                  >
                    {index + 1}.
                  </span>
                  <span style={{ fontSize: "14px" }}>{option.text}</span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SortTask;
