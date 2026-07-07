import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search, ChevronLeft, ChevronRight,
  Plus, Pencil, Trash2, X, Save, AlertTriangle, Package, ImageIcon, Upload,
} from "lucide-react";
import TopbarAdmin from "../../components/layouts/admin/TopbarAdmin";
import Footer      from "../../components/layouts/Footer";
import api         from "../../services/api";

// ── Types ─────────────────────────────────────────────────────
interface Categorie {
  id: number;
  libelle: string;
  description?: string;
  image?: string;
  produits: {
    id: number;
    nom: string;
    offres: { id: number }[];
  }[];
}

// ── Modale détail (vue au clic sur la ligne) ──────────────────
const DetailModal: React.FC<{
  categorie: Categorie;
  onEdit: () => void;
  onClose: () => void;
}> = ({ categorie, onEdit, onClose }) => {
  const totalOffres = categorie.produits.reduce((s, p) => s + p.offres.length, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden"
        onClick={e => e.stopPropagation()}>

        {/* Photo */}
        <div className="relative h-48 bg-gray-100 overflow-hidden">
          {categorie.image ? (
            <img src={categorie.image} alt={categorie.libelle}
              className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-gray-300">
              <ImageIcon size={36} />
              <span className="text-xs">Aucune photo</span>
            </div>
          )}
          <button onClick={onClose}
            className="absolute top-3 right-3 w-8 h-8 bg-white/80 hover:bg-white rounded-full flex items-center justify-center text-gray-600 transition shadow-sm">
            <X size={16} />
          </button>
        </div>

        {/* Contenu */}
        <div className="p-5 space-y-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#2d6a2d]">{categorie.libelle}</h2>
            {categorie.description && (
              <p className="text-sm text-gray-500 mt-1">{categorie.description}</p>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#F1F9F1] rounded-lg px-4 py-3 text-center">
              <p className="text-2xl font-extrabold text-[#2d6a2d]">{categorie.produits.length}</p>
              <p className="text-xs text-gray-500 mt-0.5">Produit{categorie.produits.length > 1 ? "s" : ""}</p>
            </div>
            <div className="bg-[#F1F9F1] rounded-lg px-4 py-3 text-center">
              <p className="text-2xl font-extrabold text-[#2d6a2d]">{totalOffres}</p>
              <p className="text-xs text-gray-500 mt-0.5">Offre{totalOffres > 1 ? "s" : ""} actives</p>
            </div>
          </div>

          {/* Liste produits */}
          {categorie.produits.length > 0 && (
            <div>
              <p className="text-xs text-gray-400 font-medium mb-2">Produits dans cette catégorie</p>
              <div className="flex flex-wrap gap-1.5">
                {categorie.produits.map(p => (
                  <span key={p.id}
                    className="flex items-center gap-1 text-xs bg-gray-50 border border-gray-200 text-gray-600 px-2.5 py-1 rounded-full">
                    <Package size={10} /> {p.nom}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button onClick={onClose}
              className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-lg hover:bg-gray-50 transition">
              Fermer
            </button>
            <button onClick={onEdit}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#2d6a2d] hover:bg-[#245224] text-white text-sm font-semibold rounded-lg transition active:scale-95">
              <Pencil size={14} /> Modifier
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Modale formulaire ─────────────────────────────────────────
const CategorieModal: React.FC<{
  categorie: Categorie | null;
  loading: boolean;
  onSave: (data: { libelle: string; description: string; image: string }) => void;
  onClose: () => void;
}> = ({ categorie, loading, onSave, onClose }) => {
  const [libelle, setLibelle]         = useState(categorie?.libelle ?? "");
  const [description, setDescription] = useState(categorie?.description ?? "");
  const [image, setImage]             = useState(categorie?.image ?? "");
  const [err, setErr]                 = useState("");
  const fileRef                       = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!libelle.trim()) { setErr("Le libellé est requis."); return; }
    setErr("");
    onSave({ libelle: libelle.trim(), description: description.trim(), image });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 flex flex-col gap-4"
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold text-gray-900">
            {categorie ? "Modifier la catégorie" : "Nouvelle catégorie"}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition">
            <X size={20} />
          </button>
        </div>

        {/* Photo */}
        <div className="flex items-start gap-4">
          {/* Aperçu / zone de drop */}
          <div className="flex-shrink-0">
            {image ? (
              <div className="relative w-20 h-20">
                <img src={image} alt="aperçu"
                  className="w-full h-full object-cover rounded-lg border border-gray-200" />
                <button
                  onClick={() => { setImage(""); if (fileRef.current) fileRef.current.value = ""; }}
                  className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600 transition">
                  <X size={11} />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-20 h-20 border-2 border-dashed border-gray-200 rounded-lg cursor-pointer hover:border-[#2d6a2d] hover:bg-[#F1F9F1] transition">
                <Upload size={18} className="text-gray-300 mb-1" />
                <span className="text-[10px] text-gray-400 text-center leading-tight">Photo</span>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
              </label>
            )}
          </div>

          {/* Libellé */}
          <div className="flex-1 min-w-0">
            <label className="text-xs text-gray-400 block mb-1.5">
              Libellé <span className="text-red-400">*</span>
            </label>
            <input type="text" value={libelle} onChange={e => setLibelle(e.target.value)}
              placeholder="Ex : Céréales, Légumes, Fruits..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#2d6a2d] transition" />
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="text-xs text-gray-400 block mb-1.5">Description</label>
          <textarea rows={2} value={description} onChange={e => setDescription(e.target.value)}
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
            <Save size={14} />
            {loading ? "Enregistrement..." : categorie ? "Enregistrer" : "Créer"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Modale confirmation suppression ───────────────────────────
const ConfirmDelete: React.FC<{
  categorie: Categorie;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ categorie, loading, onConfirm, onCancel }) => {
  const nbProduits = categorie.produits.length;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 flex flex-col gap-5"
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3">
          <AlertTriangle size={22} className="text-red-400 flex-shrink-0" />
          <h2 className="font-extrabold text-gray-900 text-base">Supprimer la catégorie</h2>
        </div>

        {nbProduits > 0 ? (
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
            <p className="text-sm font-semibold text-amber-700 mb-1">Suppression impossible</p>
            <p className="text-xs text-amber-600">
              <strong>{categorie.libelle}</strong> contient {nbProduits} produit{nbProduits > 1 ? "s" : ""}.
              Supprimez d'abord les produits associés.
            </p>
          </div>
        ) : (
          <p className="text-sm text-gray-500">
            Supprimer définitivement <strong>{categorie.libelle}</strong> ? Cette action est irréversible.
          </p>
        )}

        <div className="flex gap-3">
          <button onClick={onCancel}
            className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-lg hover:bg-gray-50 transition">
            {nbProduits > 0 ? "Fermer" : "Annuler"}
          </button>
          {nbProduits === 0 && (
            <button onClick={onConfirm} disabled={loading}
              className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-lg transition active:scale-95 disabled:opacity-50">
              {loading ? "Suppression..." : "Oui, supprimer"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ── Page principale ────────────────────────────────────────────
const ITEMS_PER_PAGE = 10;

const Categories: React.FC = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [detailModal, setDetailModal] = useState<Categorie | null>(null);
  const [formModal, setFormModal]     = useState<{ open: boolean; cat: Categorie | null }>({ open: false, cat: null });
  const [deleteModal, setDeleteModal] = useState<Categorie | null>(null);
  const [saving, setSaving]           = useState(false);
  const [deleting, setDeleting]       = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/categories");
      setCategories(res.data);
    } catch {
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = categories.filter(c =>
    c.libelle.toLowerCase().includes(search.toLowerCase()) ||
    (c.description ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated  = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const totalOffres = (cat: Categorie) =>
    cat.produits.reduce((sum, p) => sum + p.offres.length, 0);

  const handleSave = async (data: { libelle: string; description: string; image: string }) => {
    setSaving(true);
    try {
      if (formModal.cat) {
        await api.patch(`/admin/categories/${formModal.cat.id}`, data);
      } else {
        await api.post("/admin/categories", data);
      }
      setFormModal({ open: false, cat: null });
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/categories/${deleteModal.id}`);
      setDeleteModal(null);
      await load();
    } finally {
      setDeleting(false);
    }
  };

  // Ouvrir le formulaire depuis la modale détail
  const handleEditFromDetail = (cat: Categorie) => {
    setDetailModal(null);
    setFormModal({ open: true, cat });
  };

  return (
    <div className="flex flex-col min-h-screen font-sans bg-white">
      <TopbarAdmin />

      <main className="flex-grow px-4 sm:px-6 md:px-10 lg:px-16 py-6 md:py-8">

        {/* En-tête */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-2xl font-extrabold text-[#2d6a2d]">Catégories</h1>
            <p className="text-sm text-gray-400 mt-1 leading-relaxed">
              Gérez les catégories de produits de la marketplace.<br />
              Cliquez sur une ligne pour voir le détail. Une catégorie ne peut être supprimée que si elle est vide.
            </p>
          </div>
          <button
            onClick={() => setFormModal({ open: true, cat: null })}
            className="flex items-center gap-2 bg-[#2d6a2d] hover:bg-[#245224] active:scale-95 text-white font-semibold px-5 py-2.5 rounded-lg text-sm transition flex-shrink-0"
          >
            <Plus size={15} /> Nouvelle catégorie
          </button>
        </div>

        {/* Tableau */}
        <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">

          {/* Barre outils */}
          <div className="flex items-center justify-between px-5 py-4 bg-white gap-4 flex-wrap">
            <span className="text-sm font-bold text-[#2d6a2d] underline underline-offset-2">
              Liste des catégories
            </span>
            <div className="flex items-center border border-gray-200 rounded-lg px-3 py-2 gap-2 bg-[#F1F9F1] w-56">
              <input type="text" placeholder="Rechercher une catégorie..."
                value={search}
                onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
                className="flex-1 text-xs outline-none bg-transparent text-gray-600 placeholder-gray-400" />
              <Search size={13} className="text-gray-400 flex-shrink-0" />
            </div>
          </div>

          {/* Header tableau — masqué sur mobile */}
          <div className="hidden md:grid grid-cols-[2.5fr_2fr_1fr_1fr_1fr] gap-4 px-5 py-3 bg-[#F1F9F1] border-y border-gray-200 text-xs text-gray-500 font-medium italic">
            <span>Catégorie</span>
            <span>Description</span>
            <span>Produits</span>
            <span>Offres</span>
            <span className="text-right">Actions</span>
          </div>

          {/* Lignes */}
          <div className="divide-y divide-gray-100">
            {loading ? (
              [1,2,3,4].map(i => (
                <div key={i} className="h-14 bg-gray-50 animate-pulse mx-5 my-2 rounded" />
              ))
            ) : paginated.length === 0 ? (
              <div className="py-16 text-center text-gray-400 text-sm">
                {categories.length === 0 ? "Aucune catégorie dans le catalogue." : "Aucune catégorie trouvée."}
              </div>
            ) : paginated.map(cat => (
              <div key={cat.id} onClick={() => setDetailModal(cat)}
                className="cursor-pointer hover:bg-[#F1F9F1] transition group">
                {/* Vue mobile — card */}
                <div className="md:hidden flex items-center gap-3 px-4 py-3.5">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0 border border-gray-200">
                    {cat.image ? <img src={cat.image} alt={cat.libelle} className="w-full h-full object-cover" />
                      : <div className="w-full h-full flex items-center justify-center"><ImageIcon size={14} className="text-gray-300" /></div>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-[#2d6a2d] text-sm truncate">{cat.libelle}</p>
                    <p className="text-xs text-gray-400 truncate">{cat.description || "—"}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{cat.produits.length} produit{cat.produits.length > 1 ? "s" : ""} · {totalOffres(cat)} offre{totalOffres(cat) > 1 ? "s" : ""}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0" onClick={e => e.stopPropagation()}>
                    <button onClick={() => setFormModal({ open: true, cat })} className="text-orange-400 hover:text-orange-500 transition"><Pencil size={15} /></button>
                    <button onClick={() => setDeleteModal(cat)} className="text-red-400 hover:text-red-500 transition"><Trash2 size={15} /></button>
                  </div>
                </div>
                {/* Vue desktop — grille */}
                <div className="hidden md:grid grid-cols-[2.5fr_2fr_1fr_1fr_1fr] gap-4 px-5 py-3.5 items-center">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0 border border-gray-200">
                      {cat.image ? <img src={cat.image} alt={cat.libelle} className="w-full h-full object-cover" />
                        : <div className="w-full h-full flex items-center justify-center"><ImageIcon size={14} className="text-gray-300" /></div>}
                    </div>
                    <p className="font-bold text-[#2d6a2d] text-sm truncate">{cat.libelle}</p>
                  </div>
                  <p className="text-sm text-gray-500 truncate">{cat.description || <span className="text-gray-300 italic">—</span>}</p>
                  <div className="flex items-center gap-1.5"><Package size={13} className="text-gray-400" /><span className="text-sm font-semibold text-gray-700">{cat.produits.length}</span></div>
                  <span className={`text-sm font-semibold ${totalOffres(cat) > 0 ? "text-[#2d6a2d]" : "text-gray-300"}`}>{totalOffres(cat)}</span>
                  <div className="flex items-center gap-3 justify-end" onClick={e => e.stopPropagation()}>
                    <button onClick={() => setFormModal({ open: true, cat })} title="Modifier" className="text-orange-400 hover:text-orange-500 transition"><Pencil size={16} /></button>
                    <button onClick={() => setDeleteModal(cat)} title="Supprimer" className="text-red-400 hover:text-red-500 transition"><Trash2 size={16} /></button>
                  </div>
                </div>
              </div>
            ))}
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
      {detailModal && (
        <DetailModal
          categorie={detailModal}
          onEdit={() => handleEditFromDetail(detailModal)}
          onClose={() => setDetailModal(null)}
        />
      )}

      {/* Modale formulaire */}
      {formModal.open && (
        <CategorieModal
          categorie={formModal.cat}
          loading={saving}
          onSave={handleSave}
          onClose={() => setFormModal({ open: false, cat: null })}
        />
      )}

      {/* Modale suppression */}
      {deleteModal && (
        <ConfirmDelete
          categorie={deleteModal}
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteModal(null)}
        />
      )}
    </div>
  );
};

export default Categories;
