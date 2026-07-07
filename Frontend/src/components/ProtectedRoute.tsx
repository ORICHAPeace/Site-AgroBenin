import { Navigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

interface Props {
  children: React.ReactNode;
  allowedRoles?: string[];
}

// Redirection par défaut selon le rôle
const defaultRedirect: Record<string, string> = {
  acheteur:       "/marketplace",
  producteur:     "/seller/dashboard",
  administrateur: "/admin/dashboard",
};

function ProtectedRoute({ children, allowedRoles }: Props) {
  const { user, isAuthenticated, _hasHydrated } = useAuthStore();

  // Attendre que Zustand ait fini de lire le localStorage
  if (!_hasHydrated) {
    return null;
  }

  // Non connecté → login
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  // Connecté mais mauvais rôle → rediriger vers sa section
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    const redirect = defaultRedirect[user.role] ?? "/";
    return <Navigate to={redirect} replace />;
  }

  return <>{children}</>;
}

export default ProtectedRoute;
