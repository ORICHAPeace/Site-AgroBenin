import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ChevronLeft, ChevronRight, MapPin, ChevronDown } from "lucide-react";
import TopBarSeller from "../../components/layouts/Seller/TopbarSeller";
import Footer from "../../components/layouts/Footer";
import api from "../../services/api";

interface CommandeSeller {
  id: number;
  statut: "en_attente" | "validee" | "rejetee" | "annulee" | "payee";
  montant: number;
  adresseLivraison: string;
  createdAt: string;
  acheteur: { utilisateur: { nom: string; prenom: string; adresse?: string } };
  lignes: {
    qte: number;
    offre: { libelle: string; image?: string };
  }[];
}

const FILTRES = ["Toute les commandes", "En attente", "Validées", "Payées", "Annulées", "Rejetées"];

const MesCommandesSeller: React.FC = () => {
  const navigate    = useNavigate();
  const [commandes, setCommandes]     = useState<CommandeSeller[]>([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState("");
  const [filtre, setFiltre]           = useState("Toute les commandes");
  const [filtreOpen, setFiltreOpen]   = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const ITEMS_PER_PAGE = 10;

  useEffect(() => {
    api.get("/commandes/vendeur/liste")
      .then((res) => setCommandes(res.data))
      .catch(() => setCommandes([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = commandes.filter((c) => {
    const client = `${c.acheteur.utilisateur.prenom} ${c.acheteur.utilisateur.nom}`.toLowerCase();
    const matchSearch = client.includes(search.toLowerCase()) ||
                        String(c.id).includes(search);
    const matchFiltre =
      filtre === "Toute les commandes" ||
      (filtre === "En attente"  && c.statut === "en_attente") ||
      (filtre === "Validées"    && c.statut === "validee") ||
      (filtre === "Payées"      && c.statut === "payee") ||
      (filtre === "Annulées"    && c.statut === "annulee") ||
      (filtre === "Rejetées"    && c.statut === "rejetee");
    return matchSearch && matchFiltre;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated  = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const MAX_PHOTOS = 2;

  return (
    <div className="flex flex-col min-h-screen font-sans bg-white">
      <TopBarSeller />

      <main className="flex-grow px-4 sm:px-6 md:px-10 lg:px-16 py-6 md:py-8">

        {/* En-tête */}
        <div className="mb-8">
          <h1 className="text-2xl font-extrabold text-[#2d6a2d]">Mes Commandes</h1>
          <p className="text-sm text-gray-400 mt-1 leading-relaxed">
            Gérez vos commandes et répondez rapidement aux demandes des acheteurs.<br />
            Validez ou refusez en fonction de votre stock disponible.
          </p>
        </div>

        {/* Tableau */}
        <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">

          {/* Barre */}
          <div className="flex items-center justify-between px-5 py-4 bg-white gap-4 flex-wrap">
            <button className="text-sm font-bold text-[#2d6a2d] underline underline-offset-2 hover:text-[#245224] transition whitespace-nowrap">
              Liste de vos commandes
            </button>
            <div className="flex items-center gap-3 flex-1 justify-end flex-wrap">
              <div className="flex items-center border border-gray-200 rounded-lg px-3 py-2 gap-2 bg-[#F1F9F1] w-56">
                <input
                  type="text"
                  placeholder="Rechercher une commande ..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="flex-1 text-xs outline-none bg-transparent text-gray-600 placeholder-gray-400"
                />
                <Search size={13} className="text-gray-400 flex-shrink-0" />
              </div>
              {/* Dropdown custom */}
              <div className="relative">
                <button
                  onClick={() => setFiltreOpen((v) => !v)}
                  className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-600 bg-[#F1F9F1] hover:bg-gray-100 transition whitespace-nowrap"
                >
                  {filtre}
                  <ChevronDown size={12} className={`text-gray-400 transition-transform ${filtreOpen ? "rotate-180" : ""}`} />
                </button>
                {filtreOpen && (
                  <div className="absolute right-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-20 overflow-hidden">
                    {FILTRES.map((f) => (
                      <button
                        key={f}
                        onClick={() => { setFiltre(f); setFiltreOpen(false); }}
                        className={`w-full text-left px-4 py-2.5 text-xs transition hover:bg-[#F1F9F1] ${
                          filtre === f ? "font-bold text-[#2d6a2d] bg-[#F1F9F1]" : "text-gray-600"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Header tableau — masqué sur mobile */}
          <div className="hidden md:grid grid-cols-[1.5fr_1.5fr_1fr_1.5fr_1fr_1fr_auto] gap-4 px-5 py-3 bg-[#F1F9F1] border-y border-gray-200 text-xs text-gray-500 font-medium italic">
            <span>Référence</span>
            <span>Adresse de Livraison</span>
            <span>Date</span>
            <span>Produits</span>
            <span>Montant</span>
            <span>Statut</span>
            <span />
          </div>

          {/* Lignes */}
          <div className="divide-y divide-gray-50">
            {loading ? (
              [1,2,3].map(i => <div key={i} className="h-14 bg-gray-50 animate-pulse mx-5 my-2 rounded" />)
            ) : filtered.length === 0 ? (
              <div className="py-16 text-center text-gray-400 text-sm">Aucune commande trouvée.</div>
            ) : paginated.map((cmd) => {
              const photos = cmd.lignes.map(l => l.offre.image).filter(Boolean) as string[];
              const extra  = photos.length - MAX_PHOTOS;
              const client = `${cmd.acheteur.utilisateur.prenom} ${cmd.acheteur.utilisateur.nom}`;
              const ville  = cmd.acheteur.utilisateur.adresse ?? cmd.adresseLivraison.split(",")[0];
              const date   = new Date(cmd.createdAt).toLocaleDateString("fr-FR");
              const heure  = new Date(cmd.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
              const ref    = `CMD-${String(cmd.id).padStart(6, "0")}`;

              const statutCfg: Record<string, { label: string; dot: string; color: string; bg: string }> = {
                en_attente: { label: "En attente", dot: "bg-amber-400",  color: "text-amber-700",  bg: "bg-amber-50"   },
                validee:    { label: "Validée",    dot: "bg-blue-400",   color: "text-blue-700",   bg: "bg-blue-50"    },
                rejetee:    { label: "Rejetée",    dot: "bg-red-400",    color: "text-red-700",    bg: "bg-red-50"     },
                annulee:    { label: "Annulée",    dot: "bg-gray-400",   color: "text-gray-500",   bg: "bg-gray-100"   },
                payee:      { label: "Payée",      dot: "bg-green-500",  color: "text-[#2d6a2d]",  bg: "bg-[#F1F9F1]" },
              };
              const cfg = statutCfg[cmd.statut] ?? statutCfg.en_attente;

              return (
                <div key={cmd.id} onClick={() => navigate(`/seller/commandes/${cmd.id}`)}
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
                      <p className="text-xs text-gray-500 mt-0.5">{client} · {ville}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{date} · <span className="font-semibold text-gray-700">{cmd.montant.toLocaleString()} F</span></p>
                    </div>
                  </div>
                  {/* Vue desktop — grille */}
                  <div className="hidden md:grid grid-cols-[1.5fr_1.5fr_1fr_1.5fr_1fr_1fr_auto] gap-4 px-5 py-4 items-center">
                    <div>
                      <p className="font-bold text-sm text-gray-800">{ref}</p>
                      <p className="text-xs text-gray-400">{cmd.lignes.length} article{cmd.lignes.length > 1 ? "s" : ""}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-gray-700">{client}</p>
                      <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                        <MapPin size={11} className="text-[#2d6a2d]" /> {ville}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">{date}</p>
                      <p className="text-xs text-gray-400">{heure}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      {photos.slice(0, MAX_PHOTOS).map((img, idx) => (
                        <img key={idx} src={img} alt="" className="w-9 h-9 rounded-lg object-cover border border-white shadow-sm" />
                      ))}
                      {extra > 0 && (
                        <div className="w-9 h-9 rounded-lg bg-gray-100 border border-white shadow-sm flex items-center justify-center text-xs font-bold text-gray-500">
                          +{extra}
                        </div>
                      )}
                    </div>
                    <span className="font-semibold text-sm text-gray-800">{cmd.montant.toLocaleString()} F</span>
                    <span className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full w-fit ${cfg.bg} ${cfg.color}`}>
                      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.dot}`} />{cfg.label}
                    </span>
                    <ChevronRight size={14} className="text-gray-200 group-hover:text-[#2d6a2d] transition-colors" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="flex justify-center items-center gap-2 py-6 border-t border-gray-100">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="flex items-center gap-1 text-sm text-gray-500 hover:text-[#2d6a2d] transition px-2"
            >
              <ChevronLeft size={15} /> Back
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setCurrentPage(p)}
                className={`w-8 h-8 rounded-full text-sm font-medium transition ${
                  p === currentPage ? "bg-[#2d6a2d] text-white" : "text-gray-500 hover:bg-gray-100"
                }`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="flex items-center gap-1 text-sm text-gray-500 hover:text-[#2d6a2d] transition px-2"
            >
              Next <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </main>

      {/* CTA */}
      <section className="py-10 px-4 sm:px-8 md:px-20 bg-white text-center border-t border-gray-100">
        <blockquote className="text-2xl md:text-3xl font-extrabold text-gray-900 max-w-3xl mx-auto leading-snug mb-8">
          "Une seule plateforme pour faciliter l'achat, la vente et les échanges dans le secteur agricole."
        </blockquote>
        <button
          onClick={() => navigate("/marketplace")}
          className="px-6 py-2.5 border-2 border-gray-900 text-gray-900 font-semibold text-sm rounded-md hover:bg-gray-900 hover:text-white transition"
        >
          VISITER LA MARKETPLACE
        </button>
      </section>

      <Footer />
    </div>
  );
};

export default MesCommandesSeller;