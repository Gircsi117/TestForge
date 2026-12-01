import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

type Key = string | number;

type UseSortableArgs<T> = {
  items: T[];
  getKey: (item: T) => Key;
  // Az új sorrend (új tömb)
  onChange: (items: T[]) => void;
  disabled?: boolean;
  // Csak a fogantyúval húzható (pl. ha a sorban beviteli mező is van); különben egérrel az egész sor
  handleOnly?: boolean;
};

// Húzással (egér, érintés, toll) és billentyűzettel (fel/le nyíl) rendezhető lista.
// Pointer eseményekre épül (nem a HTML5 drag & drop-ra), így érintőképernyőn is működik. Érintésnél csak a
// fogantyúval ([data-sort-handle]) indul a húzás, hogy a lista fölött az oldal továbbra is görgethető legyen.
//
// A húzás közbeni mozgást és az elengedést az ablakon figyeljük, nem a húzott elemen (pointer capture-rel):
// átrendezéskor a React áthelyezheti a húzott elemet a DOM-ban, ilyenkor a böngésző elvenné tőle a capture-t,
// és a húzás magától megszakadna (gyors húzásnál ez szinte mindig előfordul).
export function useSortable<T>({
  items,
  getKey,
  onChange,
  disabled = false,
  handleOnly = false,
}: UseSortableArgs<T>) {
  const [draggingKey, setDraggingKey] = useState<Key | null>(null);
  const elements = useRef(new Map<Key, HTMLElement>());

  // Az ablak eseménykezelői mindig a legfrissebb értékeket lássák
  const latest = useRef({ items, getKey, onChange });
  latest.current = { items, getKey, onChange };

  const move = useCallback((from: number, to: number) => {
    const { items, onChange } = latest.current;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  }, []);

  //*--- Húzás közben: mozgás és elengedés az ablakon
  useEffect(() => {
    if (draggingKey === null) return;

    // Az új hely: ahány másik elem közepe a mutató fölött van
    const handleMove = (event: globalThis.PointerEvent) => {
      const { items, getKey } = latest.current;
      const from = items.findIndex((item) => getKey(item) === draggingKey);
      if (from === -1) return;

      let to = 0;
      items.forEach((other, i) => {
        if (i === from) return;
        const rect = elements.current.get(getKey(other))?.getBoundingClientRect();
        if (rect && event.clientY > rect.top + rect.height / 2) to++;
      });

      if (to !== from) move(from, to);
    };

    const handleEnd = () => setDraggingKey(null);

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleEnd);
    window.addEventListener("pointercancel", handleEnd);
    window.addEventListener("blur", handleEnd);

    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleEnd);
      window.removeEventListener("pointercancel", handleEnd);
      window.removeEventListener("blur", handleEnd);
    };
  }, [draggingKey, move]);

  // Ha közben letiltják (pl. kiértékelés), a húzás véget ér
  useEffect(() => {
    if (disabled) setDraggingKey(null);
  }, [disabled]);

  const itemProps = (item: T, index: number) => {
    const key = getKey(item);

    return {
      ref: (element: HTMLElement | null) => {
        if (element) elements.current.set(key, element);
        else elements.current.delete(key);
      },
      tabIndex: disabled ? -1 : 0,

      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (disabled || event.button !== 0) return;
        const fromHandle = (event.target as HTMLElement).closest("[data-sort-handle]");
        if ((handleOnly || event.pointerType !== "mouse") && !fromHandle) return;

        event.preventDefault();
        event.currentTarget.focus();
        setDraggingKey(key);
      },

      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        // Csak magán a soron (a benne lévő beviteli mező nyilai ne mozgassák)
        if (disabled || event.target !== event.currentTarget) return;
        if (event.key === "ArrowUp" && index > 0) {
          event.preventDefault();
          move(index, index - 1);
        } else if (event.key === "ArrowDown" && index < items.length - 1) {
          event.preventDefault();
          move(index, index + 1);
        }
      },
    };
  };

  return { draggingKey, itemProps };
}
