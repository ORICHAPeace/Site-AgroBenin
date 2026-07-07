import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Upload, Save, X, CheckCircle, AlertTriangle, Info } from "lucide-react";
import TopBarSeller from "../../components/layouts/Seller/TopbarSeller";
import api from "../../services/api";

const UNITES = ["Kg", "Tonne", "Panier", "Sac", "Litre", "Botte", "Pièce"];

interface Categorie { id: number; libelle: string }
interface Produit   { id: number; nom: string; categorieId: number }

const inp = (err?: string) =>
  `w-full border rounded-lg px-3 py-2 text-sm text-gray-800 outline-none focus:border-[#2d6a2d] focus:ring-1 focus:ring-[#2d6a2d]/20 transition bg-white placeholder-gray-300 ${err ? "border-red-300" : "border-gray-200"}`;

const FormulaireProduit: React.FC = () => {
  const navigate = useNavigate();
  const { id }   = useParams();
  const isEdit   = Boolean(id);

  const [categories, setCategories] = useState<Categorie[]>([]);
  const [produits, setProduits]     = useState<Produit[]>([]);

  // Champs principaux
  const [libelle, setLibelle]             = useState("");
  const [description, setDescription]     = useState("");
  const [prixUnitaire, setPrixUnitaire]   = useState("");
  const [qteDisponible, setQteDisponible] = useState("");
  const [unite, setUnite]                 = useState("");
  const [statut, setStatut]               = useState<"disponible" | "suspendue">("disponible");
  const [image, setImage]                 = useState<string | null>(null);

  // Nouveaux champs
  const [seuilAlerte, setSeuilAlerte]         = useState("");
  const [qteMinCommande, setQteMinCommande]   = useState("1");

  // Catégorie / Produit — avec option "Autre"
  const [categorieId, setCategorieId]     = useState("");
  const [autreCategorie, setAutreCategorie] = useState(false);
  const [nomCategorie, setNomCategorie]   = useState("");

  const [produitId, setProduitId]         = useState("");
  const [autreProduit, setAutreProduit]   = useState(false);
  const [nomProduit, setNomProduit]       = useState("");

  const [errors, setErrors]   = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [saved, setSaved]     = useState(false);

  // Charger les catégories
  useEffect(() => {
    api.get("/categories").then((res) => setCategories(res.data));
  }, []);

  // Charger les produits selon la catégorie sélectionnée
  useEffect(() => {
    if (autreCategorie || !categorieId) { setProduits([]); setProduitId(""); return; }
    api.get(`/categories/produits?categorieId=${categorieId}`).then((res) => setProduits(res.data));
  }, [categorieId, autreCategorie]);

  // Pré-remplir en mode édition
  useEffect(() => {
    if (!isEdit || !id) return;
    api.get("/offres/mes-offres").then((res) => {
      const o = res.data.find((x: any) => x.id === parseInt(id));
      if (!o) return;
      setLibelle(o.libelle);
      setDescription(o.description ?? "");
      setPrixUnitaire(String(o.prixUnitaire));
      setQteDisponible(String(o.qteDisponible));
      setUnite(o.unite);
      setStatut(o.statut);
      setImage(o.image ?? null);
      setSeuilAlerte(o.seuilAlerte != null ? String(o.seuilAlerte) : "");
      setQteMinCommande(String(o.qteMinCommande ?? 1));
      setCategorieId(String(o.produit.categorie.id));
      setProduitId(String(o.produit.id));
    });
  }, [isEdit, id]);

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleCategorieChange = (val: string) => {
    if (val === "__autre__") {
      setAutreCategorie(true);
      setCategorieId("");
      setAutreProduit(true); // si catégorie nouvelle, produit forcément nouveau
      setProduitId("");
    } else {
      setAutreCategorie(false);
      setNomCategorie("");
      setCategorieId(val);
      setAutreProduit(false);
      setProduitId("");
    }
  };

  const handleProduitChange = (val: string) => {
    if (val === "__autre__") {
      setAutreProduit(true);
      setProduitId("");
    } else {
      setAutreProduit(false);
      setNomProduit("");
      setProduitId(val);
    }
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!libelle.trim())    e.libelle = "Requis";
    if (!prixUnitaire)      e.prix    = "Requis";
    if (!qteDisponible)     e.qte     = "Requis";
    if (!unite)             e.unite   = "Requis";
    if (!qteMinCommande || parseFloat(qteMinCommande) < 1) e.qteMin = "Minimum 1";

    if (autreCategorie && !nomCategorie.trim()) e.nomCategorie = "Requis";
    else if (!autreCategorie && !categorieId)   e.categorieId  = "Requis";

    if (autreProduit && !nomProduit.trim()) e.nomProduit = "Requis";
    else if (!autreProduit && !produitId)   e.produitId  = "Requis";

    if (seuilAlerte && parseFloat(seuilAlerte) < 0) e.seuil = "Doit être positif";
    if (seuilAlerte && parseFloat(seuilAlerte) >= parseFloat(qteDisponible || "0"))
      e.seuil = "Doit être inférieur à la quantité disponible";

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const payload: any = {
        libelle,
        description: description || undefined,
        prixUnitaire:   parseFloat(prixUnitaire),
        qteDisponible:  parseFloat(qteDisponible),
        unite,
        statut,
        qteMinCommande: parseFloat(qteMinCommande),
        seuilAlerte:    seuilAlerte ? parseFloat(seuilAlerte) : null,
        ...(image ? { image } : {}),
      };

      // Catégorie / Produit
      if (autreProduit) {
        payload.nomProduit = nomProduit.trim();
        if (autreCategorie) {
          payload.nomCategorie = nomCategorie.trim();
        } else {
          payload.categorieId = parseInt(categorieId);
        }
      } else {
        payload.produitId = parseInt(produitId);
      }

      if (isEdit) await api.patch(`/offres/${id}`, payload);
      else        await api.post("/offres", payload);

      setSaved(true);
      setTimeout(() => navigate("/seller/produits"), 1500);
    } catch (err: any) {
      alert(err.response?.data?.message ?? "Erreur lors de l'enregistrement.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen font-sans bg-gray-50">
      <TopBarSeller />

      <main className="flex-grow flex flex-col items-center px-4 py-10">
        <div className="w-full max-w-xl">

          {/* Retour */}
          <button onClick={() => navigate("/seller/produits")}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-[#2d6a2d] transition mb-5">
            <ArrowLeft size={13} /> Mes produits
          </button>

          {/* Titre */}
          <div className="mb-6">
            <h1 className="text-xl font-extrabold text-gray-900">
              {isEdit ? "Modifier l'offre" : "Publier une offre"}
            </h1>
            <p className="text-xs text-gray-400 mt-1">
              {isEdit ? "Modifiez les informations de votre offre." : "Renseignez les informations de votre nouvelle offre."}
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-6 py-6 space-y-5">

              {/* Photo + Libellé */}
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  {image ? (
                    <div className="relative w-20 h-20">
                      <img src={image} alt="preview" className="w-full h-full object-cover rounded-lg" />
                      <button onClick={() => setImage(null)}
                        className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600 transition">
                        <X size={11} />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-20 h-20 border-2 border-dashed border-gray-200 rounded-lg cursor-pointer hover:border-[#2d6a2d] hover:bg-[#F1F9F1] transition">
                      <Upload size={18} className="text-gray-300 mb-1" />
                      <span className="text-[10px] text-gray-400">Photo</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleImage} />
                    </label>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">
                    Libellé de l'offre <span className="text-red-400">*</span>
                  </label>
                  <input type="text" placeholder="Ex : Maïs jaune de première qualité"
                    value={libelle} onChange={(e) => setLibelle(e.target.value)}
                    className={inp(errors.libelle)} />
                  {errors.libelle && <p className="text-xs text-red-500 mt-1">{errors.libelle}</p>}
                </div>
              </div>

              <div className="border-t border-gray-100" />

              {/* Description */}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Description</label>
                <textarea rows={3} placeholder="Décrivez votre produit : qualité, origine, conditions de stockage..."
                  value={description} onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 outline-none focus:border-[#2d6a2d] focus:ring-1 focus:ring-[#2d6a2d]/20 transition bg-white placeholder-gray-300 resize-none" />
              </div>

              <div className="border-t border-gray-100" />

              {/* Catégorie */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">
                    Catégorie <span className="text-red-400">*</span>
                  </label>
                  {autreCategorie ? (
                    <div className="relative">
                      <input type="text" placeholder="Nom de la catégorie"
                        value={nomCategorie} onChange={(e) => setNomCategorie(e.target.value)}
                        autoFocus
                        className={inp(errors.nomCategorie)} />
                      <button onClick={() => { setAutreCategorie(false); setNomCategorie(""); setAutreProduit(false); setNomProduit(""); }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 transition">
                        <X size={13} />
                      </button>
                    </div>
                  ) : (
                    <select value={categorieId} onChange={(e) => handleCategorieChange(e.target.value)}
                      className={inp(errors.categorieId)}>
                      <option value="">Choisir</option>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.libelle}</option>)}
                      <option value="__autre__">Autre</option>
                    </select>
                  )}
                  {(errors.categorieId || errors.nomCategorie) && (
                    <p className="text-xs text-red-500 mt-1">{errors.categorieId || errors.nomCategorie}</p>
                  )}
                </div>

                {/* Produit */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">
                    Produit <span className="text-red-400">*</span>
                  </label>
                  {autreProduit ? (
                    <div className="relative">
                      <input type="text" placeholder="Nom du produit"
                        value={nomProduit} onChange={(e) => setNomProduit(e.target.value)}
                        autoFocus
                        className={inp(errors.nomProduit)} />
                      {!autreCategorie && (
                        <button onClick={() => { setAutreProduit(false); setNomProduit(""); }}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 transition">
                          <X size={13} />
                        </button>
                      )}
                    </div>
                  ) : (
                    <select value={produitId} onChange={(e) => handleProduitChange(e.target.value)}
                      disabled={!categorieId}
                      className={`${inp(errors.produitId)} disabled:opacity-50`}>
                      <option value="">Choisir</option>
                      {produits.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}
                      <option value="__autre__">Autre</option>
                    </select>
                  )}
                  {(errors.produitId || errors.nomProduit) && (
                    <p className="text-xs text-red-500 mt-1">{errors.produitId || errors.nomProduit}</p>
                  )}
                </div>
              </div>

              {/* Avertissement suggestion — supprimé : l'offre est publiée directement */}

              <div className="border-t border-gray-100" />

              {/* Prix + Quantité + Unité */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">
                    Prix (FCFA) <span className="text-red-400">*</span>
                  </label>
                  <input type="number" placeholder="125" min="0"
                    value={prixUnitaire} onChange={(e) => setPrixUnitaire(e.target.value)}
                    className={inp(errors.prix)} />
                  {errors.prix && <p className="text-xs text-red-500 mt-1">{errors.prix}</p>}
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">
                    Quantité <span className="text-red-400">*</span>
                  </label>
                  <input type="number" placeholder="7500" min="0"
                    value={qteDisponible} onChange={(e) => setQteDisponible(e.target.value)}
                    className={inp(errors.qte)} />
                  {errors.qte && <p className="text-xs text-red-500 mt-1">{errors.qte}</p>}
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">
                    Unité <span className="text-red-400">*</span>
                  </label>
                  <select value={unite} onChange={(e) => setUnite(e.target.value)}
                    className={inp(errors.unite)}>
                    <option value="">Choisir</option>
                    {UNITES.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                  {errors.unite && <p className="text-xs text-red-500 mt-1">{errors.unite}</p>}
                </div>
              </div>

              {/* Récap valeur stock */}
              {prixUnitaire && qteDisponible && unite && (
                <div className="bg-[#F1F9F1] border border-[#b6ddb6] rounded-lg px-4 py-2.5 text-xs text-[#2d6a2d]">
                  Valeur totale : <span className="font-bold">
                    {(parseFloat(prixUnitaire) * parseFloat(qteDisponible)).toLocaleString()} FCFA
                  </span> — {qteDisponible} {unite}
                </div>
              )}

              <div className="border-t border-gray-100" />

              {/* Seuil d'alerte + Qté min commande */}
              <div>
                <div className="flex items-center gap-1.5 mb-3">
                  <AlertTriangle size={13} className="text-amber-500" />
                  <span className="text-xs font-semibold text-gray-700">Paramètres de stock et commande</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1.5 flex items-center gap-1">
                      Seuil d'alerte stock
                      <span title="Vous serez alerté quand le stock descend en dessous de ce seuil">
                        <Info size={11} className="text-gray-300 cursor-help" />
                      </span>
                    </label>
                    <div className="relative">
                      <input type="number" placeholder={`Ex : 50 ${unite || "unités"}`} min="0"
                        value={seuilAlerte} onChange={(e) => setSeuilAlerte(e.target.value)}
                        className={inp(errors.seuil)} />
                      {unite && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-300 pointer-events-none">
                          {unite}
                        </span>
                      )}
                    </div>
                    {errors.seuil && <p className="text-xs text-red-500 mt-1">{errors.seuil}</p>}
                    <p className="text-[10px] text-gray-400 mt-1">Optionnel — laissez vide pour désactiver</p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1.5 flex items-center gap-1">
                      Qté min. par commande <span className="text-red-400">*</span>
                      <span title="L'acheteur devra commander au moins cette quantité">
                        <Info size={11} className="text-gray-300 cursor-help" />
                      </span>
                    </label>
                    <div className="relative">
                      <input type="number" placeholder="1" min="1"
                        value={qteMinCommande} onChange={(e) => setQteMinCommande(e.target.value)}
                        className={inp(errors.qteMin)} />
                      {unite && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-300 pointer-events-none">
                          {unite}
                        </span>
                      )}
                    </div>
                    {errors.qteMin && <p className="text-xs text-red-500 mt-1">{errors.qteMin}</p>}
                    <p className="text-[10px] text-gray-400 mt-1">L'acheteur ne peut pas commander moins</p>
                  </div>
                </div>

                {/* Aperçu des seuils */}
                {(seuilAlerte || qteMinCommande !== "1") && qteDisponible && unite && (
                  <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5 text-xs text-amber-700 space-y-1">
                    {seuilAlerte && (
                      <p>⚠️ Alerte quand le stock descend sous <strong>{seuilAlerte} {unite}</strong></p>
                    )}
                    {qteMinCommande !== "1" && (
                      <p>🛒 Commande minimale : <strong>{qteMinCommande} {unite}</strong></p>
                    )}
                  </div>
                )}
              </div>

              <div className="border-t border-gray-100" />

              {/* Visibilité */}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-2">Visibilité</label>
                <div className="flex gap-3">
                  {(["disponible", "suspendue"] as const).map((s) => (
                    <button key={s} type="button" onClick={() => setStatut(s)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-medium transition ${
                        statut === s
                          ? s === "disponible"
                            ? "bg-[#F1F9F1] border-[#b6ddb6] text-[#2d6a2d]"
                            : "bg-gray-100 border-gray-300 text-gray-600"
                          : "border-gray-200 text-gray-400 hover:bg-gray-50"
                      }`}>
                      <div className={`w-2 h-2 rounded-full ${
                        statut === s ? (s === "disponible" ? "bg-[#2d6a2d]" : "bg-gray-400") : "bg-gray-200"
                      }`} />
                      {s === "disponible" ? "Publié" : "Suspendu"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between gap-3">
              <button onClick={() => navigate("/seller/produits")}
                className="text-sm text-gray-500 hover:text-gray-700 transition">
                Annuler
              </button>
              {saved ? (
                <span className="flex items-center gap-1.5 text-sm text-[#2d6a2d] font-semibold">
                  <CheckCircle size={15} /> {isEdit ? "Modifié !" : "Publié !"}
                </span>
              ) : (
                <button onClick={handleSubmit} disabled={loading}
                  className="flex items-center gap-2 bg-[#2d6a2d] hover:bg-[#245224] text-white font-semibold px-6 py-2 rounded-lg text-sm transition disabled:opacity-60">
                  <Save size={14} />
                  {loading ? "Enregistrement..." : isEdit ? "Enregistrer" : "Publier"}
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default FormulaireProduit;
