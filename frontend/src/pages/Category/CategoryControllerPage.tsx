import React, { useRef, useState } from "react";
import { useLoaderData, useNavigate } from "react-router";
import Button from "../../components/button/Button";
import { FaSave } from "react-icons/fa";
import { FaShare, FaTrash } from "react-icons/fa6";
import InputHolder from "../../components/input/InputHolder";
import { getErrorMessage } from "../../modules/error.module";
import { toast } from "react-toastify";
import Tasks from "../Task/Tasks";
import Section from "../../components/section/Section";
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "../../services/category.service";
import type { categoryEditLoader } from "./category.data";

type Props = {
  type: "new" | "edit";
};

const CategoryControllerPage: React.FC<Props> = ({ type }) => {
  const navigate = useNavigate();
  // Új kategóriánál nincs loader (undefined)
  const data = useLoaderData<typeof categoryEditLoader | undefined>();

  const [category, setCategory] = useState(data?.category ?? null);

  const nameRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const readValues = () => ({
    name: nameRef.current?.value ?? "",
    description: descriptionRef.current?.value ?? "",
  });

  const addCategory = async () => {
    try {
      const created = await createCategory(readValues());
      toast.success("Kategória sikeresen létrehozva!");
      navigate(`/categories/edit/${created.id}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const saveCategory = async () => {
    if (!category) return;
    try {
      setCategory(await updateCategory(category.id, readValues()));
      toast.success("Kategória sikeresen frissítve!");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const removeCategory = async () => {
    if (!category) return;
    try {
      await deleteCategory(category.id);
      toast.success("Kategória sikeresen törölve!");
      navigate("/categories");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const isOwner = category ? category.isOwner : true;
  const canEdit = category ? category.canEdit : true;

  return (
    <div className="page">
      <div
        style={{
          display: "flex",
          gap: "var(--input-padding)",
          justifyContent: "flex-end",
          marginBottom: "var(--content-padding)",
        }}
      >
        {type === "new" && !category && (
          <Button icon={<FaSave />} onClick={addCategory} style={{ width: "auto" }}>
            Létrehozás
          </Button>
        )}
        {(type === "edit" || category) && canEdit && (
          <Button icon={<FaSave />} onClick={saveCategory} style={{ width: "auto" }}>
            Módosítás
          </Button>
        )}
        {(type === "edit" || category) && isOwner && (
          <Button
            icon={<FaTrash />}
            onClick={removeCategory}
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

      <Section sectionTitle="Alapadatok">
        <InputHolder text="Kategória neve">
          <input
            type="text"
            ref={nameRef}
            defaultValue={category?.name ?? ""}
            disabled={!canEdit}
          />
        </InputHolder>
        <InputHolder text="Kategória leírása">
          <textarea
            rows={5}
            ref={descriptionRef}
            defaultValue={category?.description ?? ""}
            disabled={!canEdit}
          />
        </InputHolder>
      </Section>

      {category && isOwner && (
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "var(--content-padding)" }}>
          <Button
            icon={<FaShare />}
            onClick={() => navigate(`/categories/${category.id}/share`)}
            style={{ width: "auto" }}
          >
            Megosztás kezelése
          </Button>
        </div>
      )}

      {category && data && (
        <Tasks categoryId={category.id} tasks={data.tasks} canEdit={canEdit} />
      )}
    </div>
  );
};

export default CategoryControllerPage;
