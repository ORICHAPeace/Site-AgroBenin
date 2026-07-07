import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search, ChevronLeft, ChevronRight,
  Plus, Pencil, Trash2, X, Save, AlertTriangle, BookOpen,
} from "lucide-react";
import TopbarAdmin from "../../components/layouts/admin/TopbarAdmin";
import Footer      from "../../components/layouts/Footer";
import api         from "../../services/api";
import RichTextEditor from "../../components/ui/RichTextEditor";

// ── Types ─────────────────────────────────────────────────────
interface Conseil {
  id: number;
  titre: string;
  culture: string;
  contenu: string;
  createdAt: string;
  admin: { utilisateur: { nom: string; prenom: string } };
}

// ── Config ────────────────────────────────────────────────────
const cultureColor: Record<string, string> = {
  "Céréales":    "bg-yellow-50 text-yellow-700 border-yellow-200",
  "Tubercules":  "bg-orange-50 text-orange-600 border-orange-200",
  "Légumes":     "bg-[#F1F9F1] text-[#2d6a2d] border-[#b6ddb6]",
  "Fruits":      "bg-pink-50 text-pink-600 border-pink-200",
  "Légumineuses":"bg-blue-50 text-blue-600 border-blue-200",
  "Général":     "bg-gray-50 text-gray-500 border-gray-200",
};

// ── Modale confirmation suppression ───────────────────────────
const ConfirmDelete: React.FC<{
  titre: string;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ titre, loading, onConfirm, onCancel }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 flex flex-col gap-5"
      onClick={e => e.stopPropagation()}>
      <div className="flex items-center gap-3">
        <AlertTriangle size={22} className="text-red-400 flex-shrink-0" />
        <h2 className="font-extrabold text-gray-900 text-base">Supprimer le conseil</h2>
      </div>
      <p className="text-sm text-gray-500">
        Supprimer définitivement <strong>"{titre}"</strong> ? Cette action est irréversible.
      </p>
      <div className="flex gap-3">
        <button onClick={onCancel}
          className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-lg hover:bg-gray-50 transition">
          Annuler
        </button>
        <button onClick={onConfirm} disabled={loading}
          className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-lg transition active:scale-95 disabled:opacity-50">
          {loading ? "Suppression..." : "Oui, supprimer"}
        </button>
      </div>
    </div>
  </div>
);

