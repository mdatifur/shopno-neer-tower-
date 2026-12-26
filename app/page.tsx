"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ArrowDown,
  Menu,
  Plus,
  Minus,
  Box,
  MapPin,
} from "lucide-react";
import {
  project as p,
  units,
  links,
  amenities,
  gallery,
  policies,
  title,
} from "./data";
import { Brand, Photo, Modal, Pager, swipe, num } from "./shared";
import Explorer, { jump } from "./Explorer";
import Contact from "./Contact";
function Nav({ close }: { close?: () => void }) {
  return (
    <nav>
      {links.map((l, i) => (
        <a key={l} onClick={close} href={"#" + (i ? l.toLowerCase() : "home")}>
          {l}
        </a>
      ))}
    </nav>
  );
}
function Hero() {
  const [menu, open] = useState(false),
    [at, set] = useState(0),
    [progress, load] = useState(0);
  const hero = useRef<HTMLElement>(null);
  useEffect(() => {
    let alive = true,
      n = 0;
    const tick = () => {
      if (alive) {
        n++;
        load((prev) => Math.max(prev, n * 50));
      }
    };
    const image = hero.current!.querySelector("img")!;
    image.decode().then(tick, tick);
    document.fonts.ready.then(tick, tick);
    const t = setTimeout(() => load(100), 3200);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, []);
  return (
    <section
      id="home"
      ref={hero}
      onPointerMove={(e) => {
        if (e.pointerType === "mouse")
          hero.current?.style.setProperty(
            "--shift",
            (e.clientX / innerWidth - 0.5) * 9 + "px",
          );
      }}
    >
      <div
        inert
        aria-hidden="true"
        className={"loader " + (progress >= 100 ? "loaded" : "")}
      >
        <Brand />
        <i style={{ width: progress * 1.7 }} />
        {progress}%
      </div>
      <div key={at} className="backdrop">
        <Photo
          id={["dusk", "living", "roof"][at]}
          alt={
            [
              "Twilight concept of " + title,
              "Drawing room concept",
              "Roof garden concept",
            ][at]
          }
          eager
        />
      </div>
      <header>
        <Brand />
        <Nav />
        <a href="#contact" className="visit">
          <span>
            Book a <span className="long">Private </span>Visit
          </span>{" "}
          <ArrowUpRight />
        </a>
        <button
          className="menu"
          aria-label="Menu"
          aria-expanded={menu}
          aria-haspopup="dialog"
          onClick={() => open(true)}
        >
          <Menu />
        </button>
      </header>
      <div className="intro">
        <small>{p.area}</small>
        <h1>
          {p.name}
          <br />
          <em>{p.suffix}</em>
        </h1>
        <p>{p.tagline}</p>
        <button className="cta" onClick={() => jump()}>
          Explore Residences <ArrowUpRight />
        </button>
      </div>
      {!at && (
        <button
          className="beacon"
          onClick={() => jump()}
          aria-label="Explore tower in 3D"
        >
          <Box />
          <span>Explore in 3D</span>
        </button>
      )}
      <div className="bottom">
        <button onClick={() => jump()}>
          <ArrowDown />
          Scroll to explore
        </button>
        <div className="slideIndex">
          <small aria-live="polite">
            {["Exterior", "Drawing room", "Roof garden"][at]} · Concept
          </small>
          <Pager at={at} total={3} move={(n) => set((at + n + 3) % 3)} />
        </div>
      </div>
      {menu && (
        <Modal close={() => open(false)} label="Navigation">
          <Brand close={() => open(false)} />
          <button
            className="mobileExplore"
            onClick={() => {
              open(false);
              requestAnimationFrame(() => jump());
            }}
          >
            Explore in 3D <Box />
          </button>
          <Nav close={() => open(false)} />
          <a className="cta" href="#contact" onClick={() => open(false)}>
            Book a Private Visit <ArrowUpRight />
          </a>
        </Modal>
      )}
    </section>
  );
}
function Amenities() {
  const [at, set] = useState(0),
    last = useRef(0);
  function move(n: number) {
    set((v) => (v + n + amenities.length) % amenities.length);
  }
  return (
    <section
      id="amenities"
      onWheel={(e) => {
        if (Math.abs(e.deltaX) > 30 && Date.now() - last.current > 700) {
          move(Math.sign(e.deltaX));
          last.current = Date.now();
        }
      }}
    >
      <div
        className="strip"
        {...swipe(move)}
        style={{ transform: "translateX(-" + at * 100 + "%)" }}
      >
        {amenities.map(([id, label]) => (
          <div
            key={id}
            className={id === "parking" || id === "terrace" ? "drawing" : ""}
          >
            <Photo id={id} alt={label} />
          </div>
        ))}
      </div>
      <div className="caption" aria-live="polite">
        <div>
          <small>Amenities · {amenities[at][3]}</small>
          <h2>{amenities[at][1]}</h2>
          {amenities[at][2]}
        </div>
        <Pager at={at} total={amenities.length} move={move} />
      </div>
    </section>
  );
}
function Gallery() {
  const [filter, select] = useState("All"),
    [at, set] = useState(-1),
    [zoom, scale] = useState(false);
  const items = gallery.filter((g) => filter === "All" || g[1] === filter);
  function move(n: number) {
    scale(false);
    set((at + n + items.length) % items.length);
  }
  return (
    <section id="gallery" className="block">
      <small>Gallery</small>
      <h2>
        In <em>detail</em>
      </h2>
      <div className="tabs">
        {["All", "Exterior", "Interiors", "Plans"].map((l) => (
          <button aria-pressed={filter === l} onClick={() => select(l)} key={l}>
            {l}
          </button>
        ))}
      </div>
      <div className="gallery" data-filter={filter}>
        {items.map(([id, category, alt], i) => (
          <button
            data-kind={category}
            data-id={id}
            key={id}
            onClick={() => {
              set(i);
              scale(false);
            }}
          >
            <Photo id={id} alt={alt} />
            <span>{alt}</span>
          </button>
        ))}
      </div>
      {at >= 0 && (
        <Modal label="Gallery" close={() => set(-1)} keys={move}>
          <div
            className={"light " + (zoom ? "zoom" : "")}
            {...(zoom ? {} : swipe(move))}
          >
            <Photo key={at} id={items[at][0]} alt={items[at][2]} eager />
          </div>
          <button
            className="full"
            aria-label="Zoom"
            onClick={() => {
              const el = document.querySelector(".light")!;
              scale(!zoom);
              requestAnimationFrame(() =>
                el.scrollTo(
                  zoom ? 0 : el.clientWidth / 2,
                  zoom ? 0 : el.clientHeight / 2,
                ),
              );
            }}
          >
            {zoom ? <Minus /> : <Plus />}
          </button>
          <div className="caption">
            {items[at][2]}
            <Pager at={at} total={items.length} move={move} />
          </div>
        </Modal>
      )}
    </section>
  );
}
function Elevation() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 460 300"
      fill="none"
      stroke="currentColor"
      strokeWidth=".85"
    >
      <defs>
        <g id="bay">
          <path d="M0 0H210V23H0Z M145 0V23 M199 0V23 M10 0V23" />
          {[18, 42, 76, 100, 128, 151, 170, 186].map((x) => (
            <path key={x} d={`M${x} 5h11v13h-11z m5.5 0v13`} />
          ))}
          <path d="M146 15h18v6h-18z M185 15h17v6h-17z M62 0V23 M118 0V23" />
        </g>
      </defs>
      <path
        opacity=".34"
        d="M50 43H401 M38 250H430 M88 14V273 M298 5V285 M232 16V282 M52 16V287"
      />
      <path d="M15 272H445 M88 272V43h210v229 M108 43V24h37v19 M228 43V19h67v24 M223 19h77 M233 25h56 M250 43V19" />
      {Array.from({ length: p.floors }, (_, i) => (
        <use key={i} href="#bay" x="88" y={43 + 23 * i} />
      ))}
      <path d="M235 272v-18h40v18 M278 272v-18h16v18 M96 272v-19h130v19 M105 253v19 M215 253v19" />
      {[38, 61, 315, 338, 390, 427].map((x, i) => (
        <g
          key={x}
          transform={`translate(${x} 272) scale(${0.7 + (i % 3) * 0.5})`}
        >
          <path d="M0 0v-27m0 17l-6-7m6 3l7-8" />
          <ellipse cy="-24" rx="10" ry="20" />
        </g>
      ))}
    </svg>
  );
}
function Story() {
  const stats = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const observer = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      function tick(t: number) {
        const v = Math.min(1, (t - start) / 900);
        e.target
          .querySelectorAll("strong")
          .forEach(
            (el) =>
              (el.textContent = num(Math.round(Number(el.dataset.value) * v))),
          );
        if (v < 1) frame = requestAnimationFrame(tick);
      }
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        requestAnimationFrame(tick);
    });
    observer.observe(stats.current!);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);
  return (
    <section id="story" className="split">
      <Photo id="tower" alt="Client rendering of the brick and ivory tower" />
      <div>
        <small>The architecture</small>
        <h2>
          Brick, light
          <br />
          <em>and shade.</em>
        </h2>
        <p>
          At {p.name}, bands of warm brick frame a pale façade. Deep verandas
          make room for planting outside the bedrooms. Above them, the proposed
          roof garden brings neighbours together under an open sky.
        </p>
        <div className="stats" ref={stats}>
          {[
            [p.floors, "Residential floors"],
            [units.length, "Homes per level"],
            [p.beds, "Bedrooms"],
          ].map(([n, l]) => (
            <div key={l}>
              <strong data-value={n}>{num(+n)}</strong>
              {l}
            </div>
          ))}
        </div>
        <p className="note">
          Based on preliminary drawings. Final plans subject to confirmation.
        </p>
      </div>
    </section>
  );
}
export default function Page() {
  const [unit, choose] = useState(0),
    [legal, show] = useState<keyof typeof policies | null>(null),
    [filter, setFilter] = useState(0);
  useEffect(() => {
    const o = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("seen");
          o.unobserve(e.target);
        }
      }),
    );
    document
      .querySelectorAll(".block h2,.split h2")
      .forEach((el) => o.observe(el));
    return () => o.disconnect();
  }, []);
  return (
    <main>
      <a className="skip" href="#residences">
        Skip to residence collection
      </a>
      <Hero />
      <Explorer unit={unit} choose={choose} />
      <Story />
      <section className="block" id="residences">
        <small>Residence collection</small>
        <h2>
          Three ways <em>to live</em>
        </h2>
        <div className="tabs">
          {[0, ...new Set(units.map((u) => u.size))].map((n) => (
            <button
              key={n}
              aria-pressed={filter === n}
              onClick={() => setFilter(n)}
            >
              {n ? n + " sq ft" : "Compare all"}
            </button>
          ))}
        </div>
        <div className="cards" data-size={filter}>
          {units.map((u, i) =>
            filter && filter !== u.size ? null : (
              <article key={i}>
                <figure>
                  <Photo id={u.image} alt={u.label + " interior concept"} />
                </figure>
                <h3>{u.label}</h3>
                <b>
                  {u.size} sq ft · {p.beds} beds · {p.baths} baths
                </b>
                <p>
                  Floors 01–{num(p.floors)} · {p.availability}
                </p>
                <details>
                  <summary>View details</summary>
                  <p>
                    {u.detail} {p.price}.
                  </p>
                </details>
                <div className="actions">
                  <button
                    onClick={() => {
                      choose(i);
                      jump(true);
                    }}
                  >
                    Explore 3D layout <ArrowUpRight />
                  </button>
                  <a href="#contact" onClick={() => choose(i)}>
                    Enquire
                  </a>
                </div>
              </article>
            ),
          )}
        </div>
        <p className="note">
          Preliminary layouts and illustrative interiors. Floor assignments are
          indicative.
        </p>
      </section>
      <Amenities />
      <Gallery />
      <section className="split location" id="location">
        <div>
          <small>Location</small>
          <h2>
            Near <em>Shanarpar</em>
          </h2>
          <p>{p.address}</p>
          {p.nearby.map((n) => (
            <p key={n}>{n}</p>
          ))}
          <a
            className="cta"
            target="_blank"
            rel="noreferrer"
            href={
              p.coordinates
                ? "https://www.google.com/maps/dir/?api=1&destination=" +
                  p.coordinates.join(",")
                : "https://www.google.com/maps/search/?api=1&query=" +
                  encodeURIComponent(p.address)
            }
          >
            {p.coordinates ? "Directions" : "Search area on Maps"}{" "}
            <ArrowUpRight />
          </a>
        </div>
        {p.coordinates ? (
          <iframe
            title="Project map"
            width="100%"
            height="380"
            loading="lazy"
            src={
              "https://maps.google.com/maps?q=" +
              p.coordinates.join(",") +
              "&output=embed"
            }
          />
        ) : (
          <div className="map">
            <Elevation />
            <div>
              <MapPin size={18} /> {p.area}
            </div>
            <small>Area preview · Exact pin pending</small>
          </div>
        )}
      </section>
      <section className="block studio">
        <small>{p.developer ? "Developer" : "Design team"}</small>
        <h2>{p.developer || p.designer}</h2>
        <p>
          {p.developerBio ||
            "The preliminary drawings place three homes around a shared lift and stair lobby. Each plan pairs a central dining space with bedrooms along the outer walls."}
        </p>
      </section>
      <Contact unit={unit} choose={choose} />
      <footer className="dark">
        <Brand />
        <Nav />
        <a href="#home">Back to top ↑</a>
        <p>{p.tagline}</p>
        {p.socials.map((s) => (
          <a href={s.url} key={s.label}>
            {s.label}
          </a>
        ))}
        <div>
          © {new Date().getFullYear()} {title}{" "}
          {Object.keys(policies).map((k) => (
            <button key={k} onClick={() => show(k as keyof typeof policies)}>
              {k}
            </button>
          ))}
        </div>
        <p>
          Architectural visualizations are illustrative and subject to change.
        </p>
      </footer>
      {legal && (
        <Modal label={legal} close={() => show(null)}>
          <div className="policy">
            <h2>{legal}</h2>
            {policies[legal]}
          </div>
        </Modal>
      )}
    </main>
  );
}
