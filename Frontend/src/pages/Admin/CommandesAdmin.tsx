import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search, ChevronLeft, ChevronRight, ChevronDown,
  MapPin, X, Package,
} from "lucide-react";
import TopbarAdmin from "../../components/layouts/admin/TopbarAdmin";
import Footer      from "../../components/layouts/Footer";
import api         from "../../services/api";
import { DEFAULT_IMAGE } from "../../services/defaults";

// ── Types ─────────────────────────────────────────────────────
type StatutCommande = "en_attente" | "validee" | "rejetee" | "annulee" | "payee";

interface CommandeAdmin {
  id: number;
  statut: StatutCommande;
  montant: number;
  fraisLivraison: number;
  adresseLivraison: string;
  createdAt: string;
  acheteur: {
    utilisateur: { nom: string; prenom: string; telephone: string; adresse?: string };
  };
  lignes: {
    id: number;
    qte: number;
    prixUnitaire: number;
    offre: {
      libelle: string;
      unite: string;
      image?: string;
      produit: { nom: string };
      producteur: { utilisateur: { nom: string; prenom: string } };
    };
  }[];
}

// ── Config statuts ─────────────────────────────────────────────
const statutConfig: Record<StatutCommande, { label: string; dot: string; color: string; bg: string }> = {
  en_attente: { label: "En attente", dot: "bg-amber-400",  color: "text-amber-700",  bg: "bg-amber-50"   },
  validee:    { label: "Validée",    dot: "bg-blue-400",   color: "text-blue-700",   bg: "bg-blue-50"    },
  rejetee:    { label: "Rejetée",    dot: "bg-red-400",    color: "text-red-700",    bg: "bg-red-50"     },
  annulee:    { label: "Annulée",    dot: "bg-gray-400",   color: "text-gray-500",   bg: "bg-gray-100"   },
  payee:      { label: "Payée",      dot: "bg-green-500",  color: "text-[#2d6a2d]",  bg: "bg-[#F1F9F1]" },
};

const FILTRES = [
  "Toutes les commandes",
  "En attente",
  "Validées",
  "Payées",
  "Rejetées",
  "Annulées",
];

const ITEMS_PER_PAGE = 10;
const MAX_PHOTOS     = 2;

