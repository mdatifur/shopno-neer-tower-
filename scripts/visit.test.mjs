import test from "node:test";
import assert from "node:assert/strict";
const url = (process.env.TEST_URL || "http://127.0.0.1:3100") + "/api/visit";
const data = {
  id: crypto.randomUUID(),
  kind: "Visit",
  name: "QA Example",
  email: "qa@example.org",
  phone: "+880 1234567890",
  unit: "Unit 01",
  date: "2035-01-02",
  time: "10:00",
  consent: "on",
  website: "",
  message: "",
};
async function send(fields) {
  return fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...data, ...fields }),
  });
}
for (const field of [
  { website: "spam" },
  { email: "x" },
  { phone: "0" },
  { date: "2000-01-01" },
  { time: "" },
  { unit: "unlisted" },
  { consent: "" },
  { name: " " },
  { message: "x".repeat(1510) },
]) {
  test("reject invalid " + Object.keys(field)[0], async () =>
    assert.equal((await send(field)).status, 400),
  );
}
test("demo and duplicate", async () => {
  const r = await send({});
  assert.equal(r.status, 200);
  assert.match((await r.json()).message, /Nothing was saved/);
  assert.equal((await send({})).status, 409);
});
test("callback without date", async () =>
  assert.equal(
    (
      await send({
        id: crypto.randomUUID(),
        date: "",
        time: "",
        kind: "Callback",
      })
    ).status,
    200,
  ));
