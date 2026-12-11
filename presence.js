import { MedrunnerApiClient } from "@medrunner/api-client";
import { Client } from "@xhayper/discord-rpc";

const CLASSES = {
  1: "Medic", 2: "Security", 3: "Pilot", 4: "Lead", 5: "Dispatch",
  6: "Dispatch Lead", 7: "Dispatch Trainee", 8: "Dispatch Observer",
  9: "QRF", 10: "Logistics",
};
const ROLE_FLAGS = [[1, "Client"], [2, "Staff"], [524288, "Developer"], [1048576, "Bot"]];
const roleNames = (n) => ROLE_FLAGS.filter(([bit]) => n & bit).map(([, name]) => name);

function roleText(p) {
  const cls = CLASSES[p?.activeClass];
  return cls ?? (roleNames(p?.roles).includes("Staff") ? "Staff" : "Medrunner");
}

const CLIENT_ID = "1580191148784230443";
const api = MedrunnerApiClient.buildClient({ refreshToken: process.env.MEDRUNNER_API_KEY });

const rpc = new Client({ clientId: CLIENT_ID });
const start = new Date();

const unwrap = (r) => (r && "data" in r && "success" in r ? r.data : r);
let person = unwrap(await api.client.get());

function show() {
  const s = person?.staffStats;
  const details = person?.joinedMissions?.length
    ? "On a rescue operation, currently on-grid"
    : person?.active ? "Standing by for alert" : "Off duty";
  const state = s
    ? `${roleText(person)} · ${s.missions.success} rescues · ${Math.round(s.missionSuccessRate * 100)}%`
    : roleText(person);

  rpc.user?.setActivity({
    details, state, startTimestamp: start,
    largeImageKey: "medrunner", largeImageText: "Medrunner Services",
    buttons: [
      { label: "Stuck in the verse? Call us!",   url: "https://www.medrunner.space" },
      { label: "Medrunner API  Documentation", url: "https://medrunner.dev" },
    ],
  });
}

rpc.on("ready", show);
await rpc.login();

const ws = await api.websocket.initialize();
ws.on("PersonUpdate", (p) => { person = unwrap(p); show(); });
await ws.start();
console.log("Presence running. Ctrl+C to stop.");
