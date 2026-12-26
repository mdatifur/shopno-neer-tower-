import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ArrowLeft,
  RotateCw,
  Plus,
  Minus,
  Scan,
  Maximize,
  Printer,
  Layers,
  RotateCcw,
} from "lucide-react";
import { separation } from "./timeline.mjs";
import type { createModel, View } from "./model";
import { units, rooms, project as p } from "./data";
import { num, Photo, Pager, Modal, swipe } from "./shared";
export function jump(plan = false) {
  const el = document.getElementById("explore")!;
  const end = el.offsetHeight - el.firstElementChild!.clientHeight;
  window.scrollTo({
    top: el.offsetTop + (plan ? 0.55 : 0.06) * end,
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
}
function Tour({ initial, close }: { initial: number; close: () => void }) {
  const [at, set] = useState(initial);
  const move = (n: number) => set((v) => (v + n + rooms.length) % rooms.length);
  const [, name, detail] = rooms[at];
  return (
    <Modal label="Interior tour" close={close} keys={move}>
      <div className="tour">
        <div className="pan" {...swipe(move)}>
          {rooms.map(
            ([src, room], i) =>
              (i === at ||
                i === (at + 1) % rooms.length ||
                i === (at + rooms.length - 1) % rooms.length) && (
                <div
                  className={i === at ? "current" : ""}
                  key={src}
                  aria-hidden={i !== at}
                >
                  <Photo id={src} alt={room + " concept"} eager />
                </div>
              ),
          )}
        </div>
        <button className="back" onClick={close}>
          <ArrowLeft /> Back to floor plan
        </button>
        <button
          className="hot"
          aria-label={"Enter " + rooms[(at + 1) % rooms.length][1]}
          onClick={() => move(1)}
        >
          <Plus />
          {rooms[(at + 1) % rooms.length][1]}
        </button>
        <div className="caption" aria-live="polite">
          <div>
            <small>Interior concept · {num(at + 1)}</small>
            <h2>{name}</h2>
            {detail}
          </div>
          <Pager at={at} total={rooms.length} move={move} />
        </div>
        {typeof document !== "undefined" && document.fullscreenEnabled && (
          <button
            className="full"
            aria-label="Toggle fullscreen"
            onClick={() =>
              document.fullscreenElement
                ? document.exitFullscreen()
                : document.querySelector("dialog")?.requestFullscreen?.()
            }
          >
            <Maximize />
          </button>
        )}
      </div>
    </Modal>
  );
}
export default function Explorer({
  unit,
  choose,
}: {
  unit: number;
  choose: (i: number) => void;
}) {
  const wrap = useRef<HTMLElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [floor, setFloor] = useState(p.floors),
    [plan, setPlan] = useState(false),
    [fallback, setFallback] = useState(false),
    [tour, setTour] = useState(-1),
    [hint, setHint] = useState(-1),
    [ready, setReady] = useState(false);
  const [preview, hover] = useState(0);
  const [overhead, setOverhead] = useState(false);
  const view = useRef<View>({
    unit: 0,
    preview: 0,
    floor: p.floors,
    angle: 0,
    progress: 0,
    zoom: 1,
    top: false,
    room: -1,
  });
  const engine = useRef<ReturnType<typeof createModel> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function change(props: Partial<View>) {
    Object.assign(view.current, props);
    engine.current?.wake();
  }
  useEffect(() => {
    change({ unit, floor, preview });
  }, [unit, floor, preview]);
  useEffect(() => {
    let live = true;
    const el = wrap.current!;
    function onScroll() {
      const t =
        -el.getBoundingClientRect().top /
        (el.offsetHeight - el.firstElementChild!.clientHeight);
      const progress = separation(t);
      setPlan(progress >= 0.86);
      if (progress > 0.01) hover(0);
      change({ progress });
      if (progress < 0.86) {
        clearTimeout(timer.current);
        change({ room: -1 });
      }
    }
    onScroll();
    window.addEventListener("scroll", onScroll);
    window.addEventListener("resize", onScroll);
    const fail = () => {
      if (live) setFallback(true);
    };
    const observer = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        observer.disconnect();
        if (
          !canvas.current?.getContext("webgl2", {
            antialias: true,
            alpha: true,
          })
        ) {
          fail();
          return;
        }
        import("./model")
          .then(({ createModel }) => {
            if (!live) return;
            engine.current = createModel(
              canvas.current!,
              Array.from(el.querySelectorAll(".pin")),
              view.current,
              fail,
            );
            setReady(true);
          })
          .catch(fail);
      },
      { rootMargin: "240px" },
    );
    observer.observe(el);
    return () => {
      live = false;
      clearTimeout(timer.current);
      observer.disconnect();
      engine.current?.dispose();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  const u = units[unit];
  function enter(i: number) {
    clearTimeout(timer.current);
    // Focus can shift a sticky section when returning from print media.
    // Stay inside the fully open hold during the transition to eye level.
    const section = wrap.current!;
    const range =
      section.offsetHeight - section.firstElementChild!.clientHeight;
    const fraction = -section.getBoundingClientRect().top / range;
    if (fraction < 0.47 || fraction > 0.7) {
      window.scrollTo({
        top: section.offsetTop + range * 0.55,
        behavior: "instant",
      });
    }
    change({ room: i });
    timer.current = setTimeout(
      () => setTour(i),
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 440,
    );
  }
  function zoom(n: number) {
    change({ zoom: Math.max(0.78, Math.min(1.21, view.current.zoom + n)) });
  }
  const drag = useRef(0);
  function selectFloor(n: number) {
    hover(0);
    if (n) setFloor(n);
  }
  function pick(e: React.PointerEvent, select = false) {
    if (plan || view.current.progress > 0.01) return;
    const level = engine.current?.pick(e.clientX, e.clientY);
    if (select) selectFloor(level || 0);
    else hover(level || 0);
  }
  return (
    <section id="explore" ref={wrap} aria-label="Interactive tower">
      <div className={"stage " + (plan ? "plan" : "building")}>
        <div className="bar">
          <a href="#home">↑ Overview</a>
          <small>{fallback ? "Drawing" : "Interactive 3D"} · Concept</small>
          <a href="#story">Skip experience ↓</a>
        </div>
        <div className="viewport">
          {fallback ? (
            <Photo id={plan ? u.plan : "tower"} alt="Architectural reference" />
          ) : null}
          {!ready && !fallback && (
            <span className="loading">Preparing the model…</span>
          )}
          <canvas
            ref={canvas}
            hidden={fallback}
            aria-label="Tower model with keyboard controls alongside"
            onPointerMove={(e) => {
              if (!plan && e.pointerType === "mouse") pick(e);
              else if (plan && e.buttons) {
                change({
                  angle: Math.max(
                    -Math.PI,
                    Math.min(
                      Math.PI,
                      view.current.angle + (drag.current - e.clientX) * 0.009,
                    ),
                  ),
                });
                drag.current = e.clientX;
              }
            }}
            onPointerUp={(e) => {
              if (
                !plan &&
                e.pointerType === "touch" &&
                Math.abs(drag.current - e.clientX) < 10
              )
                pick(e, true);
            }}
            onPointerLeave={() => hover(0)}
            onPointerDown={(e) => {
              drag.current = e.clientX;
              e.currentTarget.setPointerCapture(e.pointerId);
              if (!plan && e.pointerType !== "touch") pick(e, true);
            }}
          />
          <div hidden={!plan || fallback}>
            {rooms.map((r, i) => (
              <button
                key={i}
                className="pin"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.focus({ preventScroll: true });
                }}
                aria-label={i + 1 + " " + r[1]}
                onFocus={() => setHint(i)}
                onBlur={() => setHint(-1)}
                onMouseEnter={() => setHint(i)}
                onMouseLeave={() => setHint(-1)}
                onClick={() => enter(i)}
              >
                {i + 1}
                <span aria-hidden="true">{r[1]}</span>
              </button>
            ))}
          </div>
          {!plan ? (
            <div className="floors">
              {Array.from({ length: p.floors }, (_, i) => p.floors - i).map(
                (n) => (
                  <button
                    key={n}
                    aria-label={"Floor " + num(n)}
                    aria-pressed={floor === n}
                    onMouseEnter={() => hover(n)}
                    onMouseLeave={() => hover(0)}
                    onClick={() => selectFloor(n)}
                  >
                    {num(n)}
                  </button>
                ),
              )}
            </div>
          ) : (
            !fallback && (
              <div className="controls">
                <button
                  aria-label="Rotate left"
                  onClick={() =>
                    change({
                      angle: Math.max(-Math.PI, view.current.angle - 0.45),
                    })
                  }
                >
                  <RotateCcw />
                </button>
                <button
                  aria-label="Rotate right"
                  onClick={() =>
                    change({
                      angle: Math.min(Math.PI, view.current.angle + 0.45),
                    })
                  }
                >
                  <RotateCw />
                </button>
                <button aria-label="Zoom out" onClick={() => zoom(-0.1)}>
                  <Minus />
                </button>
                <button aria-label="Zoom in" onClick={() => zoom(0.1)}>
                  <Plus />
                </button>
                <button
                  aria-label="Top view"
                  aria-pressed={overhead}
                  onClick={() => {
                    setOverhead(!overhead);
                    change({ top: !overhead });
                  }}
                >
                  <Layers />
                </button>
                <button
                  aria-label="Reset view"
                  onClick={() => {
                    setOverhead(false);
                    change({ angle: 0, top: false, zoom: 1 });
                  }}
                >
                  <Scan />
                </button>
              </div>
            )
          )}
        </div>
        <aside key={String(plan)}>
          <small>
            {plan
              ? "Floor " + num(floor) + " · Residence"
              : "Choose a residence"}
          </small>
          <h2 aria-live="polite">{plan ? u.label : "Floor " + num(floor)}</h2>
          <div className="tabs">
            {units.map((item, i) => (
              <button
                key={i}
                aria-pressed={unit === i}
                onClick={() => choose(i)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <dl className="specs">
            {[
              [u.size.toLocaleString("en-US"), "Sq ft"],
              [p.beds, "Beds"],
              [p.baths, "Baths"],
            ].map(([n, l]) => (
              <div key={l}>
                <dt>{l}</dt>
                <dd>{n}</dd>
              </div>
            ))}
          </dl>
          <p className="availability">
            {p.availability} · {p.price}
          </p>
          {plan ? (
            <>
              <select
                aria-label="Enter room"
                value=""
                onChange={(e) => enter(+e.target.value)}
              >
                <option value="" disabled>
                  {hint >= 0 ? rooms[hint][1] : "Select a room"}
                </option>
                {rooms.map((r, i) => (
                  <option key={i} value={i}>
                    {i + 1} · {r[1]}
                  </option>
                ))}
              </select>
              <button className="cta" onClick={() => enter(0)}>
                Explore interior <ArrowUpRight />
              </button>
              <div className="actions">
                <button onClick={() => jump()}>
                  <ArrowLeft /> Tower
                </button>
                <button onClick={() => window.print()}>
                  <Printer /> Print plan
                </button>
                <a href="#contact">Visit ↗</a>
              </div>
            </>
          ) : (
            <>
              <button className="cta" onClick={() => jump(true)}>
                View floor plan <ArrowUpRight />
              </button>
              <p className="note">
                {fallback
                  ? "Choose a unit to see its drawing."
                  : preview && preview !== floor
                    ? "Select floor " + num(preview) + " to switch levels."
                    : "Tap a floor or scroll to lift the level."}
              </p>
            </>
          )}
        </aside>
      </div>
      <div className="print">
        <h2>
          {p.name} · {u.label}
        </h2>
        Preliminary drawing · For illustration only
        <img src={"/" + u.plan + ".webp"} alt="Unit drawing" />
      </div>
      {tour >= 0 && (
        <Tour
          initial={tour}
          close={() => {
            setTour(-1);
            change({ room: -1 });
            setHint(-1);
          }}
        />
      )}
    </section>
  );
}
