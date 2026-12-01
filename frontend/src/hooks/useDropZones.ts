import { useEffect, useRef, useState, type PointerEvent } from "react";

// Ennyi pixel elmozdulás után indul a húzás (alatta kattintásnak számít)
const DRAG_THRESHOLD = 5;

type DragState<K> = {
  key: K;
  // A mutató helye (a húzott elem "szellemképe" ide kerül)
  x: number;
  y: number;
  // A célzóna a mutató alatt (null: nincs zóna alatta)
  zone: string | null;
};

type UseDropZonesArgs<K> = {
  // Elengedéskor: az elem (key) a zónába (zone) került
  onDrop: (key: K, zone: string) => void;
  disabled?: boolean;
};

// A mutató alatti célzóna (data-drop-zone). A szellemképnek pointer-events: none kell, hogy ne takarja el.
const zoneAt = (x: number, y: number) =>
  document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-drop-zone]")?.dataset.dropZone ??
  null;

// Elemek húzása célzónákra (pl. párosítás csoportokba). Pointer eseményekre épül, így egérrel és érintéssel is
// működik. A mozgást és az elengedést az ablakon figyeljük (nem pointer capture-rel), így a húzott elem
// újrarenderelése vagy áthelyezése nem szakítja meg a húzást.
export function useDropZones<K>({ onDrop, disabled = false }: UseDropZonesArgs<K>) {
  const [drag, setDrag] = useState<DragState<K> | null>(null);

  // A lenyomott elem és a lenyomás helye; dragging: túllépte-e már a küszöböt
  const pointer = useRef<{ key: K; x: number; y: number; dragging: boolean } | null>(null);
  // Húzás után a böngésző még kattintást is küld: azt el kell nyelni
  const suppressClick = useRef(false);

  const latestDrop = useRef(onDrop);
  latestDrop.current = onDrop;

  useEffect(() => {
    if (disabled) {
      pointer.current = null;
      setDrag(null);
      return;
    }

    const handleMove = (event: globalThis.PointerEvent) => {
      const current = pointer.current;
      if (!current) return;

      if (!current.dragging) {
        const moved = Math.hypot(event.clientX - current.x, event.clientY - current.y);
        if (moved < DRAG_THRESHOLD) return;
        current.dragging = true;
      }

      setDrag({
        key: current.key,
        x: event.clientX,
        y: event.clientY,
        zone: zoneAt(event.clientX, event.clientY),
      });
    };

    const handleUp = (event: globalThis.PointerEvent) => {
      const current = pointer.current;
      pointer.current = null;
      if (!current?.dragging) return;

      suppressClick.current = true;
      setDrag(null);

      const zone = zoneAt(event.clientX, event.clientY);
      if (zone !== null) latestDrop.current(current.key, zone);
    };

    const handleCancel = () => {
      pointer.current = null;
      setDrag(null);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleCancel);
    window.addEventListener("blur", handleCancel);

    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleCancel);
      window.removeEventListener("blur", handleCancel);
    };
  }, [disabled]);

  // A húzható elem pointerdown kezelője
  const startDrag = (key: K) => (event: PointerEvent<HTMLElement>) => {
    if (disabled || event.button !== 0) return;
    pointer.current = { key, x: event.clientX, y: event.clientY, dragging: false };
  };

  // true: az épp érkező kattintás egy húzás vége volt (nem kell kezelni)
  const wasDragged = () => {
    const result = suppressClick.current;
    suppressClick.current = false;
    return result;
  };

  return { drag, startDrag, wasDragged };
}
