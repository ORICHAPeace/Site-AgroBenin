import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { LogOut, User, ChevronDown, Package, Menu, X } from "lucide-react";
import Logo from "../assets/Logo.png";
import PanierDrawer from "./marketplace/PanierDrawer";
import NotifDrawer from "./NotifDrawer";
import { useAuthStore } from "../../store/authStore";
import { usePanierStore } from "../../store/panierStore";
import { useNotifStore } from "../../store/notifStore";

function TopBarMarket() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { user, logout, isAuthenticated } = useAuthStore();
  const { items, localItems, fetchPanier } = usePanierStore();
  const { fetchNotifs, clearOnLogout } = useNotifStore();
  const totalNotifs   = useNotifStore((s) => s.notifs.filter((n) => !n.lu).length);
  const [panierOpen, setPanierOpen]     = useState(false);
  const [notifOpen, setNotifOpen]       = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [menuOpen, setMenuOpen]         = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const totalArticles = isAuthenticated() ? items.length : localItems.length;

  useEffect(() => {
    if (isAuthenticated()) { fetchPanier(); fetchNotifs(); }
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node))
        setDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fermer menu mobile au changement de route
  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  const handleLogout = () => { clearOnLogout(); logout(); navigate("/login"); };

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + "/");

  const linkCls = (path: string) =>
    `text-sm font-medium transition-colors relative ${
      isActive(path)
        ? "font-bold text-[#2d6a2d] after:absolute after:-bottom-1 after:left-0 after:w-full after:h-0.5 after:bg-[#2d6a2d] after:rounded-full"
        : "text-gray-500 hover:text-[#2d6a2d]"
    }`;

  // Icône cloche SVG
  const BellIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
    </svg>
  );

  // Icône panier SVG
  const CartIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  );

  return (
    <>
      <nav className="bg-white border-b border-gray-100 py-3 px-4 md:px-10 lg:px-20 flex justify-between items-center sticky top-0 z-50 shadow-sm">

        {/* Logo */}
        <div className="flex items-center cursor-pointer" onClick={() => navigate("/")}>
          <img src={Logo} alt="AgroBenin" className="h-10 md:h-11 w-auto" />
        </div>

        {/* Liens centrés — desktop */}
        <div className="hidden md:flex items-center gap-8 lg:gap-10">
          <a href="/" className={linkCls("/")}>Accueil</a>
          <a href="/marketplace" className={linkCls("/marketplace")}>MarketPlace</a>
          <a href="/buyer/commandes" className={linkCls("/buyer/commandes")}>Commandes</a>
          <a href="/contact" className={linkCls("/contact")}>Contact</a>
        </div>

        {/* Droite — desktop */}
        <div className="hidden md:flex items-center gap-4">
          {isAuthenticated() && (
            <button onClick={() => setNotifOpen(true)}
              className="relative text-gray-400 hover:text-[#2d6a2d] transition-colors p-1">
              <BellIcon />
              {totalNotifs > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                  {totalNotifs}
                </span>
              )}
            </button>
          )}

          <button onClick={() => setPanierOpen(true)}
            className="relative text-gray-400 hover:text-[#2d6a2d] transition-colors p-1">
            <CartIcon />
            {totalArticles > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-[#2d6a2d] text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                {totalArticles}
              </span>
            )}
          </button>

          <div className="w-px h-6 bg-gray-200" />

          {isAuthenticated() ? (
            <div className="relative" ref={dropdownRef}>
              <button onClick={() => setDropdownOpen((v) => !v)}
                className="flex items-center gap-2.5 cursor-pointer focus:outline-none">
                <div className="w-8 h-8 rounded-full overflow-hidden ring-1 ring-gray-300 ring-offset-1">
                  <img src={user?.photo ?? `https://ui-avatars.com/api/?name=${user?.prenom}+${user?.nom}&background=e8f5e9&color=2d6a2d&size=64`}
                    alt="avatar" className="w-full h-full object-cover" />
                </div>
                <div className="hidden lg:flex flex-col items-start leading-tight">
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
                    <span className="inline-block mt-1.5 text-[10px] bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full font-semibold capitalize">{user?.role}</span>
                  </div>
                  <div className="py-1.5">
                    <button onClick={() => { setDropdownOpen(false); navigate("/buyer/profil"); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
                      <User size={15} className="text-gray-400" /> Mon profil
                    </button>
                    <button onClick={() => { setDropdownOpen(false); navigate("/buyer/commandes"); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
                      <Package size={15} className="text-gray-400" /> Mes commandes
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
            <div className="flex items-center gap-2">
              <button onClick={() => navigate("/login")}
                className="text-sm font-medium text-gray-600 hover:text-[#2d6a2d] transition px-2">
                Se connecter
              </button>
              <button onClick={() => navigate("/register")}
                className="px-4 py-1.5 bg-[#2d6a2d] text-white text-sm font-semibold rounded-md hover:bg-[#245224] transition">
                S'inscrire
              </button>
            </div>
          )}
        </div>

        {/* Mobile — icônes + burger */}
        <div className="flex md:hidden items-center gap-3">
          <button onClick={() => setPanierOpen(true)}
            className="relative text-gray-400 hover:text-[#2d6a2d] transition-colors p-1">
            <CartIcon />
            {totalArticles > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 bg-[#2d6a2d] text-white text-[9px] font-bold rounded-full flex items-center justify-center px-0.5">
                {totalArticles}
              </span>
            )}
          </button>
          {isAuthenticated() && (
            <button onClick={() => setNotifOpen(true)}
              className="relative text-gray-400 hover:text-[#2d6a2d] transition-colors p-1">
              <BellIcon />
              {totalNotifs > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-0.5">
                  {totalNotifs}
                </span>
              )}
            </button>
          )}
          <button onClick={() => setMenuOpen((v) => !v)}
            className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition">
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>

      {/* Menu mobile drawer */}
      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} />
          <div className="relative ml-auto w-72 max-w-full h-full bg-white shadow-2xl flex flex-col overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <img src={Logo} alt="AgroBenin" className="h-9 w-auto" />
              <button onClick={() => setMenuOpen(false)} className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>

            {/* User info */}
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

            {/* Liens */}
            <div className="flex flex-col py-2">
              {[
                { label: "Accueil", path: "/" },
                { label: "MarketPlace", path: "/marketplace" },
                { label: "Commandes", path: "/buyer/commandes" },
                { label: "Contact", path: "/contact" },
              ].map((link) => (
                <button key={link.path} onClick={() => navigate(link.path)}
                  className={`flex items-center px-5 py-3.5 text-sm font-medium transition-colors text-left ${
                    isActive(link.path) ? "text-[#2d6a2d] bg-[#F1F9F1] font-bold" : "text-gray-700 hover:bg-gray-50"
                  }`}>
                  {link.label}
                </button>
              ))}
            </div>

            {/* Actions */}
            <div className="mt-auto border-t border-gray-100 py-3 flex flex-col gap-1 px-3">
              {isAuthenticated() ? (
                <>
                  <button onClick={() => navigate("/buyer/profil")}
                    className="flex items-center gap-3 px-4 py-3 text-sm text-gray-600 hover:bg-gray-50 rounded-lg transition">
                    <User size={16} className="text-gray-400" /> Mon profil
                  </button>
                  <div className="mx-1 border-t border-gray-100 my-1" />
                  <button onClick={handleLogout}
                    className="flex items-center gap-3 px-4 py-3 text-sm text-red-500 hover:bg-red-50 rounded-lg transition">
                    <LogOut size={16} className="text-red-400" /> Se déconnecter
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => navigate("/login")}
                    className="w-full py-2.5 border border-gray-200 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-50 transition">
                    Se connecter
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

      <PanierDrawer open={panierOpen} onClose={() => setPanierOpen(false)} />
      <NotifDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />
    </>
  );
}

export default TopBarMarket;
