/**
 * Load test: N virtual visitors each do the whole journey against a LOCAL production copy of the site.
 *   node scripts/loadtest/run.mjs [users=1000] [concurrency=100] [baseUrl=http://localhost:3100]
 * Per visitor: open landing, register page, register (name + email), activities page, 4 activities, check-in,
 * spin page data, spin, reward. Prints request counts, errors and latency (p50 / p95 / max) per step.
 * Only ever point this at localhost with a throwaway database (see scripts/loadtest/seed.ts).
 */
const users = Number(process.argv[2] ?? 1000);
const concurrency = Number(process.argv[3] ?? 100);
const base = process.argv[4] ?? "http://localhost:3100";
const rampSeconds = Number(process.argv[5] ?? 0); // spread the arrivals over this many seconds (0 = all at once)
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(base)) {
  console.error("Refusing: load tests run against localhost only.");
  process.exit(1);
}

const stats = new Map();
function record(step, ms, ok) {
  const s = stats.get(step) ?? { times: [], errors: 0 };
  s.times.push(ms);
  if (!ok) s.errors++;
  stats.set(step, s);
}

/** Names may only contain letters, so 17 becomes "bh". */
const letters = (n) => (n.toString(26).replace(/[0-9]/g, (d) => "qrstuvwxyz"[d]).replace(/[a-p]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 10)));

class Visitor {
  constructor(id) {
    this.id = id;
    this.cookies = new Map();
  }
  jar() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
  }
  async call(step, path, { method = "GET", json, expect = 200 } = {}) {
    const t = performance.now();
    let ok = false;
    let body = null;
    try {
      const res = await fetch(base + path, {
        method,
        headers: {
          "content-type": "application/json",
          origin: base,
          "x-campaign-slug": "pitex",
          "x-forwarded-for": `10.${(this.id >> 8) & 255}.${this.id & 255}.1`,
          cookie: this.jar(),
        },
        body: json ? JSON.stringify(json) : undefined,
      });
      for (const c of res.headers.getSetCookie?.() ?? []) {
        const [pair] = c.split(";");
        const i = pair.indexOf("=");
        this.cookies.set(pair.slice(0, i), pair.slice(i + 1));
      }
      const text = await res.text();
      try { body = JSON.parse(text); } catch { body = text; }
      ok = res.status === expect;
      if (!ok && !this.failed) this.failed = `${step}: ${res.status} ${typeof body === "string" ? body.slice(0, 80) : JSON.stringify(body).slice(0, 120)}`;
    } catch (e) {
      if (!this.failed) this.failed = `${step}: ${e.message}`;
    }
    record(step, performance.now() - t, ok);
    return { ok, body };
  }
  async run() {
    await this.call("page /", "/");
    await this.call("page /register", "/register");
    await this.call("api campaign", "/api/campaigns/pitex");
    await this.call("api me (anonymous)", "/api/me?soft=1");
    await this.call("api scan event", "/api/events", { method: "POST", json: { slug: "pitex", type: "scan", source: "load" } });
    const reg = await this.call("REGISTER", "/api/auth/register", {
      method: "POST",
      json: { slug: "pitex", name: `Load Tester ${letters(this.id)}`, channel: "email", contact: `load${this.id}.${Date.now()}@example.com`, termsConsent: true, marketingConsent: false },
    });
    if (!reg.ok) return;
    await this.call("page /activities", "/activities");
    await this.call("api me", "/api/me");
    for (const key of ["instagram", "facebook", "app", "rating"]) await this.call("api activity", `/api/activities/${key}`, { method: "POST", json: { status: "clicked" } });
    await this.call("api check-in", "/api/check-in", { method: "POST", json: {} });
    await this.call("page /spin", "/spin");
    await this.call("api me", "/api/me");
    const spin = await this.call("SPIN", "/api/spins", { method: "POST", json: { attempt: 1, idempotencyKey: crypto.randomUUID() } });
    this.outcome = spin.body?.data?.outcome;
    if (spin.ok && spin.body?.data?.claimId) await this.call("api reward", `/api/rewards/${spin.body.data.claimId}`);
    await this.call("page /reward", "/reward");
  }
}

const pct = (arr, p) => arr[Math.min(arr.length - 1, Math.floor((p / 100) * arr.length))];
const failures = [];
const outcomes = {};
let next = 0;
let done = 0;
const started = performance.now();

async function worker(index) {
  if (rampSeconds > 0) await new Promise((r) => setTimeout(r, (index / concurrency) * rampSeconds * 1000));
  while (next < users) {
    const v = new Visitor(next++);
    await v.run();
    if (v.failed) failures.push(v.failed);
    if (v.outcome) outcomes[v.outcome] = (outcomes[v.outcome] ?? 0) + 1;
    if (++done % 100 === 0) process.stderr.write(`  ${done}/${users} visitors done\n`);
  }
}

console.log(`Load test: ${users} visitors, ${concurrency} at a time, against ${base}`);
await Promise.all(Array.from({ length: concurrency }, (_, i) => worker(i)));
const secs = (performance.now() - started) / 1000;

let total = 0;
let errors = 0;
console.log("\nstep".padEnd(24) + "count".padStart(7) + "errors".padStart(8) + "p50 ms".padStart(9) + "p95 ms".padStart(9) + "max ms".padStart(9));
for (const [step, s] of stats) {
  const t = s.times.sort((a, b) => a - b);
  total += t.length;
  errors += s.errors;
  console.log(step.padEnd(24) + String(t.length).padStart(7) + String(s.errors).padStart(8) + pct(t, 50).toFixed(0).padStart(9) + pct(t, 95).toFixed(0).padStart(9) + t[t.length - 1].toFixed(0).padStart(9));
}
console.log(`\n${total} requests in ${secs.toFixed(1)}s (${(total / secs).toFixed(0)} req/s), ${errors} errors, ${failures.length} visitors hit a problem`);
console.log("spin outcomes:", Object.entries(outcomes).map(([k, v]) => `${k} ${((v / Object.values(outcomes).reduce((a, b) => a + b, 0)) * 100).toFixed(1)}%`).join("  "));
if (failures.length) console.log("first problems:\n  " + [...new Set(failures)].slice(0, 8).join("\n  "));
