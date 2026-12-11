import { MedrunnerApiClient } from "@medrunner/api-client";
import { Client } from "@xhayper/discord-rpc";

const CLIENT_ID = "1580191148784230443";
const api = MedrunnerApiClient.buildClient({ refreshToken: process.env.MEDRUNNER_API_KEY });

const rpc = new Client({ clientId: CLIENT_ID });
const start = new Date();
let person = await api.client.get();

function show() {
  const s = person.staffStats;
  const details = person.joinedMissions?.length ? "On a mission" : person.active ? "Standing by" : "Off duty";
  const state = `${s.missions.success} rescues · ${Math.round(s.missionSuccessRate * 100)}%`;
  rpc.user?.setActivity({
    details, state, startTimestamp: start,
    largeImageKey: "medrunner", largeImageText: "Medrunner Services",
    buttons: [{ label: "Call Medrunner", url: "https://www.medrunner.space" }],
  });
}

rpc.on("ready", show);
await rpc.login();

const ws = await api.websocket.initialize();
ws.on("PersonUpdate", (p) => { person = p; show(); });
await ws.start();
