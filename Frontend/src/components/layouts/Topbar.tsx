import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { LogOut, User, ChevronDown, Package, LayoutDashboard, Menu, X } from "lucide-react";
import Logo from "../assets/Logo.png";
import { useAuthStore } from "../../store/authStore";

function TopBar() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { user, logout, isAuthenticated } = useAuthStore();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [menuOpen, setMenuOpen]         = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fermer dropdown au clic extérieur
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fermer le menu mobile au changement de route
  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + "/");

  const linkCls = (path: string) =>
    `text-sm font-medium transition-colors ${
      isActive(path) ? "text-[#2d6a2d] font-bold" : "text-gray-800 hover:text-[#2d6a2d]"
    }`;

  const getDashboard = () => {
    if (user?.role === "producteur")     return "/seller/dashboard";
    if (user?.role === "administrateur") return "/admin/dashboard";
    return "/marketplace";
  };

  const handleLogout = () => {
    setDropdownOpen(false);
    setMenuOpen(false);
    logout();
    navigate("/login");
  };

  return (
    <>
      <nav className="bg-white border-b border-gray-200 py-3 px-4 md:px-10 lg:px-20 flex justify-between items-center sticky top-0 z-50">
        {/* Logo */}
        <div className="flex items-center cursor-pointer" onClick={() => navigate("/")}>
          <img src={Logo} alt="AgroBenin" className="h-10 md:h-12 w-auto" />
        </div>

        {/* Liens centrés — desktop */}
        <div className="hidden md:flex items-center gap-8">
          <a href="/" className={linkCls("/")}>Accueil</a>
          <a href="/marketplace" className={linkCls("/marketplace")}>MarketPlace</a>
          <a href="/contact" className={linkCls("/contact")}>Contacts</a>
        </div>

        {/* Droite — desktop */}
        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated() ? (
            <div className="relative" ref={dropdownRef}>
              <button onClick={() => setDropdownOpen((v) => !v)}
                className="flex items-center gap-2.5 cursor-pointer focus:outline-none">
                <div className="w-8 h-8 rounded-full overflow-hidden ring-1 ring-gray-300 ring-offset-1">
                  <img
                    src={user?.photo ?? `https://ui-avatars.com/api/?name=${user?.prenom}+${user?.nom}&background=e8f5e9&color=2d6a2d&size=64`}
                    alt="avatar" className="w-full h-full object-cover" />
                </div>
                <div className="flex flex-col items-start leading-tight">
                  <span className="text-xs font-bold text-gray-800">{user?.prenom} {user?.nom}</span>
                  <span className="text-[10px] text-gray-400 capitalize">{user?.role}</span>
                </div>
                <ChevronDown size={13} className={`text-gray-400 transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-3 w-56 bg-white border border-gray-100 rounded-xl shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
                    <p className="text-sm font-bold text-gray-800">{user?.prenom} {user?.nom}</p>
                    <p className="text-xs text-gray-400 mt-0.5 truncate">{user?.telephone}</p>
                    <span className="inline-block mt-1.5 text-[10px] bg-[#F1F9F1] text-[#2d6a2d] px-2 py-0.5 rounded-full font-semibold capitalize">{user?.role}</span>
                  </div>
                  <div className="py-1.5">
                    <button onClick={() => { setDropdownOpen(false); navigate(getDashboard()); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
                      <LayoutDashboard size={15} className="text-gray-400" />
                      {user?.role === "acheteur" ? "Marketplace" : "Tableau de bord"}
                    </button>
                    {user?.role === "acheteur" && (
                      <button onClick={() => { setDropdownOpen(false); navigate("/buyer/commandes"); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
                        <Package size={15} className="text-gray-400" /> Mes commandes
                      </button>
                    )}
                    <button onClick={() => {
                      setDropdownOpen(false);
                      navigate(user?.role === "producteur" ? "/seller/profil" : user?.role === "administrateur" ? "/admin/profil" : "/buyer/profil");
                    }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
                      <User size={15} className="text-gray-400" /> Mon profil
                    </button>
                    <div className="mx-4 border-t border-gray-100 my-1" />
                    <button onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors">
                      <LogOut size={15} className="text-red-400" /> Se déconnecter
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <button onClick={() => navigate("/login")}
                className="text-sm font-medium text-gray-800 hover:text-[#2d6a2d] transition px-2">
                Se Connecter
              </button>
              <button onClick={() => navigate("/register")}
                className="px-5 py-2 bg-[#2d6a2d] text-white text-sm font-semibold rounded-md hover:bg-[#245224] transition">
                S'inscrire
              </button>
            </>
          )}
        </div>

        {/* Burger — mobile */}
        <button onClick={() => setMenuOpen((v) => !v)}
          className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition">
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {/* Menu mobile drawer */}
      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          {/* Overlay */}
          <div className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} />

          {/* Panel */}
          <div className="relative ml-auto w-72 max-w-full h-full bg-white shadow-2xl flex flex-col overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <img src={Logo} alt="AgroBenin" className="h-9 w-auto" />
              <button onClick={() => setMenuOpen(false)} className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>

            {/* User info si connecté */}
            {isAuthenticated() && (
              <div className="flex items-center gap-3 px-5 py-4 bg-[#F1F9F1] border-b border-[#c8e6c8]">
                <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-[#2d6a2d]/20 flex-shrink-0">
                  <img src={user?.photo ?? `https://ui-avatars.com/api/?name=${user?.prenom}+${user?.nom}&background=e8f5e9&color=2d6a2d&size=64`}
                    alt="avatar" className="w-full h-full object-cover" />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-800">{user?.prenom} {user?.nom}</p>
                  <span className="text-[10px] text-[#2d6a2d] font-semibold capitalize">{user?.role}</span>
                </div>
              </div>
            )}

            {/* Liens nav */}
            <div className="flex flex-col py-2">
              {[
                { label: "Accueil", path: "/" },
                { label: "MarketPlace", path: "/marketplace" },
                { label: "Contacts", path: "/contact" },
              ].map((link) => (
                <button key={link.path} onClick={() => navigate(link.path)}
                  className={`flex items-center px-5 py-3.5 text-sm font-medium transition-colors text-left ${
                    isActive(link.path) ? "text-[#2d6a2d] bg-[#F1F9F1] font-bold" : "text-gray-700 hover:bg-gray-50"
                  }`}>
                  {link.label}
                </button>
              ))}
            </div>

            {/* Actions auth */}
            <div className="mt-auto border-t border-gray-100 py-3 flex flex-col gap-1 px-3">
              {isAuthenticated() ? (
                <>
                  <button onClick={() => navigate(getDashboard())}
                    className="flex items-center gap-3 px-4 py-3 text-sm text-gray-600 hover:bg-gray-50 rounded-lg transition">
                    <LayoutDashboard size={16} className="text-gray-400" />
                    {user?.role === "acheteur" ? "Marketplace" : "Tableau de bord"}
                  </button>
                  <button onClick={() => navigate(user?.role === "producteur" ? "/seller/profil" : user?.role === "administrateur" ? "/admin/profil" : "/buyer/profil")}
                    className="flex items-center gap-3 px-4 py-3 text-sm text-gray-600 hover:bg-gray-50 rounded-lg transition">
                    <User size={16} className="text-gray-400" /> Mon profil
                  </button>
                  <button onClick={handleLogout}
                    className="flex items-center gap-3 px-4 py-3 text-sm text-red-500 hover:bg-red-50 rounded-lg transition">
                    <LogOut size={16} className="text-red-400" /> Se déconnecter
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => navigate("/login")}
                    className="w-full py-2.5 border border-gray-200 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-50 transition">
                    Se Connecter
                  </button>
                  <button onClick={() => navigate("/register")}
                    className="w-full py-2.5 bg-[#2d6a2d] text-white text-sm font-semibold rounded-lg hover:bg-[#245224] transition">
                    S'inscrire
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default TopBar;
