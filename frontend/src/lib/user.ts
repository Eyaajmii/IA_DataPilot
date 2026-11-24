export type User = {
  id: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
  role: string;
  created_at: string;
};

export type TokenResponse = {
  access_token: string;
  token_type: string;
  expires_in: number;
};

export type RegisterPayload = {
  email: string;
  hashed_password: string;
  full_name?: string;
};

export type LoginPayload = {
  email: string;
  hashed_password: string;
};
