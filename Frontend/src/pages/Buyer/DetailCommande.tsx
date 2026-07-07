import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {ShoppingCart, User, MapPin, Truck, Lock, Phone, Calendar, CheckCircle, Clock, XCircle, CreditCard, Star } from "lucide-react";
import TopBarMarket from "../../components/layouts/TopbarMarket";
import Footer from "../../components/layouts/Footer";
import PaiementModal from "../../components/layouts/marketplace/PaiementModal";
import ConfirmReceptionModal from "../../components/layouts/marketplace/ConfirmReceptionModal";
import AvisModal from "../../components/layouts/marketplace/AvisModal";
import api from "../../services/api";
import { DEFAULT_IMAGE } from "../../services/defaults";

type StatutCommande = "en_attente" | "validee" | "rejetee" | "annulee" | "payee";

interface CommandeDetail {
  id: number;
  statut: StatutCommande;
  montant: number;
  fraisLivraison: number;
  adresseLivraison: string;
  dateLivraison: string | null;
  createdAt: string;
  lignes: {
    id: number; qte: number; prixUnitaire: number;
    offre: {
      id: number; libelle: string; unite: string; image?: string;
      produit: { nom: string };
      producteur: {
        id: number; // id de la table Producteur
        utilisateur: { nom: string; prenom: string; telephone?: string; adresse?: string; photo?: string };
      };
    };
  }[];
  paiement?: { statut: string; datePaiement?: string } | null;
}

const ETAPES: { key: string; label: string; sub: string }[] = [
  { key: "en_attente", label: "Commande passée",   sub: "En attente du producteur" },
  { key: "validee",    label: "Validée",            sub: "Producteur a accepté" },
  { key: "payee",      label: "Payée",              sub: "Paiement Mobile Money confirmé" },
  { key: "livree",     label: "Livrée & confirmée", sub: "Réception confirmée" },
];

// Calcule l'étape courante :
// - "livree" = payée ET paiement.statut === "rembourse" (on réutilise ce champ comme flag réception)
// - "payee"  = statut payee mais réception pas encore confirmée
function getEtapeIndex(commande: CommandeDetail): number {
  if (commande.statut === "payee" && commande.paiement?.statut === "rembourse") return 3; // livrée & confirmée
  if (commande.statut === "payee") return 2;  // payée, en attente de réception
  if (commande.statut === "validee") return 1;
  if (commande.statut === "en_attente") return 0;
  return -1;
}

const statutDot: Record<StatutCommande, string> = {
  en_attente: "bg-amber-400", validee: "bg-blue-400",
  rejetee: "bg-red-400", annulee: "bg-gray-400", payee: "bg-green-500",
};
const statutLabel: Record<StatutCommande, string> = {
  en_attente: "En attente", validee: "Validée",
  rejetee: "Rejetée", annulee: "Annulée", payee: "Payée",
};

