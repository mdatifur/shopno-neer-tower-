import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { project } from "./data";
export const num = (i: number) => String(i).padStart(2, "0");
export function Brand({ close }: { close?: () => void }) {
  return (
    <a onClick={close} className="brand" href="#home">
      <svg
        width="42"
        height="51"
        viewBox="0 0 42 51"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        aria-hidden
      >
        <path d="M2 47V20L14 13V47M8 47V24L21 16V47M21 11L34 19V47M14 10L27 2V47M27 22L40 29V47M0 47H42" />
      </svg>
      <span>
        {project.name}
        <small>{project.suffix}</small>
      </span>
    </a>
  );
}
const dimensions: Record<string, [number, number]> = {
  dusk: [1672, 941],
  third: [1672, 941],
  tower: [1160, 1600],
  one: [1109, 1599],
  two: [1600, 1013],
  three: [1600, 900],
  typical: [1600, 900],
  parking: [1600, 900],
  terrace: [1600, 900],
};
export function Photo({
  id,
  alt,
  eager = false,
}: {
  id: string;
  alt: string;
  eager?: boolean;
}) {
  const [width, height] = dimensions[id] ?? [760, 504];
  return (
    <img
      width={width}
      height={height}
      alt={alt}
      src={"/" + id + ".webp"}
      srcSet={
        eager
          ? undefined
          : "/" + id + "-sm.webp 600w, /" + id + ".webp " + width + "w"
      }
      sizes={eager ? "100vw" : "(max-width:700px) 100vw, 65vw"}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      draggable={false}
    />
  );
}
export function Pager({
  at,
  total,
  move,
}: {
  at: number;
  total: number;
  move: (n: number) => void;
}) {
  return (
    <div
      className="pager"
      role="group"
      aria-label={"Image " + (at + 1) + " of " + total}
    >
      <span>{num(at + 1)}</span>
      <i>
        <b style={{ width: ((at + 1) * 100) / total + "%" }} />
      </i>
      {num(total)}
      <button aria-label="Previous" onClick={() => move(-1)}>
        <ArrowLeft />
      </button>
      <button aria-label="Next" onClick={() => move(1)}>
        <ArrowRight />
      </button>
    </div>
  );
}
export function Modal({
  close,
  children,
  label,
  keys,
}: {
  close: () => void;
  children: React.ReactNode;
  label: string;
  keys?: (n: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    const trigger = document.activeElement;
    const prior = document.body.style.overflow;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = prior;
      if (trigger instanceof HTMLElement)
        trigger.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      aria-label={label}
      ref={ref}
      onCancel={close}
      onKeyDown={(e) => {
        if (keys && ["ArrowRight", "ArrowLeft"].includes(e.key))
          e.preventDefault();
        if (e.key === "ArrowRight") keys?.(1);
        if (e.key === "ArrowLeft") keys?.(-1);
      }}
    >
      <button className="close" aria-label="Close" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
export function swipe(move: (n: number) => void) {
  let x = 0;
  return {
    onPointerDown: (e: React.PointerEvent) => {
      x = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerUp: (e: React.PointerEvent) => {
      if (Math.abs(e.clientX - x) > 45) move(e.clientX < x ? 1 : -1);
    },
  };
}