// ── Modale formulaire ─────────────────────────────────────────
const ConseilModal: React.FC<{
  conseil: Conseil | null;
  loading: boolean;
  saveError?: string;
  onSave: (data: { titre: string; culture: string; type: string; contenu: string }) => void;
  onClose: () => void;
}> = ({ conseil, loading, saveError, onSave, onClose }) => {
  const [titre, setTitre]     = useState(conseil?.titre ?? "");
  const [culture, setCulture] = useState(conseil?.culture ?? "");
  const [contenu, setContenu] = useState(conseil?.contenu ?? "");
  const [err, setErr]         = useState("");
  const [produits, setProduits] = useState<{ id: number; nom: string }[]>([]);

  useEffect(() => {
    api.get("/admin/produits")
      .then(res => setProduits(res.data.map((p: any) => ({ id: p.id, nom: p.nom }))))
      .catch(() => {});
  }, []);

  const handleSave = () => {
    if (!titre.trim())   { setErr("Le titre est requis."); return; }
    if (!culture)        { setErr("Choisissez un produit."); return; }
    if (!contenu.trim() || contenu === "<p></p>") { setErr("Le contenu est requis."); return; }
    setErr("");
    onSave({ titre: titre.trim(), culture, type: "", contenu });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        className="bg-white shadow-2xl flex flex-col"
        style={{ width: "min(90vw, 90vh)", height: "min(90vw, 90vh)", maxWidth: 640, maxHeight: 640 }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header fixe */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100 flex-shrink-0">
          <h2 className="font-extrabold text-gray-900">
            {conseil ? "Modifier le conseil" : "Nouveau conseil"}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition">
            <X size={20} />
          </button>
        </div>

        {/* Corps scrollable */}
        <div className="overflow-y-auto flex-1 px-6 py-4 flex flex-col gap-4">

          <div>
            <label className="text-xs text-gray-400 block mb-1.5">Titre <span className="text-red-400">*</span></label>
            <input type="text" value={titre} onChange={e => setTitre(e.target.value)}
              placeholder="Ex : Comment bien conserver le maïs"
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#2d6a2d] transition" />
          </div>

          <div>
            <label className="text-xs text-gray-400 block mb-1.5">Produit <span className="text-red-400">*</span></label>
            <select value={culture} onChange={e => setCulture(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#2d6a2d] transition bg-white text-gray-700">
              <option value="">Choisir</option>
              {produits.map(p => <option key={p.id} value={p.nom}>{p.nom}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs text-gray-400 block mb-1.5">Contenu <span className="text-red-400">*</span></label>
            <RichTextEditor
              value={contenu}
              onChange={setContenu}
              placeholder="Rédigez votre conseil agricole..."
            />
          </div>

          {err && <p className="text-xs text-red-500">{err}</p>}
          {saveError && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{saveError}</p>}
        </div>

        {/* Footer fixe */}
        <div className="flex gap-3 px-6 py-4 border-t border-gray-100 flex-shrink-0">
          <button onClick={onClose}
            className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-lg hover:bg-gray-50 transition">
            Annuler
          </button>
          <button onClick={handleSave} disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#2d6a2d] hover:bg-[#245224] text-white text-sm font-semibold rounded-lg transition active:scale-95 disabled:opacity-50">
            <Save size={14} />
            {loading ? "Enregistrement..." : conseil ? "Enregistrer" : "Publier"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Page principale ────────────────────────────────────────────
const ITEMS_PER_PAGE = 10;

const Conseils: React.FC = () => {
  const navigate = useNavigate();
  const [conseils, setConseils]       = useState<Conseil[]>([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [formModal, setFormModal]     = useState<{ open: boolean; conseil: Conseil | null }>({ open: false, conseil: null });
  const [deleteModal, setDeleteModal] = useState<Conseil | null>(null);
  const [saving, setSaving]           = useState(false);
  const [deleting, setDeleting]       = useState(false);
  const [saveError, setSaveError]     = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/conseils");
      setConseils(res.data);
    } catch {
      setConseils([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = conseils.filter(c =>
    c.titre.toLowerCase().includes(search.toLowerCase()) ||
    c.culture.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated  = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handleSave = async (data: { titre: string; culture: string; type: string; contenu: string }) => {
    setSaving(true);
    setSaveError("");
    try {
      if (formModal.conseil) {
        await api.patch(`/admin/conseils/${formModal.conseil.id}`, data);
      } else {
        await api.post("/admin/conseils", data);
      }
      setFormModal({ open: false, conseil: null });
      await load();
    } catch (err: any) {
      setSaveError(err?.response?.data?.message ?? "Erreur lors de l'enregistrement. Vérifiez votre connexion.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/conseils/${deleteModal.id}`);
      setDeleteModal(null);
      await load();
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
            <h1 className="text-2xl font-extrabold text-[#2d6a2d]">Conseils agricoles</h1>
            <p className="text-sm text-gray-400 mt-1 leading-relaxed">
              Publiez des conseils à destination des producteurs de la plateforme.<br />
              Ils seront visibles depuis leur espace vendeur.
            </p>
          </div>
          <button
            onClick={() => setFormModal({ open: true, conseil: null })}
            className="flex items-center gap-2 bg-[#2d6a2d] hover:bg-[#245224] active:scale-95 text-white font-semibold px-5 py-2.5 rounded-lg text-sm transition flex-shrink-0"
          >
            <Plus size={15} /> Nouveau conseil
          </button>
        </div>

        {/* Tableau */}
        <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">

          {/* Barre outils */}
          <div className="flex items-center justify-between px-5 py-4 bg-white gap-4 flex-wrap">
            <span className="text-sm font-bold text-[#2d6a2d] underline underline-offset-2">
              Liste des conseils
            </span>
            <div className="flex items-center gap-3 flex-1 justify-end flex-wrap">
              <div className="flex items-center border border-gray-200 rounded-lg px-3 py-2 gap-2 bg-[#F1F9F1] w-56">
                <input type="text" placeholder="Titre, produit..."
                  value={search}
                  onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
                  className="flex-1 text-xs outline-none bg-transparent text-gray-600 placeholder-gray-400" />
                <Search size={13} className="text-gray-400 flex-shrink-0" />
              </div>
            </div>
          </div>

          {/* Header tableau — masqué sur mobile */}
          <div className="hidden md:grid grid-cols-[2.5fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3 bg-[#F1F9F1] border-y border-gray-200 text-xs text-gray-500 font-medium italic">
            <span>Titre</span>
            <span>Produit</span>
            <span>Publié le</span>
            <span>Auteur</span>
            <span className="text-right">Actions</span>
          </div>

          {/* Lignes */}
          <div className="divide-y divide-gray-100">
            {loading ? (
              [1,2,3,4].map(i => <div key={i} className="h-14 bg-gray-50 animate-pulse mx-5 my-2 rounded" />)
            ) : paginated.length === 0 ? (
              <div className="py-16 text-center text-gray-400 text-sm">
                {conseils.length === 0 ? "Aucun conseil publié pour le moment." : "Aucun conseil trouvé."}
              </div>
            ) : paginated.map(c => (
              <div key={c.id} className="hover:bg-[#F1F9F1] transition">
                {/* Vue mobile — card */}
                <div className="md:hidden flex items-start gap-3 px-4 py-4">
                  <div className="w-8 h-8 rounded-lg bg-[#F1F9F1] flex items-center justify-center flex-shrink-0">
                    <BookOpen size={14} className="text-[#2d6a2d]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-gray-800 truncate">{c.titre}</p>
                    <p className="text-xs text-gray-400 truncate mt-0.5">{c.contenu.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 60)}…</p>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${cultureColor[c.culture] ?? cultureColor["Général"]}`}>{c.culture}</span>
                      <span className="text-xs text-gray-400">{new Date(c.createdAt).toLocaleDateString("fr-FR")}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={() => setFormModal({ open: true, conseil: c })} className="text-orange-400 hover:text-orange-500 transition"><Pencil size={15} /></button>
                    <button onClick={() => setDeleteModal(c)} className="text-red-400 hover:text-red-500 transition"><Trash2 size={15} /></button>
                  </div>
                </div>
                {/* Vue desktop — grille */}
                <div className="hidden md:grid grid-cols-[2.5fr_1fr_1fr_1fr_auto] gap-4 px-5 py-4 items-center">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#F1F9F1] flex items-center justify-center flex-shrink-0">
                      <BookOpen size={14} className="text-[#2d6a2d]" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-gray-800 truncate">{c.titre}</p>
                      <p className="text-xs text-gray-400 truncate">{c.contenu.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 60)}…</p>
                    </div>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border w-fit ${cultureColor[c.culture] ?? cultureColor["Général"]}`}>{c.culture}</span>
                  <span className="text-sm text-gray-500">{new Date(c.createdAt).toLocaleDateString("fr-FR")}</span>
                  <span className="text-sm text-gray-600 truncate">{c.admin.utilisateur.prenom} {c.admin.utilisateur.nom}</span>
                  <div className="flex items-center gap-3 justify-end">
                    <button onClick={() => setFormModal({ open: true, conseil: c })} title="Modifier" className="text-orange-400 hover:text-orange-500 transition"><Pencil size={16} /></button>
                    <button onClick={() => setDeleteModal(c)} title="Supprimer" className="text-red-400 hover:text-red-500 transition"><Trash2 size={16} /></button>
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

      {/* Modale formulaire */}
      {formModal.open && (
        <ConseilModal
          conseil={formModal.conseil}
          loading={saving}
          saveError={saveError}
          onSave={handleSave}
          onClose={() => { setFormModal({ open: false, conseil: null }); setSaveError(""); }}
        />
      )}

      {/* Modale suppression */}
      {deleteModal && (
        <ConfirmDelete
          titre={deleteModal.titre}
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteModal(null)}
        />
      )}
    </div>
  );
};

export default Conseils;
