import { Router } from "express";

import {
  saveUserJSON,
  getUserJSON,
  updateUserJSON,

  saveUserHash,
  getUserHash,
  getUserField,
  getSelectedFields,
  updateUserHash,

  deleteUserField,
  checkUserField,

  incrementUserAge,
  decrementUserAge,

  deleteUserHash,
  getUserTTL,
} from "../controllers/user.controller";

const router = Router();

// ==========================================
// JSON STRING ROUTES
// ==========================================

router.post("/:id/json", saveUserJSON);

router.get("/:id/json", getUserJSON);

router.patch("/:id/json", updateUserJSON);

// ==========================================
// REDIS HASH ROUTES
// ==========================================

router.post("/:id/hash", saveUserHash);

router.get("/:id/hash", getUserHash);

router.patch("/:id/hash", updateUserHash);

// ==========================================
// HASH FIELD OPERATIONS
// ==========================================

router.get("/:id/field/:field", getUserField);

router.get("/:id/selected", getSelectedFields);

router.delete("/:id/field/:field", deleteUserField);

router.get("/:id/exists/:field", checkUserField);

// ==========================================
// INCREMENT / DECREMENT
// ==========================================

router.patch("/:id/age/increment", incrementUserAge);

router.patch("/:id/age/decrement", decrementUserAge);

// ==========================================
// DELETE COMPLETE HASH
// ==========================================

router.delete("/:id/hash", deleteUserHash);

// ==========================================
// TTL
// ==========================================

router.get("/:id/ttl", getUserTTL);

export default router;