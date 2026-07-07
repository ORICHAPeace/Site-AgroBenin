import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./App.css";
import Acceuil from "./pages/land/Acceuil";
import LoginPage from "./pages/Auth/LoginPage";
import RegisterPage from "./pages/Auth/RegisterPage";
import VerifyOtpPage from "./pages/Auth/VerifyOtpPage";
import Marketplace from "./pages/Buyer/Marketplace";
import ProtectedRoute from "./components/ProtectedRoute";

// Acheteur
import Profil from "./pages/Buyer/Profil";
import DetailCommande from "./pages/Buyer/DetailCommande";
import MesCommandes from "./pages/Buyer/MesCommandes";

// Vendeur
import Dashboard from "./pages/Seller/Dashboard";
import MesProduits from "./pages/Seller/MesProduits";
import MesCommandesSeller from "./pages/Seller/MesCommandesSeller";
import Ventes from "./pages/Seller/Ventes";
import FormulaireProduit from "./pages/Seller/FormulaireProduit";
import DetailCommandeSeller from "./pages/Seller/DetailCommandeSeller";
import ProfilSeller from "./pages/Seller/ProfilSeller";
import Portefeuille from "./pages/Seller/Portefeuille";
import ConseilsSeller from "./pages/Seller/ConseilsSeller";

// Admin
import AdminDashboard from "./pages/Admin/Dashboard";
import Utilisateurs from "./pages/Admin/Utilisateurs";
import AdminProduits from "./pages/Admin/Produits";
import CommandesAdmin from "./pages/Admin/CommandesAdmin";
import Categories from "./pages/Admin/Categories";
import Conseils from "./pages/Admin/Conseils";
import ProfilAdmin from "./pages/Admin/ProfilAdmin";
import MeteoPage from "./components/layouts/Seller/MeteoPage";
import Contact from "./pages/land/Contact";
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ── Publiques ── */}
        <Route path="/" element={<Acceuil />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-otp" element={<VerifyOtpPage />} />
        <Route path="/marketplace" element={<Marketplace />} />
        <Route path="/contact" element={<Contact />} />

        {/* ── Acheteur ── */}
        <Route
          path="/buyer/commandes"
          element={
            <ProtectedRoute allowedRoles={["acheteur"]}>
              <MesCommandes />
            </ProtectedRoute>
          }
        />
        <Route
          path="/buyer/commandes/:id"
          element={
            <ProtectedRoute allowedRoles={["acheteur"]}>
              <DetailCommande />
            </ProtectedRoute>
          }
        />
        <Route
          path="/buyer/profil"
          element={
            <ProtectedRoute allowedRoles={["acheteur"]}>
              <Profil />
            </ProtectedRoute>
          }
        />

        {/* ── Vendeur (producteur) ── */}
        <Route
          path="/seller/dashboard"
          element={
            <ProtectedRoute allowedRoles={["producteur"]}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/produits"
          element={
            <ProtectedRoute allowedRoles={["producteur"]}>
              <MesProduits />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/produits/nouveau"
          element={
            <ProtectedRoute allowedRoles={["producteur"]}>
              <FormulaireProduit />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/produits/:id/modifier"
          element={
            <ProtectedRoute allowedRoles={["producteur"]}>
              <FormulaireProduit />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/commandes"
          element={
            <ProtectedRoute allowedRoles={["producteur"]}>
              <MesCommandesSeller />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/commandes/:id"
          element={
            <ProtectedRoute allowedRoles={["producteur"]}>
              <DetailCommandeSeller />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/ventes"
          element={
            <ProtectedRoute allowedRoles={["producteur"]}>
              <Ventes />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/portefeuille"
          element={
            <ProtectedRoute allowedRoles={["producteur"]}>
              <Portefeuille />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/profil"
          element={
            <ProtectedRoute allowedRoles={["producteur"]}>
              <ProfilSeller />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/conseils"
          element={
            <ProtectedRoute allowedRoles={["producteur"]}>
              <ConseilsSeller />
            </ProtectedRoute>
          }
        />

        <Route
          path="/seller/meteo"
          element={
            <ProtectedRoute allowedRoles={["producteur"]}>
              <MeteoPage />
            </ProtectedRoute>
          }
        />

        {/* ── Admin ── */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={["administrateur"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/utilisateurs"
          element={
            <ProtectedRoute allowedRoles={["administrateur"]}>
              <Utilisateurs />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/produits"
          element={
            <ProtectedRoute allowedRoles={["administrateur"]}>
              <AdminProduits />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/commandes"
          element={
            <ProtectedRoute allowedRoles={["administrateur"]}>
              <CommandesAdmin />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/categories"
          element={
            <ProtectedRoute allowedRoles={["administrateur"]}>
              <Categories />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/conseils"
          element={
            <ProtectedRoute allowedRoles={["administrateur"]}>
              <Conseils />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/profil"
          element={
            <ProtectedRoute allowedRoles={["administrateur"]}>
              <ProfilAdmin />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
