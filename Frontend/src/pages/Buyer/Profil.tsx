import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  User, Phone, MapPin, Lock, Camera, Mail,
  Save, Eye, EyeOff, CheckCircle,
  Package, ChevronRight, LogOut, TrendingUp
} from "lucide-react";
import TopBarMarket from "../../components/layouts/TopbarMarket";
import { useAuthStore } from "../../store/authStore";
import PhoneInput from "../../components/ui/PhoneInput";
import api from "../../services/api";

type Section = "infos" | "securite" | "statistiques";

const NAV: { key: Section; label: string; icon: React.ReactNode; desc: string }[] = [
  { key: "infos",        label: "Informations",  icon: <User size={15} />,        desc: "Nom, téléphone, adresse" },
  { key: "securite",     label: "Sécurité",      icon: <Lock size={15} />,        desc: "Mot de passe" },
  { key: "statistiques", label: "Statistiques",  icon: <TrendingUp size={15} />,  desc: "Activité & commandes" },
];

const inputCls = "w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-[#2d6a2d] focus:ring-1 focus:ring-[#2d6a2d]/20 transition bg-white placeholder-gray-300";
const labelCls = "block text-xs font-medium text-gray-500 mb-1.5";

const Profil: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout, setAuth } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [section, setSection] = useState<Section>("infos");
  const [avatar, setAvatar] = useState<string>(
    user?.photo ?? `https://ui-avatars.com/api/?name=${user?.prenom}+${user?.nom}&background=e8f5e9&color=2d6a2d&size=128`
  );

  // Infos
  const [prenom, setPrenom]       = useState(user?.prenom ?? "");
  const [nom, setNom]             = useState(user?.nom ?? "");
  const [telephone, setTelephone] = useState(user?.telephone ?? "");
  const [adresse, setAdresse]     = useState((user as any)?.adresse ?? "");
  const [email, setEmail]         = useState((user as any)?.email ?? "");
  const [sexe, setSexe]           = useState((user as any)?.sexe ?? "");
  const [saved, setSaved]         = useState(false);

  // Sécurité
  const [ancienMdp, setAncienMdp]   = useState("");
  const [nouveauMdp, setNouveauMdp] = useState("");
  const [confirmMdp, setConfirmMdp] = useState("");
  const [showA, setShowA]           = useState(false);
  const [showN, setShowN]           = useState(false);
  const [showC, setShowC]           = useState(false);
  const [mdpSaved, setMdpSaved]     = useState(false);
  const [mdpError2, setMdpError2]   = useState("");

  const mdpMatch = nouveauMdp && confirmMdp && nouveauMdp === confirmMdp;
  const mdpError = confirmMdp && nouveauMdp !== confirmMdp;

  const handleSaveInfos = async () => {
    try {
      const updated = await api.patch("/auth/profil", { prenom, nom, telephone, adresse, email, sexe });
      if (user) setAuth({ ...user, ...updated.data }, localStorage.getItem("token") ?? "");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      // silencieux
    }
  };
  const handleSaveMdp = async () => {
    if (!ancienMdp || !mdpMatch) return;
    setMdpError2("");
    try {
      await api.patch("/auth/mot-de-passe", {
        ancienMotDePasse: ancienMdp,
        nouveauMotDePasse: nouveauMdp,
      });
      setMdpSaved(true);
      setAncienMdp(""); setNouveauMdp(""); setConfirmMdp("");
      setTimeout(() => setMdpSaved(false), 3000);
    } catch (err: any) {
      setMdpError2(err?.response?.data?.message ?? "Erreur lors de la mise à jour.");
    }
  };
  const handleLogout = () => { logout(); navigate("/login"); };

  // Upload photo — compression + envoi API
  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = async () => {
      // Compression via canvas (max 400px, qualité 0.75)
      const canvas = document.createElement("canvas");
      const MAX = 400;
      const ratio = Math.min(MAX / img.width, MAX / img.height, 1);
      canvas.width  = img.width  * ratio;
      canvas.height = img.height * ratio;
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      const base64 = canvas.toDataURL("image/jpeg", 0.75);
      URL.revokeObjectURL(objectUrl);

      // Mise à jour locale immédiate
      setAvatar(base64);
      if (user) setAuth({ ...user, photo: base64 }, localStorage.getItem("token") ?? "");

      // Persistance backend
      try {
        await api.patch("/auth/profil", { photo: base64 });
      } catch {
        // silencieux — la photo reste visible localement
      }
    };
    img.src = objectUrl;
  };

  const pwStrength = nouveauMdp.length === 0 ? 0 : nouveauMdp.length < 6 ? 1 : nouveauMdp.length < 10 ? 2 : nouveauMdp.length < 14 ? 3 : 4;
  const pwColors   = ["bg-gray-200", "bg-red-400", "bg-orange-400", "bg-yellow-400", "bg-green-500"];
  const pwLabels   = ["", "Trop court", "Faible", "Moyen", "Fort"];

  return (
    <div className="flex flex-col min-h-screen font-sans bg-gray-50">
      <TopBarMarket />

      <main className="flex-grow max-w-5xl mx-auto w-full px-4 md:px-6 py-8">

        {/* Layout responsive : colonne sur mobile, deux colonnes sur desktop */}
        <div className="flex flex-col md:flex-row gap-6 items-start">

          {/* ── Sidebar ── */}
          <aside className="w-full md:w-60 md:flex-shrink-0 md:sticky md:top-24 flex flex-col gap-3">

            {/* Avatar */}
            <div className="bg-white border border-gray-200 rounded-xl p-5">
              <div className="flex md:flex-col items-center md:text-center gap-4 md:gap-0">
                {/* Photo cliquable */}
                <div className="relative flex-shrink-0">
                  <div className="w-16 h-16 rounded-full overflow-hidden ring-2 ring-gray-100 cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}>
                    <img src={avatar} alt="avatar" className="w-full h-full object-cover" />
                  </div>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute -bottom-0.5 -right-0.5 w-6 h-6 bg-[#2d6a2d] text-white rounded-full flex items-center justify-center shadow hover:bg-[#245224] transition"
                    title="Changer la photo"
                  >
                    <Camera size={11} />
                  </button>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
                </div>

                <div className="md:mt-3 text-left md:text-center">
                  <p className="font-bold text-gray-900 text-sm leading-tight">{user?.prenom} {user?.nom}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{user?.telephone}</p>
                  <span className="mt-2 inline-block text-[10px] font-bold uppercase tracking-widest bg-[#F1F9F1] text-[#2d6a2d] px-2.5 py-0.5 rounded-full border border-[#b6ddb6]">
                    {user?.role}
                  </span>
                </div>
              </div>
            </div>

            {/* Navigation — horizontale sur mobile, verticale sur desktop */}
            <nav className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="flex md:flex-col overflow-x-auto md:overflow-visible">
                {NAV.map((item, i) => (
                  <button
                    key={item.key}
                    onClick={() => setSection(item.key)}
                    className={`flex-shrink-0 md:flex-shrink flex items-center gap-3 px-4 py-3 md:py-3.5 text-left transition-colors
                      ${i < NAV.length - 1 ? "md:border-b border-r md:border-r-0 border-gray-100" : ""}
                      ${section === item.key ? "bg-[#F1F9F1] text-[#2d6a2d]" : "text-gray-600 hover:bg-gray-50"}`}
                  >
                    <span className={`flex-shrink-0 ${section === item.key ? "text-[#2d6a2d]" : "text-gray-400"}`}>
                      {item.icon}
                    </span>
                    <div className="min-w-0">
                      <p className={`text-sm font-semibold leading-tight whitespace-nowrap ${section === item.key ? "text-[#2d6a2d]" : "text-gray-700"}`}>
                        {item.label}
                      </p>
                      <p className="text-[10px] text-gray-400 mt-0.5 truncate hidden md:block">{item.desc}</p>
                    </div>
                    {section === item.key && <ChevronRight size={12} className="text-[#2d6a2d] flex-shrink-0 hidden md:block ml-auto" />}
                  </button>
                ))}
              </div>
            </nav>

            {/* Actions */}
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <button onClick={() => navigate("/buyer/commandes")}
                className="w-full flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 transition border-b border-gray-100">
                <Package size={14} className="text-gray-400" />
                <span className="text-sm font-medium">Mes commandes</span>
                <ChevronRight size={12} className="text-gray-300 ml-auto" />
              </button>
              <button onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-50 transition">
                <LogOut size={14} className="text-red-400" />
                <span className="text-sm font-medium">Se déconnecter</span>
              </button>
            </div>
          </aside>

          {/* ── Contenu ── */}
          <div className="flex-1 min-w-0">

            {/* Infos */}
            {section === "infos" && (
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="px-6 py-5 border-b border-gray-100">
                  <h2 className="font-bold text-gray-900 text-base">Informations personnelles</h2>
                  <p className="text-xs text-gray-400 mt-0.5">Mettez à jour vos informations de profil</p>
                </div>
                <div className="px-6 py-6 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Prénom</label>
                      <input type="text" value={prenom} onChange={(e) => setPrenom(e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Nom</label>
                      <input type="text" value={nom} onChange={(e) => setNom(e.target.value)} className={inputCls} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Sexe</label>
                      <select value={sexe} onChange={(e) => setSexe(e.target.value)} className={inputCls}>
                        <option value="">Non renseigné</option>
                        <option value="Homme">Homme</option>
                        <option value="Femme">Femme</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}><span className="flex items-center gap-1"><Phone size={11} /> Téléphone</span></label>
                      <PhoneInput value={telephone} onChange={setTelephone} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}><span className="flex items-center gap-1"><Mail size={11} /> Adresse e-mail</span></label>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                      placeholder="exemple@email.com" className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}><span className="flex items-center gap-1"><MapPin size={11} /> Adresse / Localisation</span></label>
                    <input type="text" value={adresse} onChange={(e) => setAdresse(e.target.value)} placeholder="Quartier, ville..." className={inputCls} />
                  </div>
                </div>
                <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                  {saved
                    ? <span className="flex items-center gap-1.5 text-xs text-green-700 font-medium"><CheckCircle size={13} /> Enregistré</span>
                    : <span />
                  }
                  <button onClick={handleSaveInfos}
                    className="flex items-center gap-2 bg-[#2d6a2d] hover:bg-[#245224] text-white font-semibold px-5 py-2 rounded-lg text-sm transition">
                    <Save size={14} /> Enregistrer
                  </button>
                </div>
              </div>
            )}

            {/* Sécurité */}
            {section === "securite" && (
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="px-6 py-5 border-b border-gray-100">
                  <h2 className="font-bold text-gray-900 text-base">Sécurité du compte</h2>
                  <p className="text-xs text-gray-400 mt-0.5">Modifiez votre mot de passe</p>
                </div>
                <div className="px-6 py-6 space-y-4 max-w-sm">
                  <div>
                    <label className={labelCls}>Mot de passe actuel</label>
                    <div className="relative">
                      <input type={showA ? "text" : "password"} value={ancienMdp} onChange={(e) => setAncienMdp(e.target.value)}
                        placeholder="••••••••" className={`${inputCls} pr-10`} />
                      <button type="button" onClick={() => setShowA(v => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                        {showA ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Nouveau mot de passe</label>
                    <div className="relative">
                      <input type={showN ? "text" : "password"} value={nouveauMdp} onChange={(e) => setNouveauMdp(e.target.value)}
                        placeholder="••••••••" className={`${inputCls} pr-10`} />
                      <button type="button" onClick={() => setShowN(v => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                        {showN ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                    {nouveauMdp && (
                      <div className="mt-2 space-y-1">
                        <div className="flex gap-1">
                          {[1,2,3,4].map(i => (
                            <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i <= pwStrength ? pwColors[pwStrength] : "bg-gray-200"}`} />
                          ))}
                        </div>
                        <p className={`text-[10px] font-medium ${pwStrength <= 1 ? "text-red-500" : pwStrength <= 2 ? "text-orange-500" : pwStrength === 3 ? "text-yellow-600" : "text-green-600"}`}>
                          {pwLabels[pwStrength]}
                        </p>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className={labelCls}>Confirmer le nouveau mot de passe</label>
                    <div className="relative">
                      <input type={showC ? "text" : "password"} value={confirmMdp} onChange={(e) => setConfirmMdp(e.target.value)}
                        placeholder="••••••••"
                        className={`${inputCls} pr-10 ${mdpError ? "border-red-300" : mdpMatch ? "border-green-300" : ""}`} />
                      <button type="button" onClick={() => setShowC(v => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                        {showC ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                    {mdpError && <p className="text-xs text-red-500 mt-1">Les mots de passe ne correspondent pas.</p>}
                    {mdpMatch && <p className="text-xs text-green-600 mt-1 flex items-center gap-1"><CheckCircle size={11} /> Correspondance confirmée</p>}
                  </div>
                </div>
                <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                  {mdpSaved
                    ? <span className="flex items-center gap-1.5 text-xs text-green-700 font-medium"><CheckCircle size={13} /> Mot de passe mis à jour</span>
                    : mdpError2 ? <span className="text-xs text-red-500">{mdpError2}</span> : <span />
                  }
                  <button onClick={handleSaveMdp} disabled={!ancienMdp || !mdpMatch}
                    className="flex items-center gap-2 bg-[#2d6a2d] hover:bg-[#245224] text-white font-semibold px-5 py-2 rounded-lg text-sm transition disabled:opacity-40 disabled:cursor-not-allowed">
                    <Save size={14} /> Mettre à jour
                  </button>
                </div>
              </div>
            )}

            {/* Statistiques */}
            {section === "statistiques" && (
              <div className="flex flex-col gap-4">

                {/* 4 métriques en grille */}
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: "Commandes passées",   value: "12",         sub: "depuis le début",    color: "text-gray-900" },
                    { label: "Confirmées",           value: "8",          sub: "réceptions validées", color: "text-[#2d6a2d]" },
                    { label: "Total dépensé",        value: "124 500 F",  sub: "toutes commandes",   color: "text-gray-900" },
                    { label: "Producteurs",          value: "5",          sub: "contactés",          color: "text-gray-900" },
                  ].map((stat) => (
                    <div key={stat.label} className="bg-white border border-gray-200 rounded-xl px-5 py-4">
                      <p className={`text-2xl font-extrabold leading-tight ${stat.color}`}>{stat.value}</p>
                      <p className="text-sm font-semibold text-gray-700 mt-1">{stat.label}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{stat.sub}</p>
                    </div>
                  ))}
                </div>

                {/* Lien commandes */}
                <button
                  onClick={() => navigate("/buyer/commandes")}
                  className="bg-white border border-gray-200 rounded-xl px-5 py-4 flex items-center justify-between hover:bg-gray-50 transition w-full text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-[#F1F9F1] rounded-lg flex items-center justify-center flex-shrink-0">
                      <Package size={15} className="text-[#2d6a2d]" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-800">Historique des commandes</p>
                      <p className="text-xs text-gray-400">Toutes vos commandes passées</p>
                    </div>
                  </div>
                  <ChevronRight size={15} className="text-gray-300 flex-shrink-0" />
                </button>

                {/* Taux de confirmation */}
                <div className="bg-white border border-gray-200 rounded-xl px-5 py-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-bold text-gray-800">Taux de confirmation</p>
                    <span className="text-sm font-extrabold text-[#2d6a2d]">67%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#2d6a2d] rounded-full" style={{ width: "67%" }} />
                  </div>
                  <p className="text-xs text-gray-400 mt-2">8 commandes confirmées sur 12 passées</p>
                </div>
              </div>
            )}

          </div>
        </div>
      </main>
    </div>
  );
};

export default Profil;
