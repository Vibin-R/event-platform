/** Reorder by dragging the handle, or with the up/down buttons (keyboard and touch). */
import { ChevronDown, ChevronUp, GripVertical, Trash2 } from "lucide-react";
import { useState } from "react";
import { IconButton, cx } from "./ui.jsx";

function move(list, from, to) {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export function SortableList({ items, onChange, canRemove = () => true, renderTitle, renderBody, openId, onToggle }) {
  const [dragging, setDragging] = useState(null);

  return (
    <ul className="space-y-2">
      {items.map((item, index) => {
        const open = openId === item.id;
        return (
          <li
            key={item.id}
            onDragOver={(e) => {
              if (dragging === null) return;
              e.preventDefault();
              if (dragging !== index) {
                onChange(move(items, dragging, index));
                setDragging(index);
              }
            }}
            onDrop={(e) => e.preventDefault()}
            className={cx("rounded-lg border bg-white", open ? "border-brand-300 shadow-sm" : "border-neutral-200", dragging === index && "opacity-50")}
          >
            <div className="flex items-center gap-1 p-2">
              <span
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", item.id);
                  setDragging(index);
                }}
                onDragEnd={() => setDragging(null)}
                className="cursor-grab p-1 text-neutral-400"
                title="Drag to reorder"
              >
                <GripVertical className="size-4" />
              </span>
              <button type="button" className="min-w-0 flex-1 truncate text-left text-sm font-medium" aria-expanded={open} onClick={() => onToggle(open ? null : item.id)}>
                {renderTitle(item)}
              </button>
              <IconButton icon={ChevronUp} label="Move up" disabled={index === 0} onClick={() => onChange(move(items, index, index - 1))} />
              <IconButton icon={ChevronDown} label="Move down" disabled={index === items.length - 1} onClick={() => onChange(move(items, index, index + 1))} />
              <IconButton icon={Trash2} label="Remove" disabled={!canRemove(item)} onClick={() => onChange(items.filter((x) => x.id !== item.id))} />
            </div>
            {open && (
              <div className="space-y-3 border-t border-neutral-100 p-3">
                {renderBody(item, (patch) => onChange(items.map((x) => (x.id === item.id ? { ...x, ...patch } : x))))}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
