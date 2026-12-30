import "dotenv/config";
import { createApp } from "./app.js";

const port = Number(process.env.PORT) || 4000;
const app = createApp({
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
});

app.listen(port, () => {
  console.log(`BriefReady API listening on http://localhost:${port}`);
});
