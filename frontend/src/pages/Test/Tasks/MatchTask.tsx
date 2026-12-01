import { useEffect, useState, type CSSProperties, type KeyboardEvent } from "react";
import { FaCheck, FaTimes } from "react-icons/fa";

import { useDropZones } from "../../../hooks/useDropZones";
import { randomSort } from "../../../modules/random.module";
import { usePracticeStore } from "../../../stores/practice.store";
import type { MatchOptions } from "../../../types/task.type";

// A csoportok színei (az alkalmazás más részein is használt kiemelő színek)
const GROUP_COLORS = ["#34d399", "#60a5fa", "#fb923c", "#a78bfa", "#f472b6", "#fbbf24"];

// A még be nem sorolt elemek "zónája" (a válaszban az üres csoport)
const POOL = "";

const MatchTask = () => {
  const { currentTask, answers, setAnswer, isDone } = usePracticeStore();
  const taskId = currentTask?.id || "";

  // A kiválasztott elem (kattintásos / billentyűzetes párosításhoz): utána a csoportra kattintva kerül oda
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    const answer = answers.get(taskId) as MatchOptions;
    if (answer) return;

    const options = structuredClone(currentTask?.options as unknown as MatchOptions);
    setAnswer(taskId, {
      groups: options.groups,
      items: randomSort(options.items.map((item) => ({ text: item.text, group: POOL }))),
    });
  }, []);

  const answer = answers.get(taskId) as MatchOptions | undefined;
  const solution = currentTask?.options as MatchOptions;

  // Az elem (index) áthelyezése egy csoportba (vagy vissza a besorolandók közé)
  const assign = (index: number, group: string) => {
    if (!answer || isDone) return;
    setAnswer(taskId, {
      ...answer,
      items: answer.items.map((item, i) => (i === index ? { ...item, group } : item)),
    });
    setSelected(null);
  };

  const { drag, startDrag, wasDragged } = useDropZones<number>({ onDrop: assign, disabled: isDone });

  if (!answer) return null;

  const colorOf = (group: string) =>
    GROUP_COLORS[answer.groups.indexOf(group) % GROUP_COLORS.length] ?? GROUP_COLORS[0];

  const isCorrect = (item: MatchOptions["items"][number]) =>
    solution.items.find((s) => s.text === item.text)?.group === item.group;

  //*--- Egy elem kártyája
  const renderChip = (item: MatchOptions["items"][number], index: number) => {
    const result = isDone ? (isCorrect(item) ? "correct" : "wrong") : "";
    const style = item.group ? ({ "--chip-color": colorOf(item.group) } as CSSProperties) : undefined;

    return (
      <button
        key={index}
        type="button"
        className={[
          "match-chip",
          item.group && "assigned",
          selected === index && "selected",
          drag?.key === index && "dragging",
          result,
        ]
          .filter(Boolean)
          .join(" ")}
        style={style}
        disabled={isDone}
        aria-pressed={selected === index}
        onPointerDown={startDrag(index)}
        onClick={(event) => {
          // A zóna kattintása ne fusson le (az a kiválasztott elemet helyezné át)
          event.stopPropagation();
          if (wasDragged()) return;
          setSelected((current) => (current === index ? null : index));
        }}
      >
        {item.text}
        {result === "correct" && <FaCheck className="match-chip-icon" aria-label="helyes" />}
        {result === "wrong" && <FaTimes className="match-chip-icon" aria-label="hibás" />}
      </button>
    );
  };

  //*--- Egy célzóna (csoport vagy a besorolandók)
  const zoneProps = (group: string) => {
    const canPlace = selected !== null && !isDone;
    const place = () => {
      if (selected !== null) assign(selected, group);
    };

    return {
      "data-drop-zone": group,
      className: [
        group === POOL ? "match-pool" : "match-group",
        drag?.zone === group && "over",
        canPlace && "targetable",
      ]
        .filter(Boolean)
        .join(" "),
      onClick: canPlace ? place : undefined,
      role: canPlace ? "button" : undefined,
      tabIndex: canPlace ? 0 : undefined,
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (!canPlace || (event.key !== "Enter" && event.key !== " ")) return;
        event.preventDefault();
        place();
      },
    };
  };

  const items = answer.items.map((item, index) => ({ item, index }));
  const pool = items.filter(({ item }) => item.group === POOL);
  const dragged = drag ? answer.items[drag.key] : null;

  return (
    <div>
      <p style={{ marginBottom: "8px" }}>{currentTask?.description}</p>
      {!isDone && (
        <p className="sort-hint">
          Húzd az elemeket a megfelelő csoportba, vagy kattints egy elemre, majd a csoportra.
        </p>
      )}

      {/* Besorolandó elemek */}
      <div {...zoneProps(POOL)}>
        <p className="match-zone-title">Besorolandó elemek</p>
        <div className="match-chips">
          {pool.length > 0 ? (
            pool.map(({ item, index }) => renderChip(item, index))
          ) : (
            <span className="match-empty">Minden elemet besoroltál.</span>
          )}
        </div>
      </div>

      {/* Csoportok */}
      <div className="match-groups">
        {answer.groups.map((group) => {
          const inGroup = items.filter(({ item }) => item.group === group);
          return (
            <div
              key={group}
              {...zoneProps(group)}
              style={{ "--group-color": colorOf(group) } as CSSProperties}
            >
              <div className="match-group-header">
                <span className="match-group-dot" />
                <span className="match-group-name">{group}</span>
                <span className="match-group-count">{inGroup.length}</span>
              </div>
              <div className="match-chips">
                {inGroup.length > 0 ? (
                  inGroup.map(({ item, index }) => renderChip(item, index))
                ) : (
                  <span className="match-empty">Húzz ide elemeket</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* A húzott elem szellemképe (követi a mutatót) */}
      {drag && dragged && (
        <div
          className="match-chip ghost"
          style={{ left: drag.x, top: drag.y }}
          aria-hidden="true"
        >
          {dragged.text}
        </div>
      )}

      {isDone && (
        <div style={{ marginTop: "20px" }}>
          <p style={{ marginBottom: "10px", color: "#94a3b8", fontSize: "14px" }}>
            Helyes csoportosítás:
          </p>
          <div className="match-groups">
            {solution.groups.map((group) => (
              <div
                key={group}
                className="match-group solution"
                style={{ "--group-color": colorOf(group) } as CSSProperties}
              >
                <div className="match-group-header">
                  <span className="match-group-dot" />
                  <span className="match-group-name">{group}</span>
                </div>
                <div className="match-chips">
                  {solution.items
                    .filter((item) => item.group === group)
                    .map((item) => (
                      <span
                        key={item.text}
                        className="match-chip assigned"
                        style={{ "--chip-color": colorOf(group) } as CSSProperties}
                      >
                        {item.text}
                      </span>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MatchTask;