// ── Modale détail ──────────────────────────────────────────────
const DetailModal: React.FC<{
  cmd: CommandeAdmin;
  onClose: () => void;
}> = ({ cmd, onClose }) => {
  const ref = `CMD-${String(cmd.id).padStart(6, "0")}`;
  const cfg = statutConfig[cmd.statut] ?? statutConfig.en_attente;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="font-extrabold text-gray-900">{ref}</h2>
            <span className={`flex items-center gap-1.5 text-xs font-semibold mt-1 w-fit px-2.5 py-0.5 rounded-full ${cfg.bg} ${cfg.color}`}>
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.dot}`} />
              {cfg.label}
            </span>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition">
            <X size={20} />
          </button>
        </div>

        {/* Corps */}
        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">

          {/* Infos */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Acheteur",          value: `${cmd.acheteur.utilisateur.prenom} ${cmd.acheteur.utilisateur.nom}` },
              { label: "Téléphone",         value: cmd.acheteur.utilisateur.telephone },
              { label: "Adresse livraison", value: cmd.adresseLivraison },
              { label: "Date",              value: new Date(cmd.createdAt).toLocaleDateString("fr-FR") },
              { label: "Montant",           value: `${cmd.montant.toLocaleString()} FCFA` },
              { label: "Frais livraison",   value: cmd.fraisLivraison > 0 ? `${cmd.fraisLivraison.toLocaleString()} FCFA` : "À définir" },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-50 rounded-lg px-3 py-2.5">
                <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wide">{label}</p>
                <p className="text-sm font-semibold text-gray-800 mt-0.5">{value}</p>
              </div>
            ))}
          </div>

          {/* Articles */}
          <div>
            <p className="text-xs text-gray-400 font-medium mb-2 uppercase tracking-wide">Articles ({cmd.lignes.length})</p>
            <div className="border border-gray-100 rounded-xl overflow-hidden divide-y divide-gray-50">
              {/* Header */}
              <div className="grid grid-cols-[2fr_1fr_1fr] gap-3 px-4 py-2 bg-[#F1F9F1] text-xs text-gray-500 font-medium italic">
                <span>Produit</span><span>Qté</span><span className="text-right">Sous-total</span>
              </div>
              {cmd.lignes.map(l => (
                <div key={l.id} className="grid grid-cols-[2fr_1fr_1fr] gap-3 px-4 py-3 items-center">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={l.offre.image ?? DEFAULT_IMAGE}
                      alt={l.offre.libelle}
                      className="w-8 h-8 rounded-lg object-cover flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-xs text-gray-800 truncate">{l.offre.libelle}</p>
                      <p className="text-[10px] text-gray-400">{l.prixUnitaire.toLocaleString()} F/{l.offre.unite}</p>
                    </div>
                  </div>
                  <span className="text-sm text-gray-600">{l.qte} {l.offre.unite}</span>
                  <span className="text-sm font-bold text-gray-800 text-right">
                    {(l.qte * l.prixUnitaire).toLocaleString()} F
                  </span>
                </div>
              ))}
              {/* Total */}
              <div className="grid grid-cols-[2fr_1fr_1fr] gap-3 px-4 py-3 bg-[#F1F9F1]">
                <span className="text-xs font-bold text-gray-700 col-span-2">Total</span>
                <span className="text-sm font-extrabold text-[#2d6a2d] text-right">
                  {cmd.montant.toLocaleString()} F
                </span>
              </div>
            </div>
          </div>

          {/* Vendeur(s) */}
          {cmd.lignes.length > 0 && (
            <div>
              <p className="text-xs text-gray-400 font-medium mb-2 uppercase tracking-wide">Vendeur(s)</p>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set(cmd.lignes.map(l =>
                  `${l.offre.producteur.utilisateur.prenom} ${l.offre.producteur.utilisateur.nom}`
                ))).map(nom => (
                  <span key={nom} className="text-xs bg-[#F1F9F1] text-[#2d6a2d] border border-[#b6ddb6] px-2.5 py-1 rounded-full font-semibold">
                    {nom}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-gray-100">
          <button onClick={onClose}
            className="w-full py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-lg hover:bg-gray-50 transition">
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Page principale ────────────────────────────────────────────
const CommandesAdmin: React.FC = () => {
  const navigate = useNavigate();
  const [commandes, setCommandes]     = useState<CommandeAdmin[]>([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState("");
  const [filtre, setFiltre]           = useState("Toutes les commandes");
  const [filtreOpen, setFiltreOpen]   = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [detail, setDetail]           = useState<CommandeAdmin | null>(null);

  useEffect(() => {
    api.get("/admin/commandes")
      .then(res => setCommandes(res.data))
      .catch(() => setCommandes([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = commandes.filter(c => {
    const client     = `${c.acheteur.utilisateur.prenom} ${c.acheteur.utilisateur.nom}`.toLowerCase();
    const ref        = `CMD-${String(c.id).padStart(6, "0")}`.toLowerCase();
    const vendeur    = c.lignes[0]?.offre.producteur.utilisateur;
    const vendeurStr = vendeur ? `${vendeur.prenom} ${vendeur.nom}`.toLowerCase() : "";
    const matchSearch = client.includes(search.toLowerCase()) ||
                        ref.includes(search.toLowerCase()) ||
                        vendeurStr.includes(search.toLowerCase());
    const matchFiltre =
      filtre === "Toutes les commandes" ? true :
      filtre === "En attente"  ? c.statut === "en_attente" :
      filtre === "Validées"    ? c.statut === "validee" :
      filtre === "Payées"      ? c.statut === "payee" :
      filtre === "Rejetées"    ? c.statut === "rejetee" :
      filtre === "Annulées"    ? c.statut === "annulee" :
      true;
    return matchSearch && matchFiltre;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated  = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const countFiltre = (f: string) => {
    if (f === "Toutes les commandes") return commandes.length;
    if (f === "En attente") return commandes.filter(c => c.statut === "en_attente").length;
    if (f === "Validées")   return commandes.filter(c => c.statut === "validee").length;
    if (f === "Payées")     return commandes.filter(c => c.statut === "payee").length;
    if (f === "Rejetées")   return commandes.filter(c => c.statut === "rejetee").length;
    if (f === "Annulées")   return commandes.filter(c => c.statut === "annulee").length;
    return 0;
  };

  return (
    <div className="flex flex-col min-h-screen font-sans bg-white">
      <TopbarAdmin />

      <main className="flex-grow px-4 sm:px-6 md:px-10 lg:px-16 py-6 md:py-8">

        {/* En-tête */}
        <div className="mb-8">
          <h1 className="text-2xl font-extrabold text-[#2d6a2d]">Commandes</h1>
          <p className="text-sm text-gray-400 mt-1 leading-relaxed">
            Supervisez toutes les transactions de la plateforme.<br />
            Cliquez sur une ligne pour voir le détail de la commande.
          </p>
        </div>

        {/* Tableau */}
        <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">

          {/* Barre outils */}
          <div className="flex items-center justify-between px-5 py-4 bg-white gap-4 flex-wrap">
            <span className="text-sm font-bold text-[#2d6a2d] underline underline-offset-2">
              Liste des commandes
            </span>
            <div className="flex items-center gap-3 flex-1 justify-end flex-wrap">
              {/* Recherche */}
              <div className="flex items-center border border-gray-200 rounded-lg px-3 py-2 gap-2 bg-[#F1F9F1] w-56">
                <input type="text" placeholder="Référence, acheteur, vendeur..."
                  value={search}
                  onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
                  className="flex-1 text-xs outline-none bg-transparent text-gray-600 placeholder-gray-400" />
                <Search size={13} className="text-gray-400 flex-shrink-0" />
              </div>
              {/* Filtre dropdown */}
              <div className="relative">
                <button onClick={() => setFiltreOpen(v => !v)}
                  className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-600 bg-[#F1F9F1] hover:bg-gray-100 transition whitespace-nowrap">
                  {filtre}
                  <span className="text-[10px] font-bold text-gray-400">({countFiltre(filtre)})</span>
                  <ChevronDown size={12} className={`text-gray-400 transition-transform ${filtreOpen ? "rotate-180" : ""}`} />
                </button>
                {filtreOpen && (
                  <div className="absolute right-0 mt-1 w-52 bg-white border border-gray-200 rounded-lg shadow-lg z-20 overflow-hidden">
                    {FILTRES.map(f => (
                      <button key={f} onClick={() => { setFiltre(f); setFiltreOpen(false); setCurrentPage(1); }}
                        className={`w-full text-left px-4 py-2.5 text-xs transition hover:bg-[#F1F9F1] flex items-center justify-between ${
                          filtre === f ? "font-bold text-[#2d6a2d] bg-[#F1F9F1]" : "text-gray-600"
                        }`}>
                        {f}
                        <span className="text-[10px] text-gray-400 font-semibold">{countFiltre(f)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Header tableau — masqué sur mobile */}
          <div className="hidden md:grid grid-cols-[1.5fr_1.5fr_1.5fr_1fr_1.5fr_1fr_1fr] gap-4 px-5 py-3 bg-[#F1F9F1] border-y border-gray-200 text-xs text-gray-500 font-medium italic">
            <span>Référence</span>
            <span>Acheteur</span>
            <span>Vendeur</span>
            <span>Date</span>
            <span>Produits</span>
            <span>Montant</span>
            <span>Statut</span>
          </div>

          {/* Lignes */}
          <div className="divide-y divide-gray-50">
            {loading ? (
              [1,2,3,4,5].map(i => (
                <div key={i} className="h-14 bg-gray-50 animate-pulse mx-5 my-2 rounded" />
              ))
            ) : paginated.length === 0 ? (
              <div className="py-16 text-center text-gray-400 text-sm">Aucune commande trouvée.</div>
            ) : paginated.map(cmd => {
              const ref        = `CMD-${String(cmd.id).padStart(6, "0")}`;
              const acheteur   = `${cmd.acheteur.utilisateur.prenom} ${cmd.acheteur.utilisateur.nom}`;
              const vendeur    = cmd.lignes[0]?.offre.producteur.utilisateur;
              const vendeurNom = vendeur ? `${vendeur.prenom} ${vendeur.nom}` : "—";
              const cfg        = statutConfig[cmd.statut] ?? statutConfig.en_attente;
              const photos     = cmd.lignes.map(l => l.offre.image).filter(Boolean) as string[];
              const extra      = photos.length - MAX_PHOTOS;

              return (
                <div key={cmd.id} onClick={() => setDetail(cmd)}
                  className="cursor-pointer hover:bg-[#F1F9F1] transition group">
                  {/* Vue mobile — card */}
                  <div className="md:hidden flex items-start gap-3 px-4 py-4">
                    <div className="flex gap-1 flex-shrink-0">
                      {photos.slice(0, 2).map((img, idx) => (
                        <img key={idx} src={img} alt="" className="w-10 h-10 rounded-lg object-cover" />
                      ))}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-sm text-gray-800">{ref}</p>
                        <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.color}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />{cfg.label}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{acheteur} → {vendeurNom}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{new Date(cmd.createdAt).toLocaleDateString("fr-FR")} · <span className="font-semibold text-gray-700">{cmd.montant.toLocaleString()} F</span></p>
                    </div>
                  </div>
                  {/* Vue desktop — grille */}
                  <div className="hidden md:grid grid-cols-[1.5fr_1.5fr_1.5fr_1fr_1.5fr_1fr_1fr] gap-4 px-5 py-4 items-center">
                    <div>
                      <p className="font-bold text-sm text-gray-800">{ref}</p>
                      <p className="text-xs text-gray-400">{cmd.lignes.length} article{cmd.lignes.length > 1 ? "s" : ""}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-gray-700">{acheteur}</p>
                      <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                        <MapPin size={10} className="text-[#2d6a2d]" />{cmd.adresseLivraison.split(",")[0]}
                      </p>
                    </div>
                    <span className="text-sm text-gray-600 truncate">{vendeurNom}</span>
                    <div>
                      <p className="text-sm text-gray-600">{new Date(cmd.createdAt).toLocaleDateString("fr-FR")}</p>
                      <p className="text-xs text-gray-400">{new Date(cmd.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      {photos.length === 0 ? (
                        <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center"><Package size={13} className="text-gray-300" /></div>
                      ) : (
                        <>
                          {photos.slice(0, MAX_PHOTOS).map((img, idx) => (
                            <img key={idx} src={img} alt="" className="w-9 h-9 rounded-lg object-cover border border-white shadow-sm" />
                          ))}
                          {extra > 0 && (
                            <div className="w-9 h-9 rounded-lg bg-gray-100 border border-white shadow-sm flex items-center justify-center text-xs font-bold text-gray-500">+{extra}</div>
                          )}
                        </>
                      )}
                    </div>
                    <span className="font-semibold text-sm text-gray-800">{cmd.montant.toLocaleString()} F</span>
                    <span className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full w-fit ${cfg.bg} ${cfg.color}`}>
                      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.dot}`} />{cfg.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="flex justify-center items-center gap-2 py-6 border-t border-gray-100">
            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              className="flex items-center gap-1 text-sm text-gray-500 hover:text-[#2d6a2d] transition px-2">
              <ChevronLeft size={15} /> Back
            </button>
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map(p => (
              <button key={p} onClick={() => setCurrentPage(p)}
                className={`w-8 h-8 rounded-full text-sm font-medium transition ${
                  p === currentPage ? "bg-[#2d6a2d] text-white" : "text-gray-500 hover:bg-gray-100"
                }`}>
                {p}
              </button>
            ))}
            <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              className="flex items-center gap-1 text-sm text-gray-500 hover:text-[#2d6a2d] transition px-2">
              Next <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </main>

      {/* CTA bas de page */}
      <section className="py-16 px-10 bg-white text-center border-t border-gray-100">
        <blockquote className="text-2xl md:text-3xl font-extrabold text-gray-900 max-w-3xl mx-auto leading-snug mb-8">
          "Une seule plateforme pour faciliter l'achat, la vente et les échanges dans le secteur agricole."
        </blockquote>
        <button onClick={() => navigate("/marketplace")}
          className="px-6 py-2.5 border-2 border-gray-900 text-gray-900 font-semibold text-sm rounded-md hover:bg-gray-900 hover:text-white transition">
          VISITER LA MARKETPLACE
        </button>
      </section>

      <Footer />

      {/* Modale détail */}
      {detail && (
        <DetailModal cmd={detail} onClose={() => setDetail(null)} />
      )}
    </div>
  );
};

export default CommandesAdmin;
