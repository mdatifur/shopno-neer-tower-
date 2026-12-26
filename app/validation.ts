import { z } from "zod";
import { project as p, units } from "./data";
export function today() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Dhaka" }).format(
    new Date(),
  );
}
export const schema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name").max(100),
    phone: z
      .string()
      .regex(/^\+?[\d ()-]{7,24}$/, "Check the phone number")
      .refine(
        (n) => /^\d{7,15}$/.test(n.replace(/\D/g, "")),
        "Enter 7 to 15 digits",
      ),
    email: z.email("Enter a valid email address").max(254),
    unit: z.enum(units.map((u) => u.label)),
    date: z.union([
      z.iso.date().refine((d) => d >= today(), "Choose today or later"),
      z.literal(""),
    ]),
    time: z.enum(["", ...p.times]),
    message: z.string().max(1500),
    consent: z.literal("on"),
    website: z.literal(""),
    kind: z.enum(["Visit", "Callback"]),
    id: z.uuid(),
  })
  .refine(
    (d) => d.kind === "Callback" || (d.date && d.time),
    "Choose a visit date and time",
  );
