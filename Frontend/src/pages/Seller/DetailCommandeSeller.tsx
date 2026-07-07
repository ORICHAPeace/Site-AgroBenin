import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ShoppingCart, User, MapPin, Truck, Lock, Phone, Calendar, CheckCircle, Clock, XCircle } from "lucide-react";
import TopBarSeller from "../../components/layouts/Seller/TopbarSeller";
import Footer from "../../components/layouts/Footer";
import api from "../../services/api";
import { DEFAULT_IMAGE } from "../../services/defaults";

type Statut = "en_attente" | "validee" | "annulee" | "rejetee" | "payee";

interface CommandeDetail {
  id: number;
  statut: Statut;
  montant: number;
  fraisLivraison: number;
  adresseLivraison: string;
  dateLivraison: string | null;
  createdAt: string;
  acheteur: { utilisateur: { nom: string; prenom: string; telephone?: string; adresse?: string } };
  lignes: {
    id: number; qte: number; prixUnitaire: number;
    offre: { libelle: string; unite: string; image?: string };
  }[];
  paiement?: { statut: string } | null;
}

const ETAPES: { label: string; sub: string }[] = [
  { label: "Reçue",             sub: "En attente de validation" },
  { label: "Validée",           sub: "Frais & date confirmés" },
  { label: "Payée",             sub: "Paiement Mobile Money reçu" },
  { label: "Livrée & confirmée", sub: "Réception confirmée par l'acheteur" },
];
const aujourdhui = new Date().toISOString().split('T')[0];

function getEtapeIndex(commande: CommandeDetail): number {
  if (commande.statut === "payee" && commande.paiement?.statut === "rembourse") return 3;
  if (commande.statut === "payee") return 2;
  if (commande.statut === "validee") return 1;
  if (commande.statut === "en_attente") return 0;
  return -1;
}

const statutDot: Record<Statut, string> = {
  en_attente: "bg-amber-400", validee: "bg-blue-400",
  rejetee: "bg-red-400", annulee: "bg-gray-400", payee: "bg-green-500",
};
const statutLabel: Record<Statut, string> = {
  en_attente: "En attente", validee: "Validée",
  rejetee: "Rejetée", annulee: "Annulée", payee: "Payée",
};

const inp = "w-full border border-gray-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-green-400 transition";

