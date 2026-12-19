import dotenv from "dotenv";
import Redis from "ioredis";

dotenv.config();

const redis = new Redis(
  process.env.REDIS_URL ?? "redis://localhost:6379"
);

redis.on("connect", () => {
  console.log("Redis connecting...");
});

redis.on("ready", () => {
  console.log("Redis connected successfully");
});

redis.on("error", (error) => {
  console.error("Redis error:", error.message);
});

export default redis;