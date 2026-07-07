import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Eye, Pencil, Trash2, ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";
import TopBarSeller from "../../components/layouts/Seller/TopbarSeller";
import Footer from "../../components/layouts/Footer";
import api from "../../services/api";
import { DEFAULT_IMAGE } from "../../services/defaults";
import OffreDetailModal from "../../components/layouts/Seller/OffreDetailModal";

interface Offre {
  id: number;
  libelle: string;
  prixUnitaire: number;
  unite: string;
  qteDisponible: number;
  statut: string;
  image?: string;
  produit: { nom: string; categorie: { libelle: string } };
}

const ITEMS_PER_PAGE = 10;

const MesProduits: React.FC = () => {
  const navigate = useNavigate();
  const [offres, setOffres]           = useState<Offre[]>([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState("");
  const [categorie, setCategorie]     = useState("Toutes les catégories");
  const [catOpen, setCatOpen]         = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOffre, setSelectedOffre] = useState<Offre | null>(null);

  useEffect(() => {
    api.get("/offres/mes-offres")
      .then((res) => setOffres(res.data))
      .catch(() => setOffres([]))
      .finally(() => setLoading(false));
  }, []);

  const categories = ["Toutes les catégories", ...Array.from(new Set(offres.map((o) => o.produit.categorie.libelle)))];

  const filtered = offres.filter((o) => {
    const matchSearch = o.libelle.toLowerCase().includes(search.toLowerCase()) ||
                        o.produit.nom.toLowerCase().includes(search.toLowerCase());
    const matchCat    = categorie === "Toutes les catégories" || o.produit.categorie.libelle === categorie;
    return matchSearch && matchCat;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated  = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handleDelete = async (id: number) => {
    if (!confirm("Supprimer cette offre ?")) return;
    try {
      await api.delete(`/offres/${id}`);
      setOffres((prev) => prev.filter((o) => o.id !== id));
    } catch {
      alert("Erreur lors de la suppression.");
    }
  };

  return (
    <div className="flex flex-col min-h-screen font-sans bg-white">
      <TopBarSeller />

      <main className="flex-grow px-4 sm:px-6 md:px-10 lg:px-16 py-6 md:py-8">

        {/* Titre + bouton */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-extrabold text-[#2d6a2d]">Mes Produits</h1>
            <p className="text-sm text-gray-400 mt-1 leading-relaxed max-w-md">
              Gérez vos produits, stocks et informations.<br />
              Mettez régulièrement à jour votre stock pour une meilleure visibilité.
            </p>
          </div>
          <button
            onClick={() => navigate("/seller/produits/nouveau")}
            className="flex items-center gap-2 bg-[#2d6a2d] hover:bg-[#245224] text-white font-semibold px-5 py-2.5 rounded-lg text-sm transition flex-shrink-0"
          >
            <Plus size={15} /> Ajouter un produit
          </button>
        </div>

        {/* Tableau */}
        <div className="border border-gray-200 rounded-xl overflow-hidden">

          {/* Barre */}
          <div className="flex items-center justify-between px-5 py-4 bg-white gap-4 flex-wrap">
            <span className="text-sm font-bold text-[#2d6a2d] underline underline-offset-2">
              Liste de vos produits
            </span>
            <div className="flex items-center gap-3 flex-1 justify-end flex-wrap">
              <div className="flex items-center border border-gray-200 rounded-lg px-3 py-2 gap-2 bg-[#F1F9F1] w-56">
                <input type="text" placeholder="Rechercher un produit ..."
                  value={search} onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                  className="flex-1 text-xs outline-none bg-transparent text-gray-600 placeholder-gray-400" />
                <Search size={13} className="text-gray-400 flex-shrink-0" />
              </div>
              <div className="relative">
                <button onClick={() => setCatOpen((v) => !v)}
                  className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-600 bg-[#F1F9F1] hover:bg-gray-100 transition whitespace-nowrap">
                  {categorie}
                  <ChevronDown size={12} className={`text-gray-400 transition-transform ${catOpen ? "rotate-180" : ""}`} />
                </button>
                {catOpen && (
                  <div className="absolute right-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-20 overflow-hidden">
                    {categories.map((c) => (
                      <button key={c} onClick={() => { setCategorie(c); setCatOpen(false); setCurrentPage(1); }}
                        className={`w-full text-left px-4 py-2.5 text-xs transition hover:bg-[#F1F9F1] ${categorie === c ? "font-bold text-[#2d6a2d] bg-[#F1F9F1]" : "text-gray-600"}`}>
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Header — masqué sur mobile */}
          <div className="hidden md:grid grid-cols-[2.5fr_1fr_1fr_0.6fr_0.8fr_1fr] gap-4 px-5 py-3 bg-[#F1F9F1] border-y border-gray-200 text-xs text-gray-500 font-medium italic">
            <span>Produits</span>
            <span>Prix unitaire</span>
            <span>Qte Disponible</span>
            <span>Unité</span>
            <span>Statut</span>
            <span className="text-right">Actions</span>
          </div>

          {/* Lignes */}
          <div className="divide-y divide-gray-100">
            {loading ? (
              [1,2,3,4,5].map(i => <div key={i} className="h-14 bg-gray-50 animate-pulse mx-5 my-2 rounded" />)
            ) : paginated.length === 0 ? (
              <div className="py-16 text-center text-gray-400 text-sm">
                {offres.length === 0 ? "Vous n'avez pas encore de produits." : "Aucun produit trouvé."}
              </div>
            ) : paginated.map((offre) => (
              <div key={offre.id} className="hover:bg-[#F1F9F1] transition cursor-pointer" onClick={() => setSelectedOffre(offre)}>
                {/* Vue mobile — card */}
                <div className="md:hidden flex items-center gap-3 px-4 py-3.5">
                  <img src={offre.image ?? DEFAULT_IMAGE} alt={offre.libelle} className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-[#2d6a2d] truncate">{offre.libelle}</p>
                    <p className="text-xs text-gray-400">{offre.prixUnitaire} FCFA · {offre.qteDisponible} {offre.unite}</p>
                    <span className={`inline-block mt-1 text-xs font-semibold px-2 py-0.5 rounded-full ${
                      offre.statut === "disponible" ? "bg-[#F1F9F1] text-[#2d6a2d] border border-[#b6ddb6]" : "bg-gray-100 text-gray-400 border border-gray-200"
                    }`}>{offre.statut === "disponible" ? "Actif" : "Inactif"}</span>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button className="text-orange-400 hover:opacity-70 transition" onClick={() => navigate(`/seller/produits/${offre.id}/modifier`)}><Pencil size={15} /></button>
                    <button className="text-red-400 hover:opacity-70 transition" onClick={() => handleDelete(offre.id)}><Trash2 size={15} /></button>
                  </div>
                </div>
                {/* Vue desktop — grille */}
                <div className="hidden md:grid grid-cols-[2.5fr_1fr_1fr_0.6fr_0.8fr_1fr] gap-4 px-5 py-3.5 items-center">
                  <div className="flex items-center gap-3 min-w-0">
                    <img src={offre.image ?? DEFAULT_IMAGE} alt={offre.libelle} className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="font-bold text-[#2d6a2d] text-sm truncate">{offre.libelle}</p>
                      <p className="text-xs text-gray-400 truncate">{offre.produit.nom}</p>
                    </div>
                  </div>
                  <span className="text-sm text-gray-600">{offre.prixUnitaire} FCFA / {offre.unite}</span>
                  <span className="text-sm text-gray-600">{offre.qteDisponible.toLocaleString()} {offre.unite}</span>
                  <span className="text-sm text-gray-600">{offre.unite}</span>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full w-fit ${
                    offre.statut === "disponible" ? "bg-[#F1F9F1] text-[#2d6a2d] border border-[#b6ddb6]" : "bg-gray-100 text-gray-400 border border-gray-200"
                  }`}>{offre.statut === "disponible" ? "Actif" : "Inactif"}</span>
                  <div className="flex items-center gap-3 justify-end" onClick={(e) => e.stopPropagation()}>
                    <button className="text-[#2d6a2d] hover:opacity-70 transition" title="Voir" onClick={() => setSelectedOffre(offre)}><Eye size={16} /></button>
                    <button className="text-orange-400 hover:opacity-70 transition" onClick={() => navigate(`/seller/produits/${offre.id}/modifier`)} title="Modifier"><Pencil size={16} /></button>
                    <button className="text-red-400 hover:opacity-70 transition" onClick={() => handleDelete(offre.id)} title="Supprimer"><Trash2 size={16} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex justify-center items-center gap-1.5 py-5 border-t border-gray-100">
            <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="flex items-center gap-1 text-xs text-gray-500 hover:text-[#2d6a2d] transition px-2 py-1">
              <ChevronLeft size={13} /> Back
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button key={p} onClick={() => setCurrentPage(p)}
                className={`w-7 h-7 rounded-full text-xs font-medium transition ${p === currentPage ? "bg-[#2d6a2d] text-white" : "text-gray-500 hover:bg-gray-100"}`}>
                {p}
              </button>
            ))}
            <button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="flex items-center gap-1 text-xs text-gray-500 hover:text-[#2d6a2d] transition px-2 py-1">
              Next <ChevronRight size={13} />
            </button>
          </div>
        </div>
      </main>

      <section className="py-10 px-4 sm:px-8 md:px-20 bg-white text-center border-t border-gray-100">
        <blockquote className="text-2xl md:text-3xl font-extrabold text-gray-900 max-w-3xl mx-auto leading-snug mb-8">
          "Une seule plateforme pour faciliter l'achat, la vente et les échanges dans le secteur agricole."
        </blockquote>
        <button onClick={() => navigate("/marketplace")}
          className="px-6 py-2.5 border-2 border-gray-900 text-gray-900 font-semibold text-sm rounded-md hover:bg-gray-900 hover:text-white transition">
          VISITER LA MARKETPLACE
        </button>
      </section>

      <Footer />

      <OffreDetailModal
        offre={selectedOffre}
        onClose={() => setSelectedOffre(null)}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default MesProduits;
