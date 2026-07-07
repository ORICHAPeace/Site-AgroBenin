import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search, ChevronLeft, ChevronRight, ChevronDown,
  Plus, Pencil, Trash2, Eye, X, Save, AlertTriangle,
} from "lucide-react";
import TopbarAdmin from "../../components/layouts/admin/TopbarAdmin";
import Footer      from "../../components/layouts/Footer";
import api         from "../../services/api";

// ── Types ─────────────────────────────────────────────────────
interface Categorie { id: number; libelle: string }

interface Produit {
  id: number;
  nom: string;
  description?: string;
  categorieId: number;
  categorie: { id: number; libelle: string };
  offres: { id: number; statut: string }[];
}

interface OffreProduit {
  id: number;
  libelle: string;
  prixUnitaire: number;
  qteDisponible: number;
  unite: string;
  statut: string;
  image?: string;
  producteur: { utilisateur: { nom: string; prenom: string } };
}

// ── Modale confirmation suppression ───────────────────────────
const ConfirmDelete: React.FC<{
  nom: string;
  nbOffres: number;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ nom, nbOffres, loading, onConfirm, onCancel }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 flex flex-col gap-5" onClick={e => e.stopPropagation()}>
      <div className="flex items-center gap-3">
        <AlertTriangle size={22} className="text-red-400 flex-shrink-0" />
        <h2 className="font-extrabold text-gray-900 text-base">Supprimer le produit</h2>
      </div>
      {nbOffres > 0 ? (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-700">
          <p className="font-semibold mb-1">Suppression impossible</p>
          <p className="text-xs">Le produit <strong>{nom}</strong> a {nbOffres} offre{nbOffres > 1 ? "s" : ""} associée{nbOffres > 1 ? "s" : ""}. Supprimez d'abord les offres.</p>
        </div>
      ) : (
        <p className="text-sm text-gray-500">
          Supprimer définitivement <strong>{nom}</strong> ? Cette action est irréversible.
        </p>
      )}
      <div className="flex gap-3">
        <button onClick={onCancel} className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-lg hover:bg-gray-50 transition">
          {nbOffres > 0 ? "Fermer" : "Annuler"}
        </button>
        {nbOffres === 0 && (
          <button onClick={onConfirm} disabled={loading}
            className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-lg transition active:scale-95 disabled:opacity-50">
            {loading ? "Suppression..." : "Oui, supprimer"}
          </button>
        )}
      </div>
    </div>
  </div>
);

