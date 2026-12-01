import { useRef, useState } from "react";
import { useLoaderData, useNavigate, useParams } from "react-router";
import { toast } from "react-toastify";
import { getErrorMessage } from "../../modules/error.module";
import { createTask, deleteTask, updateTask } from "../../services/task.service";
import { TaskType, type TaskOptions } from "../../types/task.type";
import type { taskEditLoader } from "./task.data";
import InputHolder from "../../components/input/InputHolder";
import PickTask from "./TaskOptions/PickTask";
import Button from "../../components/button/Button";
import { FaSave, FaTrash } from "react-icons/fa";
import SortTask from "./TaskOptions/SortTask";
import MatchTask from "./TaskOptions/MatchTask";
import EssayTask from "./TaskOptions/EssayTask";
import Section from "../../components/section/Section";
import Select, { type SelectOption } from "../../components/select/Select";
import { TASK_TYPE_META } from "../../constants/taskTypeMeta";

// A feladattípusok (a típus színével)
const TASK_TYPE_OPTIONS: SelectOption<TaskType>[] = [
  { value: TaskType.SINGLE_PICK, label: "Egyválasztós" },
  { value: TaskType.MULTI_PICK, label: "Többválasztós" },
  { value: TaskType.SORTING, label: "Rendezés" },
  { value: TaskType.MATCHING, label: "Párosítás" },
  { value: TaskType.ESSAY, label: "Esszé" },
].map((option) => ({ ...option, color: TASK_TYPE_META[option.value].color }));

const TaskControllerPage = () => {
  const { categoryId = "", taskId = "" } = useParams();
  const navigate = useNavigate();
  // Új feladatnál nincs loader (undefined)
  const task = useLoaderData<typeof taskEditLoader | undefined>() ?? null;

  const [type, setType] = useState<TaskType>(task?.type ?? TaskType.SINGLE_PICK);
  const [options, setOptions] = useState<TaskOptions>(task?.options ?? []);

  const descriptionRef = useRef<HTMLTextAreaElement | null>(null);

  const isEdit = () => !!taskId;

  const handleCreate = async () => {
    try {
      await createTask(categoryId, {
        type,
        description: descriptionRef.current?.value ?? "",
        options,
      });
      toast.success("Feladat sikeresen létrehozva!");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleUpdate = async () => {
    try {
      await updateTask(taskId, { description: descriptionRef.current?.value ?? "", options });
      toast.success("Feladat sikeresen módosítva!");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleDelete = async () => {
    try {
      await deleteTask(taskId);
      toast.success("Feladat sikeresen törölve!");
      navigate(`/categories/edit/${categoryId}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const resetoptions = (type: TaskType) => {
    switch (type) {
      case TaskType.SINGLE_PICK:
        setOptions([]);
        break;
      case TaskType.MULTI_PICK:
        setOptions([]);
        break;
      case TaskType.SORTING:
        setOptions([]);
        break;
      case TaskType.MATCHING:
        setOptions({ groups: [], items: [] });
        break;
      case TaskType.ESSAY:
        setOptions({ content: "" });
        break;

      default:
        break;
    }
  };

  return (
    <main>
      {isEdit() ? (
        <h1>Feladat szerkesztése</h1>
      ) : (
        <h1>Új feladat létrehozása</h1>
      )}
      <div
        style={{
          margin: "12px 0",
          display: "flex",
          flexDirection: "row",
          justifyContent: "flex-end",
          gap: "10px",
        }}
      >
        {!isEdit() && (
          <Button icon={<FaSave />} onClick={handleCreate}>
            Létrehozás
          </Button>
        )}
        {isEdit() && (
          <>
            <Button icon={<FaSave />} onClick={handleUpdate}>
              Módosítás
            </Button>
            <Button
              style={{ backgroundColor: "red" }}
              icon={<FaTrash />}
              onClick={handleDelete}
            >
              Törlés
            </Button>
          </>
        )}
      </div>

      <Section>
        {!isEdit() && (
          <InputHolder text="Feladat típusa">
            <Select
              value={type}
              options={TASK_TYPE_OPTIONS}
              aria-label="Feladat típusa"
              onChange={(value) => {
                setType(value);
                resetoptions(value);
              }}
            />
          </InputHolder>
        )}

        <InputHolder text="Feladat leírása">
          <textarea rows={5} ref={descriptionRef} defaultValue={task?.description ?? ""}></textarea>
        </InputHolder>
      </Section>

      <Section>
        {type === TaskType.SINGLE_PICK && (
          <PickTask type={type} options={options} setOptions={setOptions} />
        )}
        {type === TaskType.MULTI_PICK && (
          <PickTask type={type} options={options} setOptions={setOptions} />
        )}
        {type === TaskType.SORTING && (
          <SortTask type={type} options={options} setOptions={setOptions} />
        )}
        {type === TaskType.MATCHING && (
          <MatchTask type={type} options={options} setOptions={setOptions} />
        )}
        {type === TaskType.ESSAY && (
          <EssayTask options={options} setOptions={setOptions} />
        )}
      </Section>
    </main>
  );
};

export default TaskControllerPage;
