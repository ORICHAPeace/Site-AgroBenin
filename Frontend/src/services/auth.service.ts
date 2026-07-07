import api from "./api";

export interface LoginPayload {
  telephone: string;
  password: string;
}

export interface RegisterPayload {
  nom: string;
  prenom: string;
  telephone: string;
  dateNaissance: string;
  role: "acheteur" | "producteur";
  password: string;
  photo?: string;

  photoVerification?: string;
  carteIdentite?: string;
}

export interface AuthResponse {
  user: {
    id: number;
    nom: string;
    prenom: string;
    email: string;
    telephone: string;
    role: string;
  };
  token: string;
}

export interface RegisterResponse {
  message: string;
  userId: number;
}

export const login = (data: LoginPayload) =>
  api.post<AuthResponse>("/auth/login", data).then((r) => r.data);

export const register = (data: RegisterPayload) =>
  api.post<RegisterResponse>("/auth/register", data).then((r) => r.data);

export const verifyOtp = (userId: number, code: string) =>
  api.post<{ message: string }>("/auth/verify-otp", { userId, code }).then((r) => r.data);