// ── Modale formulaire (ajout / modification) ──────────────────
const ProduitModal: React.FC<{
  produit: Produit | null;
  categories: Categorie[];
  loading: boolean;
  onSave: (data: { nom: string; description: string; categorieId: number }) => void;
  onClose: () => void;
}> = ({ produit, categories, loading, onSave, onClose }) => {
  const [nom, setNom]               = useState(produit?.nom ?? "");
  const [description, setDescription] = useState(produit?.description ?? "");
  const [categorieId, setCategorieId] = useState<number>(produit?.categorieId ?? 0);
  const [err, setErr]               = useState("");

  const handleSave = () => {
    if (!nom.trim())       { setErr("Le nom est requis."); return; }
    if (!categorieId)      { setErr("Choisissez une catégorie."); return; }
    setErr("");
    onSave({ nom: nom.trim(), description: description.trim(), categorieId });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 flex flex-col gap-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold text-gray-900">{produit ? "Modifier le produit" : "Nouveau produit"}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition"><X size={20} /></button>
        </div>

        <div>
          <label className="text-xs text-gray-400 block mb-1.5">Nom du produit <span className="text-red-400">*</span></label>
          <input type="text" value={nom} onChange={e => setNom(e.target.value)}
            placeholder="Ex : Maïs, Igname, Tomate..."
            className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#2d6a2d] transition" />
        </div>

        <div>
          <label className="text-xs text-gray-400 block mb-1.5">Catégorie <span className="text-red-400">*</span></label>
          <select value={categorieId} onChange={e => setCategorieId(Number(e.target.value))}
            className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#2d6a2d] transition bg-white text-gray-700">
            <option value={0}>Choisir une catégorie</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.libelle}</option>)}
          </select>
        </div>

        <div>
          <label className="text-xs text-gray-400 block mb-1.5">Description</label>
          <textarea rows={3} value={description} onChange={e => setDescription(e.target.value)}
            placeholder="Description optionnelle..."
            className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#2d6a2d] transition resize-none" />
        </div>

        {err && <p className="text-xs text-red-500">{err}</p>}

        <div className="flex gap-3 mt-1">
          <button onClick={onClose}
            className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-lg hover:bg-gray-50 transition">
            Annuler
          </button>
          <button onClick={handleSave} disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#2d6a2d] hover:bg-[#245224] text-white text-sm font-semibold rounded-lg transition active:scale-95 disabled:opacity-50">
            <Save size={14} /> {loading ? "Enregistrement..." : produit ? "Enregistrer" : "Créer"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Modale offres du produit ───────────────────────────────────
const OffresModal: React.FC<{
  produit: Produit;
  offres: OffreProduit[];
  loading: boolean;
  onClose: () => void;
}> = ({ produit, offres, loading, onClose }) => {
  const statutCfg: Record<string, { label: string; dot: string; color: string }> = {
    disponible: { label: "Disponible", dot: "bg-green-500",  color: "text-[#2d6a2d]"  },
    epuisee:    { label: "Épuisée",    dot: "bg-gray-400",   color: "text-gray-400"    },
    suspendue:  { label: "Suspendue",  dot: "bg-amber-400",  color: "text-amber-700"   },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="font-extrabold text-gray-900">Offres — {produit.nom}</h2>
            <p className="text-xs text-gray-400 mt-0.5">{offres.length} offre{offres.length > 1 ? "s" : ""} sur la marketplace</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition"><X size={20} /></button>
        </div>

        <div className="overflow-y-auto flex-1">
          {loading ? (
            <div className="p-5 space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-12 bg-gray-100 animate-pulse rounded-lg" />)}
            </div>
          ) : offres.length === 0 ? (
            <div className="py-16 text-center text-gray-400 text-sm">Aucune offre pour ce produit.</div>
          ) : (
            <div className="divide-y divide-gray-50">
              {/* Header */}
              <div className="grid grid-cols-[2fr_1.5fr_1fr_1fr] gap-3 px-5 py-2.5 bg-[#F1F9F1] text-xs text-gray-500 font-medium italic">
                <span>Vendeur</span><span>Prix</span><span>Stock</span><span>Statut</span>
              </div>
              {offres.map(o => {
                const cfg = statutCfg[o.statut] ?? statutCfg.disponible;
                return (
                  <div key={o.id} className="grid grid-cols-[2fr_1.5fr_1fr_1fr] gap-3 px-5 py-3.5 items-center hover:bg-[#F1F9F1] transition">
                    <div className="flex items-center gap-2 min-w-0">
                      {o.image && <img src={o.image} alt={o.libelle} className="w-8 h-8 rounded-lg object-cover flex-shrink-0" />}
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-gray-800 truncate">{o.libelle}</p>
                        <p className="text-xs text-gray-400 truncate">{o.producteur.utilisateur.prenom} {o.producteur.utilisateur.nom}</p>
                      </div>
                    </div>
                    <span className="text-sm text-gray-600">{o.prixUnitaire.toLocaleString()} F/{o.unite}</span>
                    <span className="text-sm text-gray-600">{o.qteDisponible.toLocaleString()}</span>
                    <span className={`flex items-center gap-1.5 text-xs font-semibold ${cfg.color}`}>
                      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.dot}`} />
                      {cfg.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ── Page principale ────────────────────────────────────────────
const ITEMS_PER_PAGE = 10;

const AdminProduits: React.FC = () => {
  const navigate = useNavigate();
  const [produits, setProduits]       = useState<Produit[]>([]);
  const [categories, setCategories]   = useState<Categorie[]>([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState("");
  const [catFiltre, setCatFiltre]     = useState("Toutes les catégories");
  const [catOpen, setCatOpen]         = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Modales
  const [formModal, setFormModal]     = useState<{ open: boolean; produit: Produit | null }>({ open: false, produit: null });
  const [deleteModal, setDeleteModal] = useState<Produit | null>(null);
  const [offresModal, setOffresModal] = useState<Produit | null>(null);
  const [offres, setOffres]           = useState<OffreProduit[]>([]);
  const [offresLoading, setOffresLoading] = useState(false);
  const [saving, setSaving]           = useState(false);
  const [deleting, setDeleting]       = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [produitsRes, catsRes] = await Promise.all([
        api.get("/admin/produits"),
        api.get("/categories"),
      ]);
      setProduits(produitsRes.data);
      setCategories(catsRes.data);
    } catch {
      setProduits([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // Filtrage
  const catOptions = ["Toutes les catégories", ...Array.from(new Set(produits.map(p => p.categorie.libelle)))];

  const filtered = produits.filter(p => {
    const matchSearch = p.nom.toLowerCase().includes(search.toLowerCase()) ||
                        (p.description ?? "").toLowerCase().includes(search.toLowerCase());
    const matchCat = catFiltre === "Toutes les catégories" || p.categorie.libelle === catFiltre;
    return matchSearch && matchCat;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated  = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  // Voir les offres d'un produit
  const handleVoirOffres = async (p: Produit) => {
    setOffresModal(p);
    setOffresLoading(true);
    try {
      const res = await api.get(`/admin/produits/${p.id}/offres`);
      setOffres(res.data);
    } catch {
      setOffres([]);
    } finally {
      setOffresLoading(false);
    }
  };

  // Sauvegarder (créer ou modifier)
  const handleSave = async (data: { nom: string; description: string; categorieId: number }) => {
    setSaving(true);
    try {
      if (formModal.produit) {
        await api.patch(`/admin/produits/${formModal.produit.id}`, data);
      } else {
        await api.post("/admin/produits", data);
      }
      setFormModal({ open: false, produit: null });
      await load();
    } finally {
      setSaving(false);
    }
  };

  // Supprimer
  const handleDelete = async () => {
    if (!deleteModal) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/produits/${deleteModal.id}`);
      setDeleteModal(null);
      await load();
    } catch (err: any) {
      // Le backend renvoie un message si des offres existent — la modale le gère déjà
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen font-sans bg-white">
      <TopbarAdmin />

      <main className="flex-grow px-4 sm:px-6 md:px-10 lg:px-16 py-6 md:py-8">

        {/* En-tête */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-2xl font-extrabold text-[#2d6a2d]">Produits</h1>
            <p className="text-sm text-gray-400 mt-1 leading-relaxed">
              Gérez le catalogue de produits de la marketplace.<br />
              Chaque produit peut avoir plusieurs offres publiées par des producteurs.
            </p>
          </div>
          <button
            onClick={() => setFormModal({ open: true, produit: null })}
            className="flex items-center gap-2 bg-[#2d6a2d] hover:bg-[#245224] active:scale-95 text-white font-semibold px-5 py-2.5 rounded-lg text-sm transition flex-shrink-0"
          >
            <Plus size={15} /> Nouveau produit
          </button>
        </div>

        {/* Tableau */}
        <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">

          {/* Barre outils */}
          <div className="flex items-center justify-between px-5 py-4 bg-white gap-4 flex-wrap">
            <span className="text-sm font-bold text-[#2d6a2d] underline underline-offset-2">
              Catalogue produits
            </span>
            <div className="flex items-center gap-3 flex-1 justify-end flex-wrap">
              {/* Recherche */}
              <div className="flex items-center border border-gray-200 rounded-lg px-3 py-2 gap-2 bg-[#F1F9F1] w-56">
                <input type="text" placeholder="Rechercher un produit..."
                  value={search}
                  onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
                  className="flex-1 text-xs outline-none bg-transparent text-gray-600 placeholder-gray-400" />
                <Search size={13} className="text-gray-400 flex-shrink-0" />
              </div>
              {/* Filtre catégorie */}
              <div className="relative">
                <button onClick={() => setCatOpen(v => !v)}
                  className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-600 bg-[#F1F9F1] hover:bg-gray-100 transition whitespace-nowrap">
                  {catFiltre}
                  <ChevronDown size={12} className={`text-gray-400 transition-transform ${catOpen ? "rotate-180" : ""}`} />
                </button>
                {catOpen && (
                  <div className="absolute right-0 mt-1 w-52 bg-white border border-gray-200 rounded-lg shadow-lg z-20 overflow-hidden">
                    {catOptions.map(c => (
                      <button key={c} onClick={() => { setCatFiltre(c); setCatOpen(false); setCurrentPage(1); }}
                        className={`w-full text-left px-4 py-2.5 text-xs transition hover:bg-[#F1F9F1] ${catFiltre === c ? "font-bold text-[#2d6a2d] bg-[#F1F9F1]" : "text-gray-600"}`}>
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Header tableau */}
          <div className="grid grid-cols-[2.5fr_1.5fr_1fr_1fr_1fr] gap-4 px-5 py-3 bg-[#F1F9F1] border-y border-gray-200 text-xs text-gray-500 font-medium italic">
            <span>Produit</span>
            <span>Catégorie</span>
            <span>Offres actives</span>
            <span>Total offres</span>
            <span className="text-right">Actions</span>
          </div>

          {/* Lignes */}
          <div className="divide-y divide-gray-100">
            {loading ? (
              [1,2,3,4,5].map(i => <div key={i} className="h-14 bg-gray-50 animate-pulse mx-5 my-2 rounded" />)
            ) : paginated.length === 0 ? (
              <div className="py-16 text-center text-gray-400 text-sm">
                {produits.length === 0 ? "Aucun produit dans le catalogue." : "Aucun produit trouvé."}
              </div>
            ) : paginated.map(p => {
              const offresActives = p.offres.filter(o => o.statut === "disponible").length;
              return (
                <div key={p.id}
                  className="grid grid-cols-[2.5fr_1.5fr_1fr_1fr_1fr] gap-4 px-5 py-3.5 items-center hover:bg-[#F1F9F1] transition">
                  {/* Produit */}
                  <div>
                    <p className="font-bold text-[#2d6a2d] text-sm">{p.nom}</p>
                    {p.description && <p className="text-xs text-gray-400 truncate max-w-xs">{p.description}</p>}
                  </div>
                  {/* Catégorie */}
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F1F9F1] text-[#2d6a2d] border border-[#b6ddb6] w-fit">
                    {p.categorie.libelle}
                  </span>
                  {/* Offres actives */}
                  <span className={`text-sm font-semibold ${offresActives > 0 ? "text-[#2d6a2d]" : "text-gray-300"}`}>
                    {offresActives}
                  </span>
                  {/* Total offres */}
                  <span className="text-sm text-gray-500">{p.offres.length}</span>
                  {/* Actions */}
                  <div className="flex items-center gap-3 justify-end">
                    <button onClick={() => handleVoirOffres(p)}
                      title="Voir les offres"
                      className="text-gray-400 hover:text-[#2d6a2d] transition">
                      <Eye size={16} />
                    </button>
                    <button onClick={() => setFormModal({ open: true, produit: p })}
                      title="Modifier"
                      className="text-orange-400 hover:text-orange-500 transition">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => setDeleteModal(p)}
                      title="Supprimer"
                      className="text-red-400 hover:text-red-500 transition">
                      <Trash2 size={16} />
                    </button>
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
                className={`w-8 h-8 rounded-full text-sm font-medium transition ${p === currentPage ? "bg-[#2d6a2d] text-white" : "text-gray-500 hover:bg-gray-100"}`}>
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

      {/* Modale formulaire */}
      {formModal.open && (
        <ProduitModal
          produit={formModal.produit}
          categories={categories}
          loading={saving}
          onSave={handleSave}
          onClose={() => setFormModal({ open: false, produit: null })}
        />
      )}

      {/* Modale suppression */}
      {deleteModal && (
        <ConfirmDelete
          nom={deleteModal.nom}
          nbOffres={deleteModal.offres.length}
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteModal(null)}
        />
      )}

      {/* Modale offres du produit */}
      {offresModal && (
        <OffresModal
          produit={offresModal}
          offres={offres}
          loading={offresLoading}
          onClose={() => { setOffresModal(null); setOffres([]); }}
        />
      )}
    </div>
  );
};

export default AdminProduits;
