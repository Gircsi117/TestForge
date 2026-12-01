import React, { useRef, useState } from "react";
import { FaPlus, FaTrash } from "react-icons/fa";
import { MdDragIndicator } from "react-icons/md";

import Button from "../../../components/button/Button";
import InfoBox from "../../../components/info/InfoBox";
import { useSortable } from "../../../hooks/useSortable";
import type { SortOptions, TaskOptions, TaskType } from "../../../types/task.type";

type Props = {
  type: TaskType;
  options: TaskOptions;
  setOptions: React.Dispatch<React.SetStateAction<TaskOptions>>;
};

type SortItem = SortOptions[number];
type Row = { id: number; item: SortItem };

// A helyes sorrend a tömb sorrendje; az index a helyes pozíció (0-tól), mentéskor mindig újraszámoljuk
const withIndexes = (items: SortItem[]): SortOptions =>
  items.map((item, index) => ({ ...item, index }));

const SortTask: React.FC<Props> = ({ options, setOptions }) => {
  const items = ((options || []) as SortOptions).slice().sort((a, b) => a.index - b.index);

  // Stabil sorazonosítók (a React key-hez): húzáskor a szövegmezők nem keverednek össze
  const nextId = useRef(0);
  const [ids, setIds] = useState<number[]>(() => items.map(() => nextId.current++));
  // Ha kívülről változik az elemek száma (pl. típusváltás), új azonosítók
  const rowIds =
    ids.length === items.length ? ids : items.map(() => nextId.current++);
  if (rowIds !== ids) setIds(rowIds);

  const rows: Row[] = items.map((item, i) => ({ id: rowIds[i], item }));

  const update = (next: Row[]) => {
    setIds(next.map((row) => row.id));
    setOptions(withIndexes(next.map((row) => row.item)));
  };

  const { draggingKey, itemProps } = useSortable({
    items: rows,
    getKey: (row) => row.id,
    onChange: update,
    handleOnly: true,
  });

  const addItem = () => update([...rows, { id: nextId.current++, item: { text: "", index: 0 } }]);

  const updateText = (index: number, text: string) =>
    update(rows.map((row, i) => (i === index ? { ...row, item: { ...row.item, text } } : row)));

  const removeItem = (index: number) => update(rows.filter((_, i) => i !== index));

  return (
    <div>
      <InfoBox>
        Add meg az elemeket a helyes sorrendben. A sorrendet a bal oldali fogantyúval húzva
        módosíthatod – a tanuló véletlenszerű sorrendben fogja látni őket, és a helyes sorrendbe
        kell rendeznie.
      </InfoBox>
      <Button icon={<FaPlus />} onClick={addItem}>
        Új elem
      </Button>

      <ol className="sort-list editor" aria-label="Elemek a helyes sorrendben">
        {rows.map((row, i) => (
          <li
            key={row.id}
            {...itemProps(row, i)}
            className={["sort-item", "handle-only", draggingKey === row.id && "dragging"]
              .filter(Boolean)
              .join(" ")}
            aria-roledescription="húzható elem"
            aria-label={`${i + 1}. ${row.item.text || "üres elem"}`}
          >
            <span className="sort-item-handle" data-sort-handle title="Húzd a sorrend módosításához">
              <MdDragIndicator />
            </span>
            <span className="sort-item-index">{i + 1}.</span>
            <input
              type="text"
              value={row.item.text}
              placeholder="Elem szövege..."
              aria-label={`${i + 1}. elem szövege`}
              onChange={(e) => updateText(i, e.target.value)}
            />
            <Button
              icon={<FaTrash />}
              style={{ backgroundColor: "darkred" }}
              aria-label={`${i + 1}. elem törlése`}
              onClick={() => removeItem(i)}
            />
          </li>
        ))}
      </ol>
    </div>
  );
};

export default SortTask;
