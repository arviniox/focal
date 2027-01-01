import { useEffect, useState, useRef, type ReactNode } from "react";
import { Ellipsis } from "lucide-react";
export function Menu({
  label,
  trigger,
  children,
}: {
  label: string;
  trigger?: ReactNode;
  children: ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!visible) return;
    function dismiss(e: Event) {
      if (!ref.current?.contains(e.target as Node)) setVisible(false);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [visible]);
  return (
    <div
      ref={ref}
      className="relative shrink-0"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setVisible(false);
          ref.current?.querySelector("button")?.focus();
        }
      }}
    >
      <button
        aria-label={label}
        aria-expanded={visible}
        onClick={(event) => {
          event.currentTarget.focus();
          setVisible(!visible);
        }}
      >
        {trigger ?? <Ellipsis />}
      </button>
      {visible && (
        <div
          className={"popup " + (trigger ? "left-0" : "right-0")}
          onClick={() => {
            ref.current?.querySelector("button")?.focus();
            setVisible(false);
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
