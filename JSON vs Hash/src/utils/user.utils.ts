import type {
  CreateUserInput,
  UserProfile,
} from "../types/user.types";

// Validate incoming user data.
export function isValidUser(
  data: unknown
): data is CreateUserInput {
  if (!data || typeof data !== "object") {
    return false;
  }

  const user = data as Record<string, unknown>;

  return (
    typeof user.name === "string" &&
    user.name.trim().length > 0 &&
    typeof user.email === "string" &&
    user.email.includes("@") &&
    typeof user.age === "number" &&
    Number.isInteger(user.age) &&
    user.age >= 0 &&
    typeof user.city === "string" &&
    user.city.trim().length > 0
  );
}

// Validate partial update data.
export function isValidUpdate(
  data: unknown
): boolean {
  if (!data || typeof data !== "object") {
    return false;
  }

  const update = data as Record<string, unknown>;

  const allowedFields = [
    "name",
    "email",
    "age",
    "city",
  ];

  const fields = Object.keys(update);

  if (
    fields.length === 0 ||
    fields.some((field) => !allowedFields.includes(field))
  ) {
    return false;
  }

  return fields.every((field) => {
    const value = update[field];

    if (field === "name" || field === "city") {
      return typeof value === "string" && value.trim().length > 0;
    }

    if (field === "email") {
      return typeof value === "string" && value.includes("@");
    }

    if (field === "age") {
      return (
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= 0
      );
    }

    return false;
  });
}

// Convert Redis Hash values into a typed user object.
export function formatHashUser(
  data: Record<string, string>
): UserProfile {
  return {
    id: data.id,
    name: data.name,
    email: data.email,
    age: Number(data.age),
    city: data.city,
  };
}