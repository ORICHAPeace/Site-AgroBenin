import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  User, Phone, MapPin, Lock, Camera, Mail,
  Save, Eye, EyeOff, CheckCircle, ChevronRight, LogOut, AlertTriangle,
} from "lucide-react";
import TopbarAdmin from "../../components/layouts/admin/TopbarAdmin";
import Footer      from "../../components/layouts/Footer";
import { useAuthStore } from "../../store/authStore";
import api from "../../services/api";

type Section = "infos" | "securite";

const NAV: { key: Section; label: string; icon: React.ReactNode; desc: string }[] = [
  { key: "infos",    label: "Informations", icon: <User size={15} />, desc: "Nom, téléphone, adresse" },
  { key: "securite", label: "Sécurité",     icon: <Lock size={15} />, desc: "Mot de passe"            },
];

const inputCls = "w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-[#2d6a2d] focus:ring-1 focus:ring-[#2d6a2d]/20 transition bg-white placeholder-gray-300";
const labelCls = "block text-xs font-medium text-gray-500 mb-1.5";

const ProfilAdmin: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout, setAuth } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [section, setSection] = useState<Section>("infos");
  const [avatar, setAvatar]   = useState<string>(
    user?.photo ?? `https://ui-avatars.com/api/?name=${user?.prenom}+${user?.nom}&background=fee2e2&color=dc2626&size=128`
  );

  // Infos
  const [prenom, setPrenom]       = useState(user?.prenom ?? "");
  const [nom, setNom]             = useState(user?.nom ?? "");
  const [telephone, setTelephone] = useState(user?.telephone ?? "");
  const [adresse, setAdresse]     = useState((user as any)?.adresse ?? "");
  const [email, setEmail]         = useState((user as any)?.email ?? "");
  const [sexe, setSexe]           = useState((user as any)?.sexe ?? "");
  const [saved, setSaved]         = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving]       = useState(false);

  // Sécurité
  const [ancienMdp, setAncienMdp]   = useState("");
  const [nouveauMdp, setNouveauMdp] = useState("");
  const [confirmMdp, setConfirmMdp] = useState("");
  const [showA, setShowA]           = useState(false);
  const [showN, setShowN]           = useState(false);
  const [showC, setShowC]           = useState(false);
  const [mdpSaved, setMdpSaved]     = useState(false);
  const [mdpError, setMdpError]     = useState("");
  const [mdpSaving, setMdpSaving]   = useState(false);

  const mdpMatch = nouveauMdp && confirmMdp && nouveauMdp === confirmMdp;
  const mdpConfirmError = confirmMdp && nouveauMdp !== confirmMdp;

  const pwStrength = nouveauMdp.length === 0 ? 0 : nouveauMdp.length < 6 ? 1 : nouveauMdp.length < 10 ? 2 : nouveauMdp.length < 14 ? 3 : 4;
  const pwColors   = ["bg-gray-200", "bg-red-400", "bg-orange-400", "bg-yellow-400", "bg-green-500"];
  const pwLabels   = ["", "Trop court", "Faible", "Moyen", "Fort"];

  const handleSaveInfos = async () => {
    setSaving(true);
    setSaveError("");
    try {
      const res = await api.patch("/auth/profil", { prenom, nom, adresse, email, sexe, photo: avatar });
      if (user) setAuth({ ...user, prenom: res.data.prenom, nom: res.data.nom, photo: res.data.photo }, localStorage.getItem("token") ?? "");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setSaveError(err.response?.data?.message ?? "Erreur lors de la sauvegarde.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMdp = async () => {
    if (!ancienMdp || !mdpMatch) return;
    setMdpSaving(true);
    setMdpError("");
    try {
      await api.patch("/auth/mot-de-passe", {
        ancienMotDePasse: ancienMdp,
        nouveauMotDePasse: nouveauMdp,
      });
      setMdpSaved(true);
      setAncienMdp(""); setNouveauMdp(""); setConfirmMdp("");
      setTimeout(() => setMdpSaved(false), 3000);
    } catch (err: any) {
      setMdpError(err.response?.data?.message ?? "Erreur lors de la mise à jour.");
    } finally {
      setMdpSaving(false);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setAvatar(base64);
      if (user) setAuth({ ...user, photo: base64 }, localStorage.getItem("token") ?? "");
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col min-h-screen font-sans bg-white">
      <TopbarAdmin />

      <main className="flex-grow max-w-4xl mx-auto w-full px-4 md:px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold text-[#2d6a2d]">Mon profil</h1>
          <p className="text-sm text-gray-400 mt-1">Gérez vos informations personnelles et la sécurité de votre compte.</p>
        </div>

        <div className="flex flex-col md:flex-row gap-6 items-start">

          {/* ── Sidebar ── */}
          <aside className="w-full md:w-56 md:flex-shrink-0 md:sticky md:top-24 flex flex-col gap-3">

            {/* Avatar */}
            <div className="bg-white border border-gray-200 rounded-xl p-5">
              <div className="flex md:flex-col items-center md:text-center gap-4 md:gap-0">
                <div className="relative flex-shrink-0">
                  <div className="w-16 h-16 rounded-full overflow-hidden ring-2 ring-red-100 cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}>
                    <img src={avatar} alt="avatar" className="w-full h-full object-cover" />
                  </div>
                  <button onClick={() => fileInputRef.current?.click()}
                    className="absolute -bottom-0.5 -right-0.5 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow hover:bg-red-600 transition">
                    <Camera size={11} />
                  </button>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
                </div>
                <div className="md:mt-3 text-left md:text-center">
                  <p className="font-bold text-gray-900 text-sm leading-tight">{user?.prenom} {user?.nom}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{user?.telephone}</p>
                  <span className="mt-2 inline-block text-[10px] font-bold uppercase tracking-widest bg-red-50 text-red-600 px-2.5 py-0.5 rounded-full border border-red-200">
                    Administrateur
                  </span>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <nav className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              {NAV.map((item, i) => (
                <button key={item.key} onClick={() => setSection(item.key)}
                  className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors
                    ${i < NAV.length - 1 ? "border-b border-gray-100" : ""}
                    ${section === item.key ? "bg-[#F1F9F1] text-[#2d6a2d]" : "text-gray-600 hover:bg-gray-50"}`}>
                  <span className={`flex-shrink-0 ${section === item.key ? "text-[#2d6a2d]" : "text-gray-400"}`}>
                    {item.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-semibold leading-tight ${section === item.key ? "text-[#2d6a2d]" : "text-gray-700"}`}>
                      {item.label}
                    </p>
                    <p className="text-[10px] text-gray-400 mt-0.5 truncate">{item.desc}</p>
                  </div>
                  {section === item.key && <ChevronRight size={12} className="text-[#2d6a2d] flex-shrink-0" />}
                </button>
              ))}
            </nav>

            {/* Déconnexion */}
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <button onClick={() => { logout(); navigate("/login"); }}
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
                      <input type="text" value={prenom} onChange={e => setPrenom(e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Nom</label>
                      <input type="text" value={nom} onChange={e => setNom(e.target.value)} className={inputCls} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Sexe</label>
                      <select value={sexe} onChange={e => setSexe(e.target.value)} className={inputCls}>
                        <option value="">Non renseigné</option>
                        <option value="Homme">Homme</option>
                        <option value="Femme">Femme</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}><span className="flex items-center gap-1"><Phone size={11} /> Téléphone</span></label>
                      <input type="tel" value={telephone} onChange={e => setTelephone(e.target.value)}
                        placeholder="+229 00 00 00 00" className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}><span className="flex items-center gap-1"><Mail size={11} /> Adresse e-mail</span></label>
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                      placeholder="exemple@email.com" className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}><span className="flex items-center gap-1"><MapPin size={11} /> Adresse</span></label>
                    <input type="text" value={adresse} onChange={e => setAdresse(e.target.value)}
                      placeholder="Quartier, ville..." className={inputCls} />
                  </div>
                </div>
                <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                  {saved
                    ? <span className="flex items-center gap-1.5 text-xs text-green-700 font-medium"><CheckCircle size={13} /> Enregistré</span>
                    : saveError
                    ? <span className="flex items-center gap-1.5 text-xs text-red-500"><AlertTriangle size={13} /> {saveError}</span>
                    : <span />}
                  <button onClick={handleSaveInfos} disabled={saving}
                    className="flex items-center gap-2 bg-[#2d6a2d] hover:bg-[#245224] text-white font-semibold px-5 py-2 rounded-lg text-sm transition active:scale-95 disabled:opacity-60">
                    <Save size={14} /> {saving ? "Enregistrement..." : "Enregistrer"}
                  </button>
                </div>
              </div>
            )}

            {/* Sécurité */}
            {section === "securite" && (
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="px-6 py-5 border-b border-gray-100">
                  <h2 className="font-bold text-gray-900 text-base">Sécurité du compte</h2>
                  <p className="text-xs text-gray-400 mt-0.5">Modifiez votre mot de passe administrateur</p>
                </div>
                <div className="px-6 py-6 space-y-4 max-w-sm">
                  <div>
                    <label className={labelCls}>Mot de passe actuel</label>
                    <div className="relative">
                      <input type={showA ? "text" : "password"} value={ancienMdp}
                        onChange={e => setAncienMdp(e.target.value)}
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
                      <input type={showN ? "text" : "password"} value={nouveauMdp}
                        onChange={e => setNouveauMdp(e.target.value)}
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
                      <input type={showC ? "text" : "password"} value={confirmMdp}
                        onChange={e => setConfirmMdp(e.target.value)}
                        placeholder="••••••••"
                        className={`${inputCls} pr-10 ${mdpError ? "border-red-300" : mdpMatch ? "border-green-300" : ""}`} />
                      <button type="button" onClick={() => setShowC(v => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                        {showC ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                    {mdpConfirmError && <p className="text-xs text-red-500 mt-1">Les mots de passe ne correspondent pas.</p>}
                    {mdpMatch && <p className="text-xs text-green-600 mt-1 flex items-center gap-1"><CheckCircle size={11} /> Correspondance confirmée</p>}
                  </div>
                </div>
                <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                  {mdpSaved
                    ? <span className="flex items-center gap-1.5 text-xs text-green-700 font-medium"><CheckCircle size={13} /> Mot de passe mis à jour</span>
                    : mdpError
                    ? <span className="flex items-center gap-1.5 text-xs text-red-500"><AlertTriangle size={13} /> {mdpError}</span>
                    : <span />}
                  <button onClick={handleSaveMdp} disabled={!ancienMdp || !mdpMatch || mdpSaving}
                    className="flex items-center gap-2 bg-[#2d6a2d] hover:bg-[#245224] text-white font-semibold px-5 py-2 rounded-lg text-sm transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed">
                    <Save size={14} /> {mdpSaving ? "Mise à jour..." : "Mettre à jour"}
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ProfilAdmin;
