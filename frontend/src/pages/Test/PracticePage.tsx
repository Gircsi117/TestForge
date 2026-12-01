import { useLoaderData } from "react-router";
import { toast } from "react-toastify";
import { getErrorMessage } from "../../modules/error.module";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createHistory } from "../../services/history.service";
import type { practiceLoader } from "./test.data";
import Button from "../../components/button/Button";
import { usePracticeStore } from "../../stores/practice.store";
import {
  TaskType,
  type MatchOptions,
  type PickOptions,
  type SortOptions,
  type Task,
  type TaskOptions,
} from "../../types/task.type";
import EssayTask from "./Tasks/EssayTask";
import MatchTask from "./Tasks/MatchTask";
import PickTask from "./Tasks/PickTask";
import SortTask from "./Tasks/SortTask";
import { AiOutlineFileDone } from "react-icons/ai";
import { FaSave } from "react-icons/fa";
import { MdTimer } from "react-icons/md";
import { formatTime } from "../../modules/time.module";
import { isSortAnswerCorrect } from "../../modules/sort.module";

const isTaskCorrect = (
  task: Task,
  answer: TaskOptions | string,
  essayGrades: Map<string, boolean>,
): boolean => {
  switch (task.type) {
    case TaskType.SINGLE_PICK:
    case TaskType.MULTI_PICK: {
      const correct = task.options as PickOptions;
      const userAnswer = answer as PickOptions;
      return correct.every((correctOpt) => {
        const userOpt = userAnswer.find((o) => o.text === correctOpt.text);
        return userOpt?.isCorrect === correctOpt.isCorrect;
      });
    }
    case TaskType.SORTING: {
      return isSortAnswerCorrect(answer as SortOptions, task.options as SortOptions);
    }
    case TaskType.MATCHING: {
      const correct = task.options as MatchOptions;
      const userAnswer = answer as MatchOptions;
      return correct.items.every((correctItem) => {
        const userItem = userAnswer.items.find(
          (i) => i.text === correctItem.text,
        );
        return userItem?.group === correctItem.group;
      });
    }
    case TaskType.ESSAY:
      return essayGrades.get(task.id) ?? false;
    default:
      return false;
  }
};

const calculateScore = (
  tasks: Task[],
  answers: Map<string, TaskOptions | string>,
  essayGrades: Map<string, boolean>,
): number =>
  tasks.reduce((score, task) => {
    const answer = answers.get(task.id);
    if (answer === undefined) return score;
    return isTaskCorrect(task, answer, essayGrades) ? score + 1 : score;
  }, 0);

