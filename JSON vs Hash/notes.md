# Redis Data Storage: String vs Hash

This was the main topic of our lecture.

Redis provides different data structures for storing data. Two important ones we studied are:

- String
- Hash

## 1. Redis String — SET and GET

A String can store a single value, including serialized JSON.

### Example

```redis
SET name Ankit
GET name
```

**Output:**

```plaintext
"Ankit"
```

We can also store a complete JSON object as a String.

### Store JSON as a String

```typescript
const user = {
  id: "101",
  name: "Ankit",
  email: "ankit@example.com",
  age: 24,
  city: "Nagpur",
};

await redis.set(
  "user:101:json",
  JSON.stringify(user)
);
```

**Important:** Redis is storing a String, not a native JavaScript object.

### Retrieving JSON

```typescript
const raw = await redis.get("user:101:json");

if (!raw) {
  return null;
}

const user = JSON.parse(raw);

console.log(user);
```

**The process:**

**Saving:**

JavaScript object → `JSON.stringify()` → Redis String

**Retrieving:**

Redis String → `JSON.parse()` → JavaScript object

---

## 2. Redis Hash — HSET and HGETALL

A Hash stores multiple field-value pairs under one Redis key.

### Example

```redis
HSET user:101 name Ankit
HSET user:101 email ankit@example.com
HSET user:101 age 24
HSET user:101 city Nagpur
```

**Conceptual representation:**

| Redis key | Field | Value |
|---|---|---|
| user:101 | name | Ankit |
| user:101 | email | ankit@example.com |
| user:101 | age | 24 |
| user:101 | city | Nagpur |

A Hash is useful when you want to work with individual fields.

### Store Hash using TypeScript

```typescript
await redis.hset("user:101", {
  name: "Ankit",
  email: "ankit@example.com",
  age: "24",
  city: "Nagpur",
});
```

Notice that we convert numeric values to strings because Redis Hash field values are strings.

### Retrieve the complete Hash

```typescript
const user = await redis.hgetall("user:101");

console.log(user);
```

**Output:**

```json
{
  "name": "Ankit",
  "email": "ankit@example.com",
  "age": "24",
  "city": "Nagpur"
}
```

Unlike the JSON String approach, we don't need `JSON.parse()` here.

**Remember:** `HGETALL` returns an object containing the Hash fields, but their values are strings.

---

## 3. Important Redis Hash Commands

These are the commands we covered in the lecture and our implementation.

| Command | Purpose | Example |
|---|---|---|
| `HSET` | Create/update fields | `HSET user:101 name Ankit` |
| `HGET` | Retrieve one field | `HGET user:101 name` |
| `HGETALL` | Retrieve complete Hash | `HGETALL user:101` |
| `HMGET` | Retrieve selected fields | `HMGET user:101 name age` |
| `HDEL` | Delete specific field | `HDEL user:101 city` |
| `HEXISTS` | Check field existence | `HEXISTS user:101 email` |
| `HINCRBY` | Increment integer field | `HINCRBY user:101 age 1` |
| `HLEN` | Count Hash fields | `HLEN user:101` |
| `HKEYS` | Get all field names | `HKEYS user:101` |
| `HVALS` | Get all field values | `HVALS user:101` |

### A. HSET — Create or update

```typescript
await redis.hset("user:101", "name", "Ankit");
```

- If `name` doesn't exist, Redis creates it.
- If `name` already exists, Redis replaces its value.

**Important:** HSET does not replace the entire Hash. It changes only the specified fields.

### B. HGET — Retrieve one field

```typescript
const name = await redis.hget(
  "user:101",
  "name"
);
```

### C. HGETALL — Retrieve complete object

```typescript
const user = await redis.hgetall("user:101");
```

Use this when you need the entire user profile.

### D. HMGET — Retrieve selected fields

```typescript
const result = await redis.hmget(
  "user:101",
  "name",
  "email"
);
```

This is useful when you need only a few fields instead of the complete Hash.

### E. HDEL — Delete a field

```typescript
await redis.hdel(
  "user:101",
  "city"
);
```

This deletes `city`, not the entire user profile.

### F. HEXISTS — Check field existence

```typescript
const exists = await redis.hexists(
  "user:101",
  "email"
);

console.log(exists); // 1 or 0
```

### G. HINCRBY — Increment or decrement

```typescript
// Increment age
await redis.hincrby("user:101", "age", 1);

// Decrement age
await redis.hincrby("user:101", "age", -1);
```

**Important interview point:** `HINCRBY` is atomic. Redis performs the increment as a single command, so concurrent increments don't overwrite each other.

---

## 4. Our Biggest Doubt: Can JSON Also Update a Single Field?

**Yes! We can update a single field in JSON too.**

This was an important correction to our initial understanding.

Suppose we have:

```json
{
  "name": "Ankit",
  "email": "ankit@example.com",
  "age": 24,
  "city": "Nagpur"
}
```

We want to update only the city.

### Method 1: JSON Stored as a Normal Redis String

```typescript
const raw = await redis.get("user:101");

if (raw) {
  const user = JSON.parse(raw);

  user.city = "Pune";

  await redis.set(
    "user:101",
    JSON.stringify(user)
  );
}
```

This works, but notice the process:

1. Retrieve the complete String.
2. Parse it into a JavaScript object.
3. Update the property.
4. Convert the complete object back to JSON.
5. Replace the stored String using SET.

So, the application updates one property, but Redis receives the complete serialized value again.

**Normal JSON String update:**

