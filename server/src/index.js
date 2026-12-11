import mongoose from "mongoose";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { connectDatabase, ensureAdmin } from "./db.js";

try {
  await connectDatabase();
} catch (error) {
  console.error(`Could not connect to MongoDB: ${error.message}`);
  process.exit(1);
}
await ensureAdmin();

const server = createApp().listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
});

// Finish in-flight requests before exiting (deploys, Ctrl+C).
function shutdown() {
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
