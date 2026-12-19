# Project 06: Implementing a Queue Using Redis Lists

## 1. Introduction

Redis provides a **List data structure** that can be used to implement a Queue.

A Queue follows the **FIFO (First In, First Out)** principle.

This means the first job inserted into the queue will be the first job processed.

### Real-world use cases

- Sending emails
- Video processing
- Generating reports
- Sending notifications
- Background task processing

For this project, we will implement an email queue using:

- Bun
- TypeScript
- Express
- ioredis
- Redis

---

## 2. Producer and Consumer

A queue generally has two important components.

### Producer

The Producer is responsible for adding jobs to the queue.

Example: An API receives an email request and adds it to Redis.

### Consumer

The Consumer retrieves jobs from the queue and processes them.

Example: A worker retrieves an email job and sends the email.

### Basic architecture

```text
        Producer
           |
           v
     Express API
           |
           v
      Redis List
     queue:email
           |
           v
       Consumer
           |
           v
     Process Email
```

---

## 3. Redis List as a Queue

Redis Lists support insertion and removal from both ends.

For our implementation, we follow this convention:

- Insert jobs from the LEFT side.
- Remove jobs from the RIGHT side.

This gives us FIFO behaviour.

### Important Redis List commands

| Command | Description |
|---|---|
| LPUSH | Insert an element from the left |
| RPUSH | Insert an element from the right |
| LPOP | Remove an element from the left |
| RPOP | Remove an element from the right |
| LLEN | Get the number of elements |
| LRANGE | Retrieve elements from a specified range |

---

## 4. How FIFO Works

Suppose we have three jobs:

```text
Job 1
Job 2
Job 3
```

We insert them using LPUSH.

```redis
LPUSH queue:email Job1
LPUSH queue:email Job2
LPUSH queue:email Job3
```

Redis List representation:

```text
LEFT                         RIGHT

Job3  <-->  Job2  <-->  Job1
```

Now consume jobs using RPOP.

```redis
RPOP queue:email
```

Consumption order:

```text
Job1
Job2
Job3
```

Therefore:

```redis
LPUSH + RPOP = FIFO
```

### Another way to implement FIFO

We can also use:

```redis
RPUSH queue:email Job1
RPUSH queue:email Job2
RPUSH queue:email Job3
```

Then consume using:

```redis
LPOP queue:email
```

Consumption order:

```text
Job1
Job2
Job3
```

Therefore:

```redis
RPUSH + LPOP = FIFO
```

### FIFO vs LIFO combinations

| Insert | Remove | Behaviour |
|---|---|---|
| LPUSH | RPOP | FIFO |
| RPUSH | LPOP | FIFO |
| LPUSH | LPOP | LIFO |
| RPUSH | RPOP | LIFO |

---

## 5. Queue Key Naming Convention

Every Redis queue needs a key.

For the email queue, we use:

```text
queue:email
```

This is a naming convention, not a special Redis data type.

Other examples:

```text
queue:email
queue:video
queue:notification
queue:report
```

---

## 6. What is a Job?

A Job represents a unit of work that needs to be processed.

For example, an email job can contain:

```ts
const job = {
  to: "user@example.com",
  subject: "Welcome",
  body: "Welcome to the Redis playlist",
  createdAt: new Date().toISOString()
};
```

The job can contain any data required for processing.

The `createdAt` field helps identify when the job entered the queue.

### Why JSON.stringify()?

Redis List elements are strings.

Therefore, we convert our JavaScript object into a JSON string before storing it.

```ts
JSON.stringify(job);
```

When retrieving the job, we convert it back into an object.

```ts
JSON.parse(rawJob);
```

---

# 7. Project Implementation

## Project Structure

```text
redis-queue/
├── src/
│   └── index.ts
├── .env
├── package.json
└── tsconfig.json
```

## Step 1: Install dependencies

```bash
bun init

bun add express ioredis dotenv

bun add -d @types/express @types/node
```

## Step 2: Environment variables

**.env**

```env
REDIS_HOST=localhost
REDIS_PORT=6379
PORT=3000
```

Make sure Redis is running locally.


## Step 4: Run the application

```bash
bun run dev
```

Expected output:

```text
Server running on port 3000
```

---

# 8. API Testing Using Postman

## API 1: Add an Email Job

**Method:** POST

```http
http://localhost:3000/emails
```

Body → raw → JSON:

```json
{
  "to": "user@example.com",
  "subject": "Welcome to Redis",
  "body": "Welcome to the Redis playlist"
}
```

Expected response:

```json
{
  "queued": true,
  "job": {
    "to": "user@example.com",
    "subject": "Welcome to Redis",
    "body": "Welcome to the Redis playlist",
    "createdAt": "2026-12-19T10:00:00.000Z"
  }
}
```

The timestamp is illustrative. The application generates the actual timestamp.

### Redis operation

```redis
LPUSH queue:email "{\"to\":\"user@example.com\", ...}"
```

## API 2: Check Queue Length

**Method:** GET

```http
http://localhost:3000/emails/length
```

Expected response:

```json
{
  "queue": "queue:email",
  "length": 1
}
```

## API 3: Process an Email

**Method:** GET

```http
http://localhost:3000/emails/process
```

Expected response:

```json
{
  "message": "Email sent successfully",
  "job": {
    "to": "user@example.com",
    "subject": "Welcome to Redis",
    "body": "Welcome to the Redis playlist",
    "createdAt": "2026-12-19T10:00:00.000Z"
  }
}
```

The terminal displays:

