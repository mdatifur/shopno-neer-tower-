import { useState, useSyncExternalStore } from "react";
import { project as p, units } from "./data";
import { schema, today } from "./validation";
import { ArrowUpRight } from "lucide-react";
const subscribeDate = (notify: () => void) => {
  const id = setInterval(notify, 60000);
  return () => clearInterval(id);
};
export default function Contact({
  unit,
  choose,
}: {
  unit: number;
  choose: (i: number) => void;
}) {
  const minimum = useSyncExternalStore(subscribeDate, today, () => "");
  const [kind, set] = useState("Visit"),
    [status, msg] = useState(""),
    [pending, busy] = useState(false),
    [done, finish] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || done) return;
    const result = schema.safeParse({
      date: "",
      time: "",
      ...Object.fromEntries(new FormData(e.currentTarget)),
      kind,
      id: crypto.randomUUID(),
    });
    if (!result.success) {
      const issue = result.error.issues[0];
      msg(issue.message);
      const field = e.currentTarget.elements.namedItem(String(issue.path[0]));
      if (field instanceof HTMLElement) field.focus();
      return;
    }
    busy(true);
    msg("Checking details…");
    try {
      const r = await fetch("/api/visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
        signal: AbortSignal.timeout(10000),
      });
      msg((await r.json()).message);
      finish(r.ok);
    } catch {
      msg("Unable to validate. Please try again.");
    } finally {
      busy(false);
    }
  }
  return (
    <section id="contact" className="split dark">
      <div>
        <small>Enquiries</small>
        <h2>
          {kind === "Visit" ? (
            <>
              Book a<br />
              <em>private visit</em>
            </>
          ) : (
            <>
              Request a<br />
              <em>callback</em>
            </>
          )}
        </h2>
        <p>
          {p.demo
            ? "Demo form · Details are checked locally and discarded. No booking or message will be sent."
            : "Online booking is currently closed."}
        </p>
        {p.email && <a href={"mailto:" + p.email}>{p.email}</a>}{" "}
        {p.phone && <a href={"tel:" + p.phone}>{p.phone}</a>}{" "}
        {p.whatsapp && <a href={"https://wa.me/" + p.whatsapp}>WhatsApp</a>}
      </div>
      {p.demo && (
        <form
          onSubmit={submit}
          onChange={() => {
            if (!pending) {
              finish(false);
              msg("");
            }
          }}
        >
          <fieldset disabled={pending} className="wide">
            <legend className="sr">Enquiry details</legend>
            <div className="tabs wide">
              {["Visit", "Callback"].map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={kind === k}
                  onClick={() => {
                    if (k === kind) return;
                    set(k);
                    msg("");
                    finish(false);
                  }}
                >
                  {k === "Visit" ? "Private visit" : "Request a callback"}
                </button>
              ))}
            </div>
            <label>
              Full name
              <input
                name="name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={100}
              />
            </label>
            <label>
              Phone number
              <input
                type="tel"
                name="phone"
                maxLength={24}
                autoComplete="tel"
                required
              />
            </label>
            <label>
              Email address
              <input type="email" name="email" autoComplete="email" required />
            </label>
            <label>
              Interested residence
              <select
                name="unit"
                value={units[unit].label}
                onChange={(e) => choose(e.target.selectedIndex)}
              >
                {units.map((u) => (
                  <option key={u.label}>{u.label}</option>
                ))}
              </select>
            </label>
            {kind === "Visit" && (
              <>
                <label>
                  Preferred date
                  <input type="date" name="date" min={minimum} required />
                </label>
                <label>
                  Preferred time (Dhaka)
                  <select required name="time" defaultValue="">
                    <option value="">Select time</option>
                    {p.times.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
            <label className="wide">
              Message (optional)
              <textarea name="message" maxLength={1500} />
            </label>
            <input name="website" tabIndex={-1} autoComplete="off" hidden />
            <label className="wide">
              <input type="checkbox" name="consent" required /> I consent to the
              local validation of my details.
            </label>
            <button className="cta wide" disabled={pending || done}>
              {pending
                ? "Checking…"
                : done
                  ? "Validated"
                  : "Check demo request"}
              <ArrowUpRight />
            </button>
          </fieldset>
          <div role="status" className="wide">
            {status}
          </div>
        </form>
      )}
    </section>
  );
}
