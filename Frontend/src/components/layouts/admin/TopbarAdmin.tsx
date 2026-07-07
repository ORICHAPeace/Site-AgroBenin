import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  LogOut, User, ChevronDown, LayoutDashboard,
  Users, Package, ShoppingBag, Tag, BookOpen, Menu, X,
} from "lucide-react";
import Logo from "../../assets/Logo.png";
import { useAuthStore } from "../../../store/authStore";

function TopbarAdmin() {
  const navigate    = useNavigate();
  const location    = useLocation();
  const { user, logout } = useAuthStore();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [menuOpen, setMenuOpen]         = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node))
        setDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + "/");

  const navLinks = [
    { label: "Dashboard",    path: "/admin/dashboard",    icon: <LayoutDashboard size={15} /> },
    { label: "Utilisateurs", path: "/admin/utilisateurs", icon: <Users size={15} /> },
    { label: "Produits",     path: "/admin/produits",     icon: <Package size={15} /> },
    { label: "Commandes",    path: "/admin/commandes",    icon: <ShoppingBag size={15} /> },
    { label: "Catégories",   path: "/admin/categories",   icon: <Tag size={15} /> },
    { label: "Conseils",     path: "/admin/conseils",     icon: <BookOpen size={15} /> },
  ];

  return (
    <>
      <nav className="bg-white border-b border-gray-100 py-3 px-4 md:px-8 lg:px-12 flex justify-between items-center sticky top-0 z-50 shadow-sm">

        {/* Logo + badge Admin */}
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/admin/dashboard")}>
          <img src={Logo} alt="AgroBenin" className="h-9 md:h-10 w-auto" />
          <span className="bg-red-100 text-red-600 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-red-200 uppercase tracking-wide hidden sm:inline">
            Admin
          </span>
        </div>

        {/* Liens — desktop */}
        <div className="hidden lg:flex items-center gap-5 xl:gap-6">
          {navLinks.map((link) => (
            <button key={link.path} onClick={() => navigate(link.path)}
              className={`flex items-center gap-1.5 text-sm font-medium transition-colors relative pb-1 ${
                isActive(link.path)
                  ? "text-[#2d6a2d] font-bold after:absolute after:-bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-[#2d6a2d] after:rounded-full"
                  : "text-gray-500 hover:text-[#2d6a2d]"
              }`}>
              {link.label}
            </button>
          ))}
        </div>

        {/* Droite — desktop */}
        <div className="hidden md:flex items-center gap-4">
          <div className="w-px h-6 bg-gray-200" />
          <div className="relative" ref={dropdownRef}>
            <button onClick={() => setDropdownOpen((v) => !v)}
              className="flex items-center gap-2.5 cursor-pointer focus:outline-none">
              <div className="w-8 h-8 rounded-full overflow-hidden ring-2 ring-red-200 ring-offset-1">
                <img src={user?.photo ?? `https://ui-avatars.com/api/?name=${user?.prenom}+${user?.nom}&background=fee2e2&color=dc2626&size=64`}
                  alt="avatar" className="w-full h-full object-cover" />
              </div>
              <div className="hidden xl:flex flex-col items-start leading-tight">
                <span className="text-xs font-bold text-gray-800">{user?.prenom} {user?.nom}</span>
                <span className="text-[10px] text-red-500 font-semibold">Administrateur</span>
              </div>
              <ChevronDown size={13} className={`text-gray-400 transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""}`} />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-3 w-52 bg-white border border-gray-100 rounded-xl shadow-xl z-50 overflow-hidden">
                <div className="px-4 py-3 bg-red-50 border-b border-red-100">
                  <p className="text-sm font-bold text-gray-800">{user?.prenom} {user?.nom}</p>
                  <p className="text-xs text-gray-400 mt-0.5 truncate">{user?.telephone}</p>
                  <span className="inline-block mt-1.5 text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold uppercase">Admin</span>
                </div>
                <div className="py-1.5">
                  <button onClick={() => { setDropdownOpen(false); navigate("/admin/profil"); }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
                    <User size={15} className="text-gray-400" /> Mon profil
                  </button>
                  <div className="mx-4 border-t border-gray-100 my-1" />
                  <button onClick={() => { logout(); navigate("/login"); }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors">
                    <LogOut size={15} className="text-red-400" /> Se déconnecter
                  </button>
                </div>
              </div>
            )}
          </div>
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
          <div className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} />
          <div className="relative ml-auto w-72 max-w-full h-full bg-white shadow-2xl flex flex-col overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <img src={Logo} alt="AgroBenin" className="h-9 w-auto" />
                <span className="bg-red-100 text-red-600 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-red-200 uppercase">Admin</span>
              </div>
              <button onClick={() => setMenuOpen(false)} className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>

            {/* User info */}
            <div className="flex items-center gap-3 px-5 py-4 bg-red-50 border-b border-red-100">
              <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-red-200 flex-shrink-0">
                <img src={user?.photo ?? `https://ui-avatars.com/api/?name=${user?.prenom}+${user?.nom}&background=fee2e2&color=dc2626&size=64`}
                  alt="avatar" className="w-full h-full object-cover" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-800">{user?.prenom} {user?.nom}</p>
                <span className="text-[10px] text-red-500 font-semibold">Administrateur</span>
              </div>
            </div>

            {/* Liens nav */}
            <div className="flex flex-col py-2">
              {navLinks.map((link) => (
                <button key={link.path} onClick={() => navigate(link.path)}
                  className={`flex items-center gap-3 px-5 py-3.5 text-sm font-medium transition-colors text-left ${
                    isActive(link.path) ? "text-[#2d6a2d] bg-[#F1F9F1] font-bold" : "text-gray-700 hover:bg-gray-50"
                  }`}>
                  <span className={isActive(link.path) ? "text-[#2d6a2d]" : "text-gray-400"}>{link.icon}</span>
                  {link.label}
                </button>
              ))}
            </div>

            {/* Actions */}
            <div className="mt-auto border-t border-gray-100 py-3 flex flex-col gap-1 px-3">
              <button onClick={() => navigate("/admin/profil")}
                className="flex items-center gap-3 px-4 py-3 text-sm text-gray-600 hover:bg-gray-50 rounded-lg transition">
                <User size={16} className="text-gray-400" /> Mon profil
              </button>
              <div className="mx-1 border-t border-gray-100 my-1" />
              <button onClick={() => { logout(); navigate("/login"); }}
                className="flex items-center gap-3 px-4 py-3 text-sm text-red-500 hover:bg-red-50 rounded-lg transition">
                <LogOut size={16} className="text-red-400" /> Se déconnecter
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default TopbarAdmin;
