import { MedrunnerApiClient } from "@medrunner/api-client";
import { Client } from "@xhayper/discord-rpc";
import { createCircuitBreaker, createShutdown } from "./reliability.js";

const env = process.env;
const flag = (name, fallback = false) => {
  const v = env[name];
  if (v === undefined || v.trim() === "") return fallback;
  return ["1", "true", "yes", "on"].includes(v.trim().toLowerCase());
};
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

const CONFIG = {
  apiKey: env.MEDRUNNER_API_KEY,
  clientId: env.DISCORD_CLIENT_ID,
  showStats: flag("SHOW_STATS", true),
  showDuty: flag("SHOW_DUTY_STATUS"),
  showClass: flag("SHOW_CLASS"),
  showTimer: flag("SHOW_TIMER"),
  refreshMs: Math.max(5, Number(env.STATS_REFRESH_MINUTES) || 30) * 60_000,
  largeImage: env.LARGE_IMAGE_KEY || "medrunner",
};
CONFIG.live = CONFIG.showDuty || CONFIG.showClass;

if (!CONFIG.apiKey || !CONFIG.clientId) {
  console.error("Missing MEDRUNNER_API_KEY or DISCORD_CLIENT_ID in .env");
  process.exit(1);
}

const buttons = [1, 2]
  .map((i) => ({
    label: env[`BUTTON${i}_LABEL`],
    url: env[`BUTTON${i}_URL`],
  }))
  .filter((b) => b.label && b.url?.startsWith("https://"))
  .map((b) => ({ label: clip(b.label, 32), url: b.url }));

const CLASSES = {
  1: "Medic", 2: "Security", 3: "Pilot", 4: "Lead", 5: "Dispatch",
  6: "Dispatch Lead", 7: "Dispatch Trainee", 8: "Dispatch Observer",
  9: "QRF", 10: "Logistics",
};

const api = MedrunnerApiClient.buildClient({ refreshToken: CONFIG.apiKey });
const rpc = new Client({ clientId: CONFIG.clientId });
let ws;

// Based on the refresh interval so that an open breaker really skips refreshes (two of them).
const breaker = createCircuitBreaker({ cooldownMs: CONFIG.refreshMs * 2.5 });
const shutdown = createShutdown({
  steps: [() => ws?.stop(), () => rpc.destroy()],
  exit: (code) => process.exit(code),
});
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

const start = new Date();
const unwrap = (r) => (r && "data" in r && "success" in r ? r.data : r);

let person = unwrap(await api.client.get());

function show() {
  const s = person?.staffStats;

  const details = CONFIG.showDuty
    ? person?.joinedMissions?.length
      ? "On a rescue operation, currently on-grid"
      : person?.active ? "Standing by for alert" : "Off duty"
    : "Medrunner Services";

  const parts = [];
  if (CONFIG.showClass && CLASSES[person?.activeClass]) {
    parts.push(CLASSES[person.activeClass]);
  }
  if (CONFIG.showStats && s) {
    parts.push(`${s.missions.success} rescues`, `${Math.round(s.missionSuccessRate * 100)}%`);
  }

  const activity = {
    details: clip(details, 128),
    largeImageKey: CONFIG.largeImage,
    largeImageText: "Medrunner Services",
    ...(parts.length && { state: clip(parts.join(" · "), 128) }),
    ...(CONFIG.showTimer && { startTimestamp: start }),
    ...(buttons.length && { buttons }),
  };

  rpc.user?.setActivity(activity).catch((e) => console.error("setActivity failed:", e.message));
}

rpc.on("ready", show);
try { await rpc.login(); }
catch (e) {
  if (!shutdown.isStarted()) throw e;
  await new Promise(() => {}); // closing the connection rejects login: let shutdown exit
}

if (CONFIG.live) {
  ws = await api.websocket.initialize();
  ws.on("PersonUpdate", (p) => { person = unwrap(p); show(); });
  await ws.start();
  console.log("Presence running (LIVE mode). Ctrl+C to stop.");
} else {
  setInterval(async () => {
    if (breaker.isOpen()) return;
    try { person = unwrap(await breaker.run(() => api.client.get())); show(); }
    catch (e) {
      console.error("refresh failed:", e.message);
      if (breaker.isOpen()) console.error("Too many failures in a row, skipping the next two refreshes.");
    }
  }, CONFIG.refreshMs);
  console.log(`Presence running (stats-only, refresh ${CONFIG.refreshMs / 60000} min). Ctrl+C to stop.`);
}
