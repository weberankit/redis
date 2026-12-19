
import express, { Request, Response } from "express";
import redis from "./config/redis.ts";
import dotenv from "dotenv";

dotenv.config();

const app = express();

app.use(express.json());



const QUEUE_KEY = "queue:email";

interface EmailJob {
  to: string;
  subject: string;
  body: string;
  createdAt: string;
}

// Producer: Add an email job to Redis
app.post("/emails", async (req: Request, res: Response) => {
  try {
    const { to, subject, body } = req.body;

    if (!to || !body) {
      return res.status(400).json({
        message: "Recipient and body are required",
      });
    }

    const job: EmailJob = {
      to,
      subject: subject || "No Subject",
      body,
      createdAt: new Date().toISOString(),
    };

    // Add the job to the left side of the List
    await redis.lpush(QUEUE_KEY, JSON.stringify(job));

    return res.status(200).json({
      queued: true,
      job,
    });
  } catch (error) {
    console.error("Failed to enqueue email:", error);

    return res.status(500).json({
      message: "Failed to add email to queue",
    });
  }
});

// Consumer: Retrieve and process one email job
app.get("/emails/process", async (_req: Request, res: Response) => {
  try {
    // Remove a job from the right side
    const rawJob = await redis.rpop(QUEUE_KEY);

    if (!rawJob) {
      return res.status(200).json({
        message: "No jobs available",
      });
    }

    const job: EmailJob = JSON.parse(rawJob);

    // Simulate email processing
    console.log("Email sent:", job);

    return res.status(200).json({
      message: "Email sent successfully",
      job,
    });
  } catch (error) {
    console.error("Failed to process email:", error);

    return res.status(500).json({
      message: "Failed to process email",
    });
  }
});

// Check how many jobs are waiting
app.get("/emails/length", async (_req: Request, res: Response) => {
  try {
    const length = await redis.llen(QUEUE_KEY);

    return res.status(200).json({
      queue: QUEUE_KEY,
      length,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to get queue length",
    });
  }
});

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
