import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { FaCheck, FaChevronDown } from "react-icons/fa";

export type SelectOption<V extends string> = {
  value: V;
  label: string;
  // Opcionális színes pötty a felirat előtt (pl. feladattípus)
  color?: string;
};

type Props<V extends string> = {
  value: V;
  options: SelectOption<V>[];
  onChange: (value: V) => void;
  // Ha nincs kiválasztott (vagy az üres értékű opció van kiválasztva), ez látszik halványan
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
};

// A lista legnagyobb magassága; ha alatta nincs ennyi hely (és fölötte több van), felfelé nyílik
const MAX_LIST_HEIGHT = 260;
const GAP = 4;

type Position = { left: number; width: number; top?: number; bottom?: number; maxHeight: number };

// Saját legördülő lista (a natív <select> helyett), az alkalmazás stílusában.
// A lista portálon jelenik meg (fixed pozícióval), így a szülők overflow beállítása nem vágja le.
// Billentyűzet: fel/le, Home/End, Enter/Space (kiválasztás), Escape/Tab (bezárás), betű (ugrás).
const Select = <V extends string>({
  value,
  options,
  onChange,
  placeholder = "Válassz...",
  disabled = false,
  className,
  style,
  "aria-label": ariaLabel,
}: Props<V>) => {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState<Position | null>(null);

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = options[selectedIndex];
  const isPlaceholder = !selected || selected.value === "";

  //*--- Nyitás / zárás
  const openList = (index = selectedIndex) => {
    if (disabled) return;
    setActiveIndex(index >= 0 ? index : 0);
    setOpen(true);
  };

  const closeList = useCallback((focusTrigger = true) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }, []);

  const choose = (index: number) => {
    const option = options[index];
    if (!option) return;
    if (option.value !== value) onChange(option.value);
    closeList();
  };

  //*--- A lista helye a gomb alatt (vagy fölött), görgetéskor / átméretezéskor újraszámolva
  const updatePosition = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const below = window.innerHeight - rect.bottom - GAP * 2;
    const above = rect.top - GAP * 2;
    const openUp = below < Math.min(MAX_LIST_HEIGHT, 160) && above > below;

    setPosition({
      left: rect.left,
      width: rect.width,
      ...(openUp
        ? { bottom: window.innerHeight - rect.top + GAP }
        : { top: rect.bottom + GAP }),
      maxHeight: Math.min(MAX_LIST_HEIGHT, openUp ? above : below),
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition]);

  //*--- Kattintás a komponensen kívül: bezárás
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || listRef.current?.contains(target)) return;
      closeList(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open, closeList]);

  //*--- Az aktív elem mindig látható legyen
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  //*--- Billentyűzet
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const last = options.length - 1;

    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        openList();
      }
      return;
    }

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActiveIndex((index) => Math.min(index + 1, last));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex((index) => Math.max(index - 1, 0));
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        event.preventDefault();
        setActiveIndex(last);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(activeIndex);
        break;
      case "Escape":
        event.preventDefault();
        closeList();
        break;
      case "Tab":
        closeList(false);
        break;
      default:
        // Betű: ugrás a következő, ezzel kezdődő opcióra
        if (event.key.length === 1) {
          const letter = event.key.toLowerCase();
          const start = activeIndex + 1;
          const order = [...options.slice(start), ...options.slice(0, start)];
          const match = order.find((option) => option.label.toLowerCase().startsWith(letter));
          if (match) setActiveIndex(options.indexOf(match));
        }
    }
  };

  const listId = `${id}-list`;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={["select-trigger", open && "open", className].filter(Boolean).join(" ")}
        style={style}
        disabled={disabled}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && activeIndex >= 0 ? `${id}-${activeIndex}` : undefined}
        aria-label={ariaLabel}
        onClick={() => (open ? closeList() : openList())}
        onKeyDown={handleKeyDown}
      >
        {selected?.color && !isPlaceholder && (
          <span className="select-dot" style={{ backgroundColor: selected.color }} />
        )}
        <span className={["select-value", isPlaceholder && "placeholder"].filter(Boolean).join(" ")}>
          {isPlaceholder ? (selected?.label ?? placeholder) : selected.label}
        </span>
        <FaChevronDown className="select-chevron" aria-hidden="true" />
      </button>

      {open &&
        position &&
        createPortal(
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            className="select-list"
            style={{
              left: position.left,
              width: position.width,
              top: position.top,
              bottom: position.bottom,
              maxHeight: position.maxHeight,
            }}
          >
            {options.map((option, index) => {
              const isSelected = index === selectedIndex;
              return (
                <li
                  key={index}
                  id={`${id}-${index}`}
                  data-index={index}
                  role="option"
                  aria-selected={isSelected}
                  className={[
                    "select-option",
                    index === activeIndex && "active",
                    isSelected && "selected",
                    option.value === "" && "placeholder",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  // A gomb ne veszítse el a fókuszt (a billentyűzet ott marad)
                  onPointerDown={(event) => event.preventDefault()}
                  onPointerEnter={() => setActiveIndex(index)}
                  onClick={() => choose(index)}
                >
                  {option.color && (
                    <span className="select-dot" style={{ backgroundColor: option.color }} />
                  )}
                  <span className="select-option-label">{option.label}</span>
                  {isSelected && <FaCheck className="select-check" aria-hidden="true" />}
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </>
  );
};

export default Select;