const DetailCommande: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [commande, setCommande] = useState<CommandeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [paiementOpen, setPaiementOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [avisOpen, setAvisOpen] = useState(false);

  useEffect(() => {
    api.get(`/commandes/${id}`)
      .then((res) => setCommande(res.data))
      .catch(() => setCommande(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="flex flex-col min-h-screen font-sans bg-gray-50">
      <TopBarMarket />
      <main className="flex-grow px-4 sm:px-6 py-6 md:py-10 max-w-3xl mx-auto w-full space-y-4">
        {[1,2,3].map(i => <div key={i} className="h-20 bg-gray-100 animate-pulse rounded-xl" />)}
      </main>
    </div>
  );

  if (!commande) return (
    <div className="flex flex-col min-h-screen font-sans bg-gray-50">
      <TopBarMarket />
      <main className="flex-grow flex items-center justify-center text-gray-400">
        <div className="text-center">
          <p className="text-sm">Commande introuvable.</p>
          <button onClick={() => navigate("/buyer/commandes")} className="mt-3 text-sm text-green-600 hover:underline">← Retour</button>
        </div>
      </main>
    </div>
  );

  const currentStep = getEtapeIndex(commande);
  const sousTotal   = commande.lignes.reduce((sum, l) => sum + l.prixUnitaire * l.qte, 0);
  const total       = sousTotal + (commande.fraisLivraison ?? 0);
  const fournisseur = commande.lignes[0]?.offre?.producteur?.utilisateur;
  const producteurId = commande.lignes[0]?.offre?.producteur?.id;
  const date        = new Date(commande.createdAt).toLocaleDateString("fr-FR");
  const reference   = `CMD-${String(commande.id).padStart(6, "0")}`;

  return (
    <div className="flex flex-col min-h-screen font-sans bg-gray-50">
      <TopBarMarket />

      <main className="flex-grow px-4 py-6 max-w-3xl mx-auto w-full">

        {/* Header — même style que CommandeModal */}
        <div className="px-6 py-4 bg-white border border-gray-200 rounded-xl mb-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-green-600">Bon de commande</h2>
              <p className="text-xs text-gray-400 mt-0.5">Passée le {date}</p>
            </div>
            <div className="flex items-center gap-3">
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
          {/* Bouton payer — ligne séparée, bien visible */}
          {commande.statut === "validee" && commande.fraisLivraison > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <button onClick={() => setPaiementOpen(true)}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-2.5 rounded-lg text-sm transition w-full justify-center">
                <CreditCard size={15} /> Payer la commande — {total.toLocaleString()} FCFA
              </button>
            </div>
          )}
        </div>

        <div className="space-y-4">

          {/* Suivi de commande */}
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
                    <React.Fragment key={etape.key}>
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

          {/* Rejeté / Annulé */}
          {(commande.statut === "rejetee" || commande.statut === "annulee") && (
            <div className="bg-white rounded-xl border border-gray-100 p-4 flex items-start gap-3">
              <div className="bg-red-50 p-1.5 rounded-lg"><XCircle size={15} className="text-red-500" /></div>
              <div>
                <p className="font-semibold text-gray-700 text-sm">Commande {commande.statut === "rejetee" ? "rejetée" : "annulée"}</p>
                <p className="text-xs text-gray-400 mt-0.5">Vous pouvez passer une nouvelle commande depuis la marketplace.</p>
              </div>
            </div>
          )}

          {/* Infos producteur */}
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="bg-gray-50 p-1.5 rounded-lg"><User size={15} className="text-gray-500" /></div>
              <span className="font-semibold text-gray-700 text-sm">Informations producteur</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gray-100 overflow-hidden flex-shrink-0">
                <img src={fournisseur?.photo ?? `https://ui-avatars.com/api/?name=${fournisseur?.prenom}+${fournisseur?.nom}&background=e8f5e9&color=2d6a2d&size=64`}
                  alt="producteur" className="w-full h-full object-cover" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-800">{fournisseur?.prenom} {fournisseur?.nom}</p>
                {(fournisseur as any)?.telephone && (
                  <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                    <Phone size={11} /> {(fournisseur as any).telephone}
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
            {commande.dateLivraison && (
              <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                <Truck size={11} /> Livraison prévue le {new Date(commande.dateLivraison).toLocaleDateString("fr-FR")}
              </p>
            )}
          </div>

          {/* Frais de livraison */}
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="bg-gray-50 p-1.5 rounded-lg"><Truck size={15} className="text-gray-500" /></div>
              <span className="font-semibold text-gray-700 text-sm">Frais de livraison</span>
            </div>
            <div className="flex items-center justify-between border border-gray-200 rounded-lg px-4 py-2.5 text-xs text-gray-400">
              {commande.fraisLivraison > 0
                ? <span className="font-semibold text-gray-700">{commande.fraisLivraison.toLocaleString()} FCFA</span>
                : <span>À déterminer par le producteur</span>
              }
              {commande.fraisLivraison === 0 && <Lock size={13} className="text-gray-300" />}
            </div>
          </div>

          {/* Récapitulatif commande */}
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
                <span className="text-gray-400 flex items-center gap-1">Frais de livraison {commande.fraisLivraison === 0 && <Lock size={10} />}</span>
                <span className="font-medium">{commande.fraisLivraison > 0 ? `${commande.fraisLivraison.toLocaleString()} FCFA` : "À déterminer"}</span>
              </div>
              <div className="flex gap-8 mt-1">
                <span className="font-bold text-gray-700 text-sm">Total</span>
                <span className="font-bold text-green-600 text-sm">{commande.fraisLivraison > 0 ? `${total.toLocaleString()} FCFA` : `${sousTotal.toLocaleString()} FCFA +`}</span>
              </div>
            </div>
          </div>

          {/* Bouton confirmer réception */}
          {commande.statut === "payee" && commande.paiement?.statut !== "rembourse" && (
            <div className="flex justify-end gap-3 px-6 py-4 bg-white border border-gray-200 rounded-xl">
              <button onClick={() => setConfirmOpen(true)}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white font-semibold px-5 py-2 rounded-lg text-sm transition">
                <CheckCircle size={14} /> Confirmer la réception
              </button>
            </div>
          )}

          {/* Bannière d'invitation à laisser un avis — mise en avant après réception confirmée */}
          {commande.statut === "payee" && commande.paiement?.statut === "rembourse" && (
            <div
              onClick={() => setAvisOpen(true)}
              className="cursor-pointer group bg-gradient-to-r from-yellow-400 to-amber-400 hover:from-yellow-500 hover:to-amber-500 rounded-2xl p-5 flex items-center gap-4 shadow-md transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5"
            >
              {/* Étoiles animées */}
              <div className="flex-shrink-0 flex flex-col items-center gap-1">
                <div className="w-12 h-12 rounded-full bg-white/30 flex items-center justify-center">
                  <Star size={26} className="fill-white text-white" />
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <p className="font-extrabold text-yellow-900 text-sm leading-tight">
                  Évaluez votre expérience !
                </p>
                <p className="text-yellow-800/80 text-xs mt-0.5 leading-relaxed">
                  Votre avis aide d'autres acheteurs à choisir leurs producteurs.
                  Ça prend 10 secondes.
                </p>
                <div className="flex gap-0.5 mt-2">
                  {[1,2,3,4,5].map((s) => (
                    <Star key={s} size={13} className="fill-yellow-900/30 text-yellow-900/30 group-hover:fill-yellow-900/50 group-hover:text-yellow-900/50 transition" />
                  ))}
                </div>
              </div>

              <div className="flex-shrink-0 bg-yellow-900/20 group-hover:bg-yellow-900/30 rounded-xl px-3 py-2 transition">
                <p className="text-yellow-900 font-extrabold text-xs whitespace-nowrap">
                  Donner mon avis →
                </p>
              </div>
            </div>
          )}

          <button onClick={() => navigate("/buyer/commandes")}
            className="w-full text-center text-xs text-gray-400 hover:text-green-600 transition py-2">
            ← Retour à mes commandes
          </button>
        </div>
      </main>

      <Footer />

      <PaiementModal
        open={paiementOpen}
        onClose={() => setPaiementOpen(false)}
        montant={total}
        reference={reference}
        commandeId={commande.id}
        onSuccess={() => {
          setPaiementOpen(false);
          // Rafraîchir la commande pour afficher le nouveau statut
          api.get(`/commandes/${id}`).then((res) => setCommande(res.data));
        }}
      />
      <ConfirmReceptionModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        commandeId={commande.id}
        reference={reference}
        onSuccess={() => {
          api.get(`/commandes/${id}`).then((res) => setCommande(res.data));
        }}
        onLaisserAvis={() => setAvisOpen(true)}
      />
      <AvisModal
        open={avisOpen}
        onClose={() => setAvisOpen(false)}
        producteur={{
          producteurId: producteurId ?? 0,
          nom: fournisseur?.nom ?? "",
          prenom: fournisseur?.prenom ?? "",
          photo: fournisseur?.photo,
          commandeId: commande.id,
        }}
      />
    </div>
  );
};

export default DetailCommande;
