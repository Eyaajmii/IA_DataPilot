import api from "../api"
export const login = (nom_utilisateur, service, est_admin) =>
  api.post("/auth/login", { nom_utilisateur, service, est_admin });

export const getMe = () => api.get("/auth/me");
export const getCurrentUser = () => {
  const raw = localStorage.getItem("user");
  return raw ? JSON.parse(raw) : null;
};
export const logout = async () => {
  try {
    await api.post("/auth/logout");
  } catch (error) {
    console.error("Erreur lors de la déconnexion serveur:", error);
  } finally {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("access_token");
  }
};