```text
GET
  ↓
Retrieve complete JSON
  ↓
JSON.parse()
  ↓
Modify one property
  ↓
JSON.stringify()
  ↓
SET
  ↓
Replace complete String
```

### Method 2: Redis Hash

```typescript
await redis.hset(
  "user:101",
  "city",
  "Pune"
);
```

Here, we directly update the city field.

No need to retrieve and serialize the complete object.

### The Actual Difference

| Operation | JSON String | Hash |
|---|---|---|
| Update one property | GET + parse + SET | HSET |
| Retrieve one property | GET + parse | HGET |
| Update multiple properties | Replace JSON String | HSET multiple fields |
| Increment integer field | Read-modify-write | HINCRBY |

**Remember:** Hash is particularly useful when your application frequently works with individual flat fields.

However, updating a JSON String through GET + SET is not atomic as a complete operation. Two concurrent requests can overwrite each other's changes.

---

## 5. Can Redis Hash Update Nested JSON?

This was our next doubt.

Suppose we have:

```json
{
  "name": "Ankit",
  "address": {
    "city": "Nagpur",
    "state": "Maharashtra",
    "country": "India"
  },
  "settings": {
    "theme": "dark",
    "notifications": true
  }
}
```

Can we directly do this?

```redis
HSET user:101 address.city Pune
```

Yes, Redis will store the field `address.city`, but it does not understand that this is a nested JSON property.

It treats `address.city` as an ordinary field name.

### Method 1: Flatten the Nested Object

We can manually store nested properties as separate Hash fields.

```redis
HSET user:101 name Ankit
HSET user:101 address:city Nagpur
HSET user:101 address:state Maharashtra
HSET user:101 address:country India
HSET user:101 settings:theme dark
HSET user:101 settings:notifications true
```

Now update the city:

```redis
HSET user:101 address:city Pune
```

This works.

But remember, Redis doesn't know about the nested structure. We are managing the naming convention ourselves.

### Method 2: Store Nested JSON Inside a Hash Field

```redis
HSET user:101 address '{"city":"Nagpur","state":"Maharashtra"}'
```

Now the `address` field is a String containing serialized JSON.

To update its city, we need to:

```typescript
const address = await redis.hget(
  "user:101",
  "address"
);

if (address) {
  const parsed = JSON.parse(address);

  parsed.city = "Pune";

  await redis.hset(
    "user:101",
    "address",
    JSON.stringify(parsed)
  );
}
```

This is possible, but we again have to parse and replace that nested JSON value.

**Conclusion:** Redis Hash doesn't natively understand nested JSON objects.

---

## 6. RedisJSON — The Solution for Nested JSON

Redis also provides RedisJSON, which is different from storing JSON as an ordinary Redis String.

RedisJSON supports structured JSON documents, JSONPath access and direct updates to nested properties.

Consider:

```json
{
  "name": "Ankit",
  "address": {
    "city": "Nagpur",
    "state": "Maharashtra"
  }
}
```

### Store JSON Document

```redis
JSON.SET user:101 $ '{"name":"Ankit","address":{"city":"Nagpur","state":"Maharashtra"}}'
```

### Update Only Nested City

```redis
JSON.SET user:101 $.address.city '"Pune"'
```

### Retrieve Only City

```redis
JSON.GET user:101 $.address.city
```

### Increment a Nested Numeric Value

```redis
JSON.NUMINCRBY user:101 $.address.age 1
```

Here, RedisJSON understands the JSON structure and JSON paths.

---

## 7. Three Different Ways of Storing User Profiles

### 1. String

Serialized value:

```text
user:101 → "{...JSON...}"
```

Entire serialized value is retrieved and replaced in our normal application-level update approach.

### 2. Hash

Flat fields:

```text
user:101
  name → Ankit
  age  → 24
  city → Nagpur
```

Individual fields can be updated directly.

### 3. RedisJSON

Nested document:

```text
user:101
  name → Ankit
  address
    city  → Nagpur
    state → Maharashtra
```

Nested properties can be accessed and updated using JSON paths.

---

## 8. Final Comparison: String vs Hash vs RedisJSON

| Feature | String | Hash | RedisJSON |
|---|---|---|---|
| Stores simple values | Yes | Yes, as fields | Yes |
| Stores serialized JSON | Yes | Yes, inside fields | Native JSON document |
| Update individual flat fields | Application-level GET + SET | HSET | JSON.SET |
| Update nested properties | Application-level GET + SET | Not natively | JSON.SET with JSONPath |
| Retrieve individual fields | Application-level parsing | HGET | JSON.GET with JSONPath |
| Atomic increment | INCR for integer String | HINCRBY | JSON.NUMINCRBY |
| Understands JSON structure | No | No | Yes |

**Note:** RedisJSON availability depends on the Redis deployment and its supported modules/features. Check your actual Redis server before using these commands.

## Key Takeaways

1. **String:** Best for simple values or storing complete serialized JSON.
2. **Hash:** Useful for flat objects where individual fields frequently need to be updated or retrieved.
3. **RedisJSON:** Useful for structured and nested JSON documents.
4. `HSET` updates only the specified Hash fields; it does not replace the entire Hash.
5. `HINCRBY` performs atomic integer increments.
6. Redis Hash does not automatically understand nested JSON.
7. A field named `address.city` is just a normal Hash field unless your application interprets it.
8. RedisJSON provides JSONPath-based access and updates to nested properties.

**The main lesson:** Choose the Redis data structure based on how your application reads, updates and manages its data.