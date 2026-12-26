import { schema } from "../../validation";
import { project } from "../../data";
const recent = new Map<string, number>();
export async function POST(req: Request) {
  const error = (message: string, status = 400) =>
    Response.json({ message }, { status });
  if (!project.demo)
    return error("Online enquiries are currently closed.", 503);
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length")) > 8192
  )
    return error("Invalid submission");
  const raw = await req.text();
  if (raw.length > 8192) return error("Submission too long");
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    return error("Invalid submission");
  }
  const check = schema.safeParse(value);
  if (!check.success) return error(check.error.issues[0].message);
  const now = Date.now();
  for (const [id, t] of recent) if (now - t > 60000) recent.delete(id);
  if (recent.has(check.data.id)) return error("Already checked.", 409);
  if (recent.size >= 50) return error("Please try again in one minute.", 429);
  recent.set(check.data.id, now);
  return Response.json({
    message:
      "Demo complete. The details passed validation. Nothing was saved or sent, and no appointment was booked.",
  });
}
