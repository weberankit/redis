import type { Request, Response } from "express";

import redis from "../config/redis";

import type {
  UserProfile,
  UpdateUserInput,
} from "../types/user.types";

import {
  isValidUser,
  isValidUpdate,
  formatHashUser,
} from "../utils/user.utils";

// Generate consistent Redis keys.
const getJSONKey = (id: string) => `user:${id}:json`;

const getHashKey = (id: string) => `user:${id}:hash`;

// ==========================================
// 1. SAVE USER AS JSON STRING
// POST /users/:id/json
// ==========================================

export const saveUserJSON = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (!isValidUser(req.body)) {
      return res.status(400).json({
        message: "Invalid user data",
      });
    }

    const user: UserProfile = {
      id,
      ...req.body,
    };

    const key = getJSONKey(id);

    // Convert object into JSON String.
    await redis.set(key, JSON.stringify(user));

    return res.status(201).json({
      message: "User saved as JSON",
      user,
    });
  } catch (error) {
    console.error("Error saving JSON:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// ==========================================
// 2. GET USER JSON
// GET /users/:id/json
// ==========================================

export const getUserJSON = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const key = getJSONKey(id);

    // GET retrieves the complete String.
    const raw = await redis.get(key);

    if (raw === null) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Convert JSON String back into object.
    const user: UserProfile = JSON.parse(raw);

    return res.status(200).json({
      message: "User fetched successfully",
      user,
    });
  } catch (error) {
    console.error("Error fetching JSON:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// ==========================================
// 3. UPDATE USER JSON
// PATCH /users/:id/json
// ==========================================

export const updateUserJSON = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (!isValidUpdate(req.body)) {
      return res.status(400).json({
        message: "Invalid update data",
      });
    }

    const key = getJSONKey(id);

    // First retrieve complete JSON String.
    const raw = await redis.get(key);

    if (raw === null) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Convert String into JavaScript object.
    const user: UserProfile = JSON.parse(raw);

    // Update supplied properties.
    const updatedUser: UserProfile = {
      ...user,
      ...req.body,
    };

    // SET replaces the complete stored String.
    await redis.set(key, JSON.stringify(updatedUser));

    return res.status(200).json({
      message: "JSON profile updated",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Error updating JSON:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// ==========================================
// 4. SAVE USER AS REDIS HASH
// POST /users/:id/hash
// ==========================================

export const saveUserHash = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (!isValidUser(req.body)) {
      return res.status(400).json({
        message: "Invalid user data",
      });
    }

    const user: UserProfile = {
      id,
      ...req.body,
    };

    const key = getHashKey(id);

    // HSET stores individual field-value pairs.
    await redis.hset(key, {
      id: user.id,
      name: user.name,
      email: user.email,
      age: String(user.age),
      city: user.city,
    });

    return res.status(201).json({
      message: "User saved as Hash",
      user,
    });
  } catch (error) {
    console.error("Error saving Hash:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// ==========================================
// 5. GET COMPLETE USER HASH
// GET /users/:id/hash
// ==========================================

export const getUserHash = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const key = getHashKey(id);

    // HGETALL retrieves the entire Hash.
    const user = await redis.hgetall(key);

    // Empty object means Hash does not exist.
    if (Object.keys(user).length === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Redis Hash values are Strings.
    const formattedUser = formatHashUser(user);

    return res.status(200).json({
      message: "User fetched successfully",
      user: formattedUser,
    });
  } catch (error) {
    console.error("Error fetching Hash:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// ==========================================
// 6. GET ONE HASH FIELD
// GET /users/:id/field/:field
// ==========================================

export const getUserField = async (
  req: Request<{ id: string; field: string }>,
  res: Response
) => {
  try {
    const { id, field } = req.params;

    const allowedFields = [
      "id",
      "name",
      "email",
      "age",
      "city",
    ];

    if (!allowedFields.includes(field)) {
      return res.status(400).json({
        message: "Invalid field",
      });
    }

    const key = getHashKey(id);

    // HGET retrieves only one field.
    const value = await redis.hget(key, field);

    if (value === null) {
      return res.status(404).json({
        message: "Field not found",
      });
    }

    return res.status(200).json({
      field,
      value,
    });
  } catch (error) {
    console.error("Error getting field:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// ==========================================
// 7. GET SELECTED HASH FIELDS
// GET /users/:id/selected
// ==========================================

export const getSelectedFields = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const key = getHashKey(id);

    // HMGET retrieves selected fields.
    const [name, email, city] = await redis.hmget(
      key,
      "name",
      "email",
      "city"
    );

    if (name === null && email === null && city === null) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({
      name,
      email,
      city,
    });
  } catch (error) {
    console.error("Error getting selected fields:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// ==========================================
// 8. UPDATE HASH FIELDS
// PATCH /users/:id/hash
// ==========================================

export const updateUserHash = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (!isValidUpdate(req.body)) {
      return res.status(400).json({
        message: "Invalid update data",
      });
    }

    const key = getHashKey(id);

    // Check whether Hash exists.
    const exists = await redis.exists(key);

    if (!exists) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const update = req.body as UpdateUserInput;

    const fields: Record<string, string> = {};

    // Convert supplied values into Redis Strings.
    for (const [field, value] of Object.entries(update)) {
      if (value !== undefined) {
        fields[field] = String(value);
      }
    }

    // Update only supplied fields.
    await redis.hset(key, fields);

    // Retrieve updated Hash.
    const updatedUser = await redis.hgetall(key);

    return res.status(200).json({
      message: "Hash profile updated",
      user: formatHashUser(updatedUser),
    });
  } catch (error) {
    console.error("Error updating Hash:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// ==========================================
// 9. DELETE A HASH FIELD
// DELETE /users/:id/field/:field
// ==========================================

export const deleteUserField = async (
  req: Request<{ id: string; field: string }>,
  res: Response
) => {
  try {
    const { id, field } = req.params;

    const allowedFields = [
      "name",
      "email",
      "age",
      "city",
    ];

    if (!allowedFields.includes(field)) {
      return res.status(400).json({
        message: "Invalid field",
      });
    }

    const key = getHashKey(id);

    // HDEL deletes only the specified field.
    const deleted = await redis.hdel(key, field);

    if (!deleted) {
      return res.status(404).json({
        message: "Field not found",
      });
    }

    return res.status(200).json({
      message: `${field} deleted successfully`,
    });
  } catch (error) {
    console.error("Error deleting field:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// ==========================================
// 10. CHECK HASH FIELD
// GET /users/:id/exists/:field
// ==========================================

export const checkUserField = async (
  req: Request<{ id: string; field: string }>,
  res: Response
) => {
  try {
    const { id, field } = req.params;

    const key = getHashKey(id);

    // HEXISTS checks whether a field exists.
    const exists = await redis.hexists(key, field);

    return res.status(200).json({
      field,
      exists: exists === 1,
    });
  } catch (error) {
    console.error("Error checking field:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// ==========================================
// 11. INCREMENT AGE
// PATCH /users/:id/age/increment
// ==========================================

export const incrementUserAge = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const key = getHashKey(id);

    // HINCRBY creates the field if it doesn't exist.
    // Check first because we only want to update existing users.
    const exists = await redis.hexists(key, "age");

    if (!exists) {
      return res.status(404).json({
        message: "Age field not found",
      });
    }

    const age = await redis.hincrby(key, "age", 1);

    return res.status(200).json({
      message: "Age incremented",
      age,
    });
  } catch (error) {
    console.error("Error incrementing age:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// ==========================================
// 12. DECREMENT AGE
// PATCH /users/:id/age/decrement
// ==========================================

export const decrementUserAge = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const key = getHashKey(id);

    const exists = await redis.hexists(key, "age");

    if (!exists) {
      return res.status(404).json({
        message: "Age field not found",
      });
    }

    // Negative increment performs decrement.
    const age = await redis.hincrby(key, "age", -1);

    return res.status(200).json({
      message: "Age decremented",
      age,
    });
  } catch (error) {
    console.error("Error decrementing age:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// ==========================================
// 13. DELETE COMPLETE HASH
// DELETE /users/:id/hash
// ==========================================

export const deleteUserHash = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const key = getHashKey(id);

    // DEL removes the entire Redis key.
    const deleted = await redis.del(key);

    if (!deleted) {
      return res.status(404).json({
        message: "User Hash not found",
      });
    }

    return res.status(200).json({
      message: "Complete user Hash deleted",
    });
  } catch (error) {
    console.error("Error deleting Hash:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// ==========================================
// 14. CHECK REMAINING TTL
// GET /users/:id/ttl
// ==========================================

export const getUserTTL = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const jsonTTL = await redis.ttl(getJSONKey(id));

    const hashTTL = await redis.ttl(getHashKey(id));

    return res.status(200).json({
      jsonTTL,
      hashTTL,
    });
  } catch (error) {
    console.error("Error checking TTL:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};