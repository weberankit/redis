export interface UserProfile {
  id: string;
  name: string;
  email: string;
  age: number;
  city: string;
}

export interface CreateUserInput {
  name: string;
  email: string;
  age: number;
  city: string;
}

export interface UpdateUserInput {
  name?: string;
  email?: string;
  age?: number;
  city?: string;
}