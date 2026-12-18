import express from "express";
import dotenv from "dotenv";

import redis from "./config/redis";
import userRoutes from "./routes/user.routes";

dotenv.config();

const app = express();

const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

// Register user routes.
app.use("/users", userRoutes);

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/", async (_req, res) => {
  try {
    const pong = await redis.ping();

    return res.status(200).json({
      message: "User Profile Cache API",
      redis: pong,
    });
  } catch (error) {
    console.error("Redis health check failed:", error);

    return res.status(503).json({
      message: "Redis unavailable",
    });
  }
});

// ==========================================
// INVALID JSON / ERROR HANDLER
// ==========================================

app.use(
  (
    error: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error(error);

    return res.status(400).json({
      message: "Invalid request",
    });
  }
);

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running at http://localhost:${PORT}`);
});