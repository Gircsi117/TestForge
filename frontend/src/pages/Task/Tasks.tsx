import React from "react";
import type { ImportTask, Task } from "../../types/task.type";
import { getErrorMessage } from "../../modules/error.module";
import { toast } from "react-toastify/unstyled";
import { createTask } from "../../services/task.service";
import TaskCard from "./TaskCard";
import Button from "../../components/button/Button";
import { FaFileExport, FaFileImport, FaPlus } from "react-icons/fa";
import { useNavigate, useRevalidator } from "react-router";
import ImportTasksModal from "./ImportTasksModal";

type Props = {
  categoryId: string;
  // A kategória feladatai (a route loaderéből)
  tasks: Task[];
  canEdit?: boolean;
};

const Tasks: React.FC<Props> = ({ categoryId, tasks, canEdit = true }) => {
  const navigate = useNavigate();
  const { revalidate } = useRevalidator();
  const [showImport, setShowImport] = React.useState(false);

  const handleExport = () => {
    const exportData: ImportTask[] = tasks.map(
      ({ description, type, options }) => ({
        description,
        type,
        options,
      }),
    );
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `feladatok-${categoryId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (importedTasks: ImportTask[]) => {
    let successCount = 0;
    for (const task of importedTasks) {
      try {
        await createTask(categoryId, task);
        successCount++;
      } catch (error) {
        toast.error(`"${task.description}" mentése sikertelen: ${getErrorMessage(error)}`);
      }
    }
    if (successCount > 0) {
      toast.success(`${successCount} feladat sikeresen importálva.`);
      await revalidate();
    }
    setShowImport(false);
  };

  return (
    <div>
      <h2 style={{ marginBottom: "10px", marginTop: "50px" }}>Feladatok</h2>
      <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
        {canEdit && (
          <>
            <Button icon={<FaPlus />} onClick={() => navigate(`/tasks/${categoryId}`)}>
              Új feladat
            </Button>
            <Button icon={<FaFileImport />} btnType="secondary" onClick={() => setShowImport(true)}>
              Importálás JSON-ból
            </Button>
          </>
        )}
        <Button icon={<FaFileExport />} btnType="secondary" onClick={handleExport}>
          Exportálás JSON-ba
        </Button>
      </div>
      <div className="card-grid">
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} categoryId={categoryId} />
        ))}
      </div>
      {showImport && (
        <ImportTasksModal
          categoryId={categoryId}
          onClose={() => setShowImport(false)}
          onImport={handleImport}
        />
      )}
    </div>
  );
};

export default Tasks;