const DetailCommandeSeller: React.FC = () => {
  const navigate = useNavigate();
  const { id }   = useParams();

  const [commande, setCommande]           = useState<CommandeDetail | null>(null);
  const [loading, setLoading]             = useState(true);
  const [frais, setFrais]                 = useState("");
  const [dateLivraison, setDateLivraison] = useState("");
  const [heureLivraison, setHeureLivraison] = useState("");
  const [fraisError, setFraisError]       = useState("");
  const [dateError, setDateError]         = useState("");
  const [rejeterOpen, setRejeterOpen]     = useState(false);
  const [raisonRejet, setRaisonRejet]     = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    api.get(`/commandes/vendeur/${id}`)
      .then((res) => setCommande(res.data))
      .catch(() => setCommande(null))
      .finally(() => setLoading(false));
  }, [id]);

  const handleValider = async () => {
    let valid = true;
    if (!frais || parseFloat(frais) < 0) { setFraisError("Les frais de livraison sont requis"); valid = false; }
    else setFraisError("");
    if (!dateLivraison) { setDateError("La date de livraison est requise"); valid = false; }
    else setDateError("");
    if (!valid) return;

    setActionLoading(true);
    try {
      const dateISO = heureLivraison
        ? new Date(`${dateLivraison}T${heureLivraison}`).toISOString()
        : new Date(dateLivraison).toISOString();

      await api.patch(`/commandes/${commande!.id}/statut`, {
        statut: "validee",
        fraisLivraison: parseFloat(frais),
        dateLivraison: dateISO,
      });
      setCommande((prev) => prev ? { ...prev, statut: "validee", fraisLivraison: parseFloat(frais), dateLivraison: dateISO } : prev);
    } catch (err: any) {
      alert(err.response?.data?.message ?? "Erreur lors de la validation.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejeter = async () => {
    if (!raisonRejet.trim()) return;
    setActionLoading(true);
    try {
      await api.patch(`/commandes/${commande!.id}/statut`, {
        statut: "rejetee",
        raisonRejet: raisonRejet.trim(),
      });
      setCommande((prev) => prev ? { ...prev, statut: "rejetee" } : prev);
      setRejeterOpen(false);
    } catch {
      alert("Erreur lors du rejet.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return (
    <div className="flex flex-col min-h-screen font-sans bg-gray-50">
      <TopBarSeller />
      <main className="flex-grow px-4 sm:px-6 py-6 md:py-10 max-w-3xl mx-auto w-full space-y-4">
        {[1,2,3].map(i => <div key={i} className="h-20 bg-gray-100 animate-pulse rounded-xl" />)}
      </main>
    </div>
  );

  if (!commande) return (
    <div className="flex flex-col min-h-screen font-sans bg-gray-50">
      <TopBarSeller />
      <main className="flex-grow flex items-center justify-center text-gray-400">
        <div className="text-center">
          <p className="text-sm">Commande introuvable.</p>
          <button onClick={() => navigate("/seller/commandes")} className="mt-3 text-sm text-green-600 hover:underline">← Retour</button>
        </div>
      </main>
    </div>
  );

  const currentStep = getEtapeIndex(commande);
  const sousTotal   = commande.lignes.reduce((s, l) => s + l.prixUnitaire * l.qte, 0);
  const fraisVal    = commande.fraisLivraison || parseFloat(frais) || 0;
  const total       = sousTotal + fraisVal;
  const client      = commande.acheteur.utilisateur;
  const date        = new Date(commande.createdAt).toLocaleDateString("fr-FR");
  const reference   = `CMD-${String(commande.id).padStart(6, "0")}`;
  const isLocked    = commande.statut !== "en_attente";

  return (
    <div className="flex flex-col min-h-screen font-sans bg-gray-50">
      <TopBarSeller />

      <main className="flex-grow px-4 py-6 max-w-3xl mx-auto w-full">

        {/* Header — même style que CommandeModal */}
        <div className="flex items-center justify-between px-6 py-4 bg-white border border-gray-200 rounded-xl mb-4">
          <div>
            <h2 className="text-base font-bold text-green-600">Bon de commande</h2>
            <p className="text-xs text-gray-400 mt-0.5">Reçue le {date}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right text-xs text-gray-400">
              <p>Référence</p>
              <p className="font-bold text-gray-700 text-sm">{reference}</p>
            </div>
            <span className="flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-gray-100 text-gray-600">
              <span className={`w-1.5 h-1.5 rounded-full ${statutDot[commande.statut]}`} />
              {statutLabel[commande.statut]}
            </span>
          </div>
        </div>

        <div className="space-y-4">

          {/* Suivi */}
          {commande.statut !== "rejetee" && commande.statut !== "annulee" && (
            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-gray-50 p-1.5 rounded-lg"><Clock size={15} className="text-gray-500" /></div>
                <span className="font-semibold text-gray-700 text-sm">Suivi de commande</span>
              </div>
              <div className="flex items-start">
                {ETAPES.map((etape, index) => {
                  const done   = index <= currentStep;
                  const active = index === currentStep;
                  return (
                    <React.Fragment key={index}>
                      <div className="flex flex-col items-center gap-1.5 flex-shrink-0 w-24">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center transition ${done ? "bg-green-600 text-white" : "bg-gray-100 text-gray-300"}`}>
                          {done ? <CheckCircle size={14} /> : <div className="w-2 h-2 rounded-full bg-gray-300" />}
                        </div>
                        <div className="text-center">
                          <p className={`text-xs font-semibold leading-tight ${active ? "text-green-700" : done ? "text-gray-600" : "text-gray-300"}`}>{etape.label}</p>
                          <p className={`text-[10px] mt-0.5 ${active ? "text-green-600/70" : "text-gray-300"}`}>{etape.sub}</p>
                        </div>
                      </div>
                      {index < ETAPES.length - 1 && (
                        <div className={`flex-1 h-px mt-3.5 mx-1 ${index < currentStep ? "bg-green-500" : "bg-gray-200"}`} />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}

          {/* Rejeté */}
          {(commande.statut === "rejetee" || commande.statut === "annulee") && (
            <div className="bg-white rounded-xl border border-gray-100 p-4 flex items-start gap-3">
              <div className="bg-red-50 p-1.5 rounded-lg"><XCircle size={15} className="text-red-500" /></div>
              <div>
                <p className="font-semibold text-gray-700 text-sm">Commande {commande.statut === "rejetee" ? "rejetée" : "annulée"}</p>
              </div>
            </div>
          )}

          {/* Infos acheteur */}
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="bg-gray-50 p-1.5 rounded-lg"><User size={15} className="text-gray-500" /></div>
              <span className="font-semibold text-gray-700 text-sm">Informations acheteur</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gray-100 overflow-hidden flex-shrink-0">
                <img src={`https://ui-avatars.com/api/?name=${client.prenom}+${client.nom}&background=e8f5e9&color=2d6a2d&size=64`}
                  alt="acheteur" className="w-full h-full object-cover" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-800">{client.prenom} {client.nom}</p>
                {client.telephone && (
                  <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                    <Phone size={11} /> {client.telephone}
                  </p>
                )}
              </div>
              <div className="ml-auto text-right text-xs text-gray-400">
                <p className="flex items-center gap-1 justify-end"><Calendar size={11} /> {date}</p>
              </div>
            </div>
          </div>

          {/* Adresse de livraison */}
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="bg-gray-50 p-1.5 rounded-lg"><MapPin size={15} className="text-gray-500" /></div>
              <span className="font-semibold text-gray-700 text-sm">Adresse de livraison</span>
            </div>
            <p className="text-xs text-gray-600">{commande.adresseLivraison}</p>
          </div>

          {/* Frais + date — à remplir par le vendeur si en attente */}
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="bg-gray-50 p-1.5 rounded-lg"><Truck size={15} className="text-gray-500" /></div>
              <span className="font-semibold text-gray-700 text-sm">Conditions de livraison</span>
              {isLocked && <span className="ml-auto text-xs text-gray-400 flex items-center gap-1"><Lock size={11} /> Verrouillé</span>}
            </div>

            {isLocked ? (
              <div className="space-y-2 text-xs text-gray-600">
                <div className="flex justify-between border border-gray-100 rounded-lg px-4 py-2.5">
                  <span className="text-gray-400">Frais de livraison</span>
                  <span className="font-semibold">{commande.fraisLivraison > 0 ? `${commande.fraisLivraison.toLocaleString()} FCFA` : "Non défini"}</span>
                </div>
                <div className="flex justify-between border border-gray-100 rounded-lg px-4 py-2.5">
                  <span className="text-gray-400">Date de livraison prévue</span>
                  <span className="font-semibold">{commande.dateLivraison ? new Date(commande.dateLivraison).toLocaleDateString("fr-FR") : "Non définie"}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-gray-400 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
                  Renseignez les frais et la date de livraison avant de valider la commande.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Frais de livraison (FCFA) <span className="text-red-400">*</span></label>
                    <div className="relative">
                      <input type="number" placeholder="Ex: 2500" value={frais} onChange={(e) => setFrais(e.target.value)}
                        className={`${inp} pr-14 ${fraisError ? "border-red-300" : ""}`} />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">FCFA</span>
                    </div>
                    {fraisError && <p className="text-[10px] text-red-500 mt-1">{fraisError}</p>}
                  </div>
                  <div> 
                    <label className="text-xs text-gray-400 block mb-1">
                      Date de livraison <span className="text-red-400">*</span>
                    </label> 
                    
                    <input 
                      type="date" 
                      value={dateLivraison} 
                      min={aujourdhui} // Bloque les dates passées dans le calendrier
                      onChange={(e) => setDateLivraison(e.target.value)} 
                      className={`${inp} ${dateError ? "border-red-300" : ""}`} 
                    /> 
                    
                    {dateError && <p className="text-[10px] text-red-500 mt-1">{dateError}</p>} 
                  </div>
                </div>
                <div>
                  <label className="text-xs text-gray-400 block mb-1">Heure de livraison (optionnel)</label>
                  <input type="time" value={heureLivraison} onChange={(e) => setHeureLivraison(e.target.value)} className={inp} />
                </div>
              </div>
            )}
          </div>

          {/* Récapitulatif */}
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="bg-gray-50 p-1.5 rounded-lg"><ShoppingCart size={15} className="text-gray-500" /></div>
              <span className="font-semibold text-gray-700 text-sm">Récapitulatif de la commande</span>
            </div>
            <div className="space-y-3">
              {commande.lignes.map((ligne) => (
                <div key={ligne.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                  <img src={ligne.offre.image ?? DEFAULT_IMAGE}
                    alt={ligne.offre.libelle} className="w-10 h-10 rounded object-cover flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-gray-800 truncate">{ligne.offre.libelle}</p>
                    <p className="text-xs text-gray-400">{ligne.prixUnitaire} F/{ligne.offre.unite} × {ligne.qte} {ligne.offre.unite}</p>
                  </div>
                  <span className="text-xs font-bold text-gray-700 flex-shrink-0">
                    {(ligne.prixUnitaire * ligne.qte).toLocaleString()} F
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-3 border-t border-gray-100 flex flex-col items-end gap-1 text-xs">
              <div className="flex gap-8"><span className="text-gray-400">Sous-total</span><span className="font-medium">{sousTotal.toLocaleString()} FCFA</span></div>
              <div className="flex gap-8 items-center">
                <span className="text-gray-400 flex items-center gap-1">Frais de livraison {fraisVal === 0 && <Lock size={10} />}</span>
                <span className="font-medium">{fraisVal > 0 ? `${fraisVal.toLocaleString()} FCFA` : "À définir"}</span>
              </div>
              <div className="flex gap-8 mt-1">
                <span className="font-bold text-gray-700 text-sm">Total</span>
                <span className="font-bold text-green-600 text-sm">{fraisVal > 0 ? `${total.toLocaleString()} FCFA` : `${sousTotal.toLocaleString()} FCFA +`}</span>
              </div>
            </div>
          </div>

          {/* Actions — seulement si en attente */}
          {!isLocked && (
            <div className="flex justify-end gap-3 px-6 py-4 bg-white border border-gray-200 rounded-xl">
              <button onClick={() => setRejeterOpen(true)}
                className="px-5 py-2 text-sm border border-red-200 text-red-500 hover:bg-red-50 font-medium rounded-lg transition">
                Rejeter
              </button>
              <button onClick={handleValider} disabled={actionLoading}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white font-semibold px-5 py-2 rounded-lg text-sm transition disabled:opacity-60">
                <CheckCircle size={14} />
                {actionLoading ? "Validation..." : "Valider la commande"}
              </button>
            </div>
          )}

          <button onClick={() => navigate("/seller/commandes")}
            className="w-full text-center text-xs text-gray-400 hover:text-green-600 transition py-2">
            ← Retour aux commandes
          </button>
        </div>
      </main>

      <Footer />

      {/* Modal rejet */}
      {rejeterOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white shadow-2xl w-full max-w-md p-6 flex flex-col gap-4">
            <h2 className="font-bold text-gray-800">Rejeter la commande</h2>
            <p className="text-sm text-gray-500">Expliquez à l'acheteur pourquoi vous refusez cette commande.</p>
            <textarea rows={4} placeholder="Ex: Stock insuffisant pour cette quantité..."
              value={raisonRejet} onChange={(e) => setRaisonRejet(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm outline-none focus:border-red-400 transition resize-none" />
            <div className="flex gap-3">
              <button onClick={() => setRejeterOpen(false)}
                className="flex-1 border border-gray-200 text-gray-500 hover:bg-gray-50 font-medium py-2.5 rounded-lg text-sm transition">
                Annuler
              </button>
              <button onClick={handleRejeter} disabled={!raisonRejet.trim() || actionLoading}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-2.5 rounded-lg text-sm transition disabled:opacity-50">
                Confirmer le rejet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DetailCommandeSeller;
