import client from "./client";
import type { RegisterPayload, Token, User } from "../lib/user";

export const register = (data: RegisterPayload) =>
  client.post<User>("/auth/register", data).then((r) => r.data);

export const login = (email: string, password: string) =>
  client.post<Token>("/auth/login", { email, password }).then((r) => r.data);

export const me = () => client.get<User>("/auth/me").then((r) => r.data);