const PracticePage = () => {
  const { test, tasks: practiceTasks } = useLoaderData<typeof practiceLoader>();
  const id = test.id;

  const {
    tasks,
    setTasks,
    currentTask,
    setCurrentTask,
    answers,
    isDone,
    setIsDone,
    essayGrades,
    reset,
  } = usePracticeStore();

  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const testName = test.name;
  const allowBack = test.allowBack;
  const [saved, setSaved] = useState(false);
  const startTimeRef = useRef<number>(Date.now());
  const hasTimer = timeLeft !== null;

  // A gyakorlás indítása a loader által betöltött (összekevert) feladatokkal
  useEffect(() => {
    reset();
    setTasks(practiceTasks);
    setCurrentTask(practiceTasks[0] ?? null);
    startTimeRef.current = Date.now();
    setTimeLeft(test.time > 0 ? test.time * 60 : null);

    return () => {
      reset();
    };
  }, [practiceTasks, test.time, reset, setTasks, setCurrentTask]);

  useEffect(() => {
    if (!hasTimer || isDone) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null || prev <= 0) return prev;
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [hasTimer, isDone]);

  useEffect(() => {
    if (timeLeft === 0) {
      toast.error("Lejárt az idő!", { autoClose: false });
    }
  }, [timeLeft]);

  const score = useMemo(
    () => (isDone ? calculateScore(tasks, answers, essayGrades) : null),
    [isDone, tasks, answers, essayGrades],
  );

  const gradableCount = useMemo(() => tasks.length, [tasks]);

  const ungradedEssayCount = useMemo(
    () =>
      isDone
        ? tasks.filter(
            (t) => t.type === TaskType.ESSAY && !essayGrades.has(t.id),
          ).length
        : 0,
    [isDone, tasks, essayGrades],
  );

  const saveHistory = async () => {
    if (score === null) return;
    const timeTaken = Math.floor((Date.now() - startTimeRef.current) / 1000);
    try {
      await createHistory({
        testId: id,
        testName,
        score,
        maxScore: gradableCount,
        timeTaken,
      });
      setSaved(true);
      toast.success("Eredmény elmentve!");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const generateTask = useCallback(() => {
    switch (currentTask?.type) {
      case TaskType.ESSAY:
        return <EssayTask key={currentTask.id} />;
      case TaskType.MATCHING:
        return <MatchTask key={currentTask.id} />;
      case TaskType.SINGLE_PICK:
        return <PickTask key={currentTask.id} />;
      case TaskType.MULTI_PICK:
        return <PickTask key={currentTask.id} />;
      case TaskType.SORTING:
        return <SortTask key={currentTask.id} />;
      default:
        return null;
    }
  }, [currentTask]);

  if (!tasks.length || !currentTask)
    return <div className="page">Loading...</div>;

  return (
    <div className="page">
      {isDone && score !== null && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--input-padding)",
            padding: "var(--input-padding) var(--content-padding)",
            marginBottom: "var(--content-padding)",
            backgroundColor: "var(--input-color)",
            border: "1px solid var(--border-color)",
            borderRadius: "var(--border-radius)",
          }}
        >
          <span style={{ fontSize: "24px", fontWeight: "bold" }}>
            {score}/{gradableCount}
          </span>
          <span style={{ color: "gray" }}>pont</span>
          {ungradedEssayCount > 0 && (
            <span style={{ color: "#fb923c", fontSize: "14px" }}>
              ({ungradedEssayCount} esszé még nincs értékelve)
            </span>
          )}
        </div>
      )}

      <div style={{ marginBottom: "var(--input-padding)" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "4px",
          }}
        >
          <span style={{ fontSize: "14px", color: "gray" }}>
            Megválaszolt feladatok
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span
              style={{ fontSize: "14px", fontVariantNumeric: "tabular-nums" }}
            >
              {answers.size}/{tasks.length}
            </span>
            {hasTimer && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  color: timeLeft! <= 60 ? "#ef4444" : "inherit",
                }}
              >
                <MdTimer style={{ fontSize: "16px" }} />
                <span
                  style={{
                    fontSize: "14px",
                    fontVariantNumeric: "tabular-nums",
                    fontWeight: 500,
                  }}
                >
                  {formatTime(timeLeft!)}
                </span>
              </div>
            )}
          </div>
        </div>
        <div
          style={{
            width: "100%",
            height: "6px",
            backgroundColor: "var(--border-color)",
            borderRadius: "999px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${(answers.size / tasks.length) * 100}%`,
              backgroundColor: "var(--button-background)",
              borderRadius: "999px",
              transition: "width 0.3s ease",
            }}
          />
        </div>
      </div>
      <div
        style={{
          display: "flex",
          gap: "1rem",
          overflowX: "auto",
          width: "100%",
          marginBottom: "1rem",
        }}
      >
        {tasks.map((task, index) => {
          const isCurrent = currentTask?.id === task.id;
          const isAnswered = answers.has(task.id);
          const currentIndex = tasks.findIndex((t) => t.id === currentTask?.id);
          const isBackBlocked = !allowBack && (index < currentIndex || index > currentIndex + 1);
          return (
            <Button
              key={task.id}
              style={{
                minWidth: "40px",
                background: isCurrent
                  ? "linear-gradient(180deg, #3b82f6 0%, #2563eb 100%)"
                  : isAnswered
                    ? "linear-gradient(180deg, #1e40af 0%, #1e3a5f 100%)"
                    : "var(--input-color)",
                outline: isCurrent ? "2px solid #60a5fa" : "none",
                outlineOffset: "2px",
                opacity: isBackBlocked ? 0.4 : 1,
                cursor: isBackBlocked ? "not-allowed" : undefined,
              }}
              onClick={() => { if (!isBackBlocked) setCurrentTask(task); }}
            >
              {index + 1}.
            </Button>
          );
        })}
      </div>
      <div style={{ marginBottom: "2rem" }}>
        {answers.size >= tasks.length && !isDone && (
          <Button
            onClick={() => {
              setIsDone(true);
              setCurrentTask(tasks[0]);
            }}
            style={{ marginLeft: "auto" }}
            icon={<AiOutlineFileDone />}
          >
            Leadás
          </Button>
        )}
        {isDone && (
          <Button
            onClick={saveHistory}
            style={{ marginLeft: "auto" }}
            icon={<FaSave />}
            disabled={saved}
          >
            {saved ? "Elmentve" : "Mentés"}
          </Button>
        )}
      </div>
      {generateTask()}
    </div>
  );
};

export default PracticePage;