```text
Email sent: {
  to: 'user@example.com',
  subject: 'Welcome to Redis',
  body: 'Welcome to the Redis playlist',
  createdAt: '...'
}
```

After processing, the queue length becomes `0`.

---

# 9. Inspect Redis Queue Using Redis CLI

Check the number of pending jobs:

```redis
LLEN queue:email
```

Retrieve all pending jobs:

```redis
LRANGE queue:email 0 -1
```

Remove and retrieve one job:

```redis
RPOP queue:email
```

---

# 10. Execution Flow

Suppose three jobs are added.

### Step 1: Producer adds jobs

```redis
LPUSH queue:email Job1
LPUSH queue:email Job2
LPUSH queue:email Job3
```

Queue:

```text
LEFT                         RIGHT

Job3  <-->  Job2  <-->  Job1
```

### Step 2: Consumer retrieves one job

```redis
RPOP queue:email
```

Result:

```text
Job1
```

Remaining queue:

```text
Job3  <-->  Job2
```

### Step 3: Consumer processes the job

The application retrieves the raw string, parses it into an object, and processes it.

```ts
const rawJob = await redis.rpop(QUEUE_KEY);

if (!rawJob) {
  return;
}

const job = JSON.parse(rawJob);

console.log("Email sent:", job);
```

---

# 11. Problems with This Basic Queue Implementation

The lecture highlights three major drawbacks.

## Problem 1: Job Loss

Consider this scenario:

1. A job is stored in Redis.
2. A worker executes `RPOP`.
3. Redis removes the job and returns it to the worker.
4. The worker crashes before processing the job successfully.

What happens?

The job is already removed from Redis.

Another worker cannot retrieve it from the original queue.

```text
Redis Queue
     |
     | RPOP
     v
Worker receives job
     |
     v
Worker crashes
     |
     v
Job LOST
```

**Reason:** RPOP removes the job immediately, without waiting for successful processing.

## Problem 2: No Retry Mechanism

Suppose email processing fails because of a temporary network issue.

Our implementation does not automatically retry the failed job.

There is no built-in:

- Retry counter
- Retry mechanism
- Failed-job tracking
- Automatic recovery

The job has already been removed from the queue by RPOP.

## Problem 3: No Proper Background Worker System

Our implementation uses an HTTP endpoint:

```http
GET /emails/process
```

Someone must call this endpoint to process a job.

We have not implemented a dedicated background worker that continuously retrieves and processes jobs.

We also have not built a proper parallel-worker management system.

**Important:** Redis Lists can be consumed by multiple worker processes. However, the basic RPOP approach does not provide job acknowledgement or recovery when a worker crashes after retrieving a job.

---

# 12. Why Do We Need Queue Libraries?

A basic Redis List provides the fundamental queue operations, but a production job-processing system usually needs additional capabilities.

This is where libraries such as BullMQ become useful.

BullMQ provides features such as:

- Background workers
- Job retries
- Job states
- Worker concurrency
- Delayed jobs
- Failed-job handling

Redis Lists are useful for understanding the underlying queue concept. A dedicated queue library handles many of the additional complexities.

---

# 13. Interview Questions and Answers

### Q1. Can Redis be used as a Queue?

Yes. Redis Lists can implement a basic FIFO queue using LPUSH and RPOP, or RPUSH and LPOP.

### Q2. Why do we use JSON.stringify() before inserting a job?

Because we need to convert a JavaScript object into a string before storing it as a Redis List element.

### Q3. What is the difference between LPUSH and RPUSH?

LPUSH inserts an element from the left side, whereas RPUSH inserts an element from the right side.

### Q4. Why can a job be lost when using RPOP?

RPOP removes the job immediately. If the worker crashes before processing it successfully, the job is no longer available in the original queue.

### Q5. Does Redis List automatically retry failed jobs?

No. A basic Redis List implementation does not provide an automatic retry mechanism.

### Q6. Can multiple workers consume from one Redis List?

Yes. Multiple workers can consume from a Redis List using atomic pop operations. However, basic pop operations do not provide job acknowledgement or crash recovery.

### Q7. What is the difference between Producer and Consumer?

- Producer adds jobs to the queue.
- Consumer retrieves and processes jobs.

### Q8. What is FIFO?

FIFO stands for First In, First Out. The first element inserted is the first element removed.

### Q9. What is LIFO?

LIFO stands for Last In, First Out. The last element inserted is the first element removed.

---

# 14. Quick Revision

| Concept | Remember |
|---|---|
| Redis List | Can implement a basic queue |
| Queue | FIFO data structure |
| Producer | Adds jobs |
| Consumer | Retrieves and processes jobs |
| Job | Unit of work |
| LPUSH | Insert from left |
| RPUSH | Insert from right |
| LPOP | Remove from left |
| RPOP | Remove from right |
| LLEN | Get queue length |
| LRANGE | Read elements from a range |
| JSON.stringify() | Object to JSON string |
| JSON.parse() | JSON string to object |

### Most Important Commands

```redis
# FIFO approach 1
LPUSH queue:email Job1
LPUSH queue:email Job2
RPOP queue:email

# FIFO approach 2
RPUSH queue:email Job1
RPUSH queue:email Job2
LPOP queue:email

# Queue inspection
LLEN queue:email
LRANGE queue:email 0 -1
```

## Final Takeaway

Redis Lists can be used to implement a basic Queue.

However, using LPUSH and RPOP alone does not provide a complete production-ready job-processing system.

The three important limitations covered in this lecture are:

1. Job loss
2. No retry mechanism
3. No proper background and parallel worker infrastructure

Understanding these limitations is important before moving to dedicated Redis queue libraries such as BullMQ.