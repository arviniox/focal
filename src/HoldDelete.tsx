import { useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";

export const holdSeconds = 2;
const duration = holdSeconds * 1000;
export function HoldDelete({ remove }: { remove: () => void }) {
  const active = useRef<{ source: string | number; timer: number } | null>(
    null,
  );
  const [holding, setHolding] = useState(false);
  function cancel(source?: string | number) {
    if (
      !active.current ||
      (source !== undefined && source !== active.current.source)
    )
      return;
    clearTimeout(active.current.timer);
    active.current = null;
    setHolding(false);
  }
  useEffect(() => {
    const stop = () => cancel();
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      stop();
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, []);
  function start(source: number | string) {
    if (active.current) return;
    setHolding(true);
    active.current = {
      source,
      timer: window.setTimeout(() => {
        cancel();
        if (!document.hidden) remove();
      }, duration),
    };
  }
  return (
    <button
      type="button"
      className="danger hold-delete"
      data-holding={holding}
      style={{ animationDuration: duration + "ms" }}
      onPointerDown={(e) => {
        if (e.button !== 0 || !e.isPrimary || active.current) return;
        e.preventDefault();
        e.currentTarget.focus();
        e.currentTarget.setPointerCapture(e.pointerId);
        start(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (active.current?.source !== e.pointerId) return;
        const r = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        )
          cancel();
      }}
      onPointerUp={(e) => cancel(e.pointerId)}
      onLostPointerCapture={(e) => cancel(e.pointerId)}
      onPointerCancel={(e) => cancel(e.pointerId)}
      onBlur={() => cancel()}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (!e.repeat) start(e.key);
        }
      }}
      onKeyUp={(e) => cancel(e.key)}
    >
      <Trash2 />
      <span>Hold to delete ({holdSeconds}s)</span>
    </button>
  );
}
