import { MedrunnerApiClient } from "@medrunner/api-client";
const api = MedrunnerApiClient.buildClient({ refreshToken: process.env.MEDRUNNER_API_KEY });
const r = await api.client.get();
const shape = (o, d = 0) =>
  o && typeof o === "object" && d < 3
    ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? `array(${v.length})` : shape(v, d + 1)]))
    : typeof o;
console.log(JSON.stringify(shape(r), null, 2));
process.exit(0);
