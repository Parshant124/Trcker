import mongoose from "mongoose";
import { z } from "zod";
import { createApp } from "./app.js";
import { Media } from "./models/Media.js";
import { Episode } from "./models/Episode.js";

const config = z
  .object({
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    MONGODB_URI: z.string().optional(),
  })
  .parse(process.env);
if (config.MONGODB_URI) {
  try {
    await mongoose.connect(config.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    await Promise.all([Media.init(), Episode.init()]);
  } catch {
    console.error(
      "MongoDB connection failed. Check credentials and Atlas network access.",
    );
    process.exit(1);
  }
}
const app = createApp({
  databaseStatus: () =>
    !config.MONGODB_URI
      ? "not configured"
      : mongoose.connection.readyState === 1
        ? "connected"
        : "disconnected",
});
const server = app.listen(config.PORT, "127.0.0.1", () =>
  console.log(`Trcker API: http://127.0.0.1:${config.PORT}`),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  });
