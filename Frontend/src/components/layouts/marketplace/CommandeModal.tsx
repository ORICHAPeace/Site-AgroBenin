import React, { useState } from "react";import {
  X, ShoppingCart, User, MapPin, Truck, Info, Lock,
  Calendar, Navigation, CheckCircle,
} from "lucide-react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { DEFAULT_IMAGE } from "../../../services/defaults";
import { useAuthStore } from "../../../store/authStore";
import { departements } from "../../../data/benin";
import api from "../../../services/api";
import type { PanierItem } from "../../../store/panierStore";

// Fix icône Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function MapClickHandler({ onSelect }: { onSelect: (lat: number, lng: number) => void }) {
  useMapEvents({ click(e) { onSelect(e.latlng.lat, e.latlng.lng); } });
  return null;
}

const inp = "w-full border rounded-lg px-3 py-2 text-xs outline-none focus:border-green-400 transition border-gray-200";

// ── Types exportés ───────────────────────────────────────────
export interface GroupeCommande {
  nom: string;
  items: PanierItem[];
  originalIndex: number;  // index permanent dans la pile initiale (0-based)
  originalTotal: number;  // total permanent
}

export interface CommandeStackProps {
  groupes: GroupeCommande[];
  onClose: () => void;         // ferme tout
  onGroupeSuccess: () => void; // retire le groupe du dessus
  onGroupeSkip: () => void;    // ignore le groupe du dessus
}

// ── Formulaire d'une commande (contenu interne) ──────────────
interface FormulaireProps {
  items: PanierItem[];
  producteurNom: string;
  onSuccess: () => void;
  onSkip: () => void;
  isLast: boolean;
}

const FormulaireCommande: React.FC<FormulaireProps> = ({
  items, producteurNom, onSuccess, onSkip, isLast,
}) => {
  const { user } = useAuthStore();

  const [destinataire, setDestinataire] = useState(user ? `${user.prenom} ${user.nom}` : "");
  const [telephone, setTelephone]       = useState(user?.telephone ?? "");
  const [departement, setDepartement]   = useState("");
  const [ville, setVille]               = useState("");
  const [quartier, setQuartier]         = useState("");
  const [repere, setRepere]             = useState("");
  const [coords, setCoords]             = useState<{ lat: number; lng: number } | null>(null);
  const [reverseAddr, setReverseAddr]   = useState("");
  const [showMap, setShowMap]           = useState(false);
  const [errors, setErrors]             = useState<Record<string, string>>({});
  const [sending, setSending]           = useState(false);
  const [success, setSuccess]           = useState(false);

  const villes   = departement ? departements[departement] ?? [] : [];
  const sousTotal = items.reduce((s, i) => s + i.offre.prixUnitaire * i.qte, 0);
  const today    = new Date().toLocaleDateString("fr-FR");

  const handleMapSelect = async (lat: number, lng: number) => {
    setCoords({ lat, lng });
    try {
      const res  = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=fr`);
      const data = await res.json();
      setReverseAddr(data.display_name ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      const city = data.address?.city ?? data.address?.town ?? data.address?.village ?? "";
      if (city) setVille(city);
    } catch {
      setReverseAddr(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    }
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!destinataire) e.destinataire = "Requis";
    if (!telephone)    e.telephone    = "Requis";
    if (!departement)  e.departement  = "Requis";
    if (!ville)        e.ville        = "Requis";
    if (!quartier)     e.quartier     = "Requis";
    if (!coords && !repere) e.repere  = "Requis si vous n'avez pas épinglé votre position";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSending(true);
    try {
      const adresseLivraison = [quartier, ville, departement, repere].filter(Boolean).join(", ");
      await api.post("/commandes", {
        adresseLivraison,
        destinataire,
        telephone,
        coords: coords ?? undefined,
        offreIds: items.map((i) => i.offre.id),
      });
      setSuccess(true);
      setTimeout(() => onSuccess(), 1600);
    } catch (err: any) {
      alert(err.response?.data?.message ?? "Erreur lors de l'envoi de la commande.");
    } finally {
      setSending(false);
    }
  };

  if (success) {
    return (
      <>
        <div className="flex-1 flex flex-col items-center justify-center gap-3 py-16 px-8 text-center">
          <div className="w-14 h-14 rounded-full bg-green-50 border-2 border-green-200 flex items-center justify-center">
            <CheckCircle className="w-7 h-7 text-green-600" />
          </div>
          <h3 className="text-lg font-bold text-gray-800">Commande envoyée !</h3>
          <p className="text-sm text-gray-500 max-w-xs">
            Votre commande chez <strong>{producteurNom}</strong> a été transmise.
          </p>
        </div>
        {/* Footer carré identique au header pour que le bas soit droit */}
        <div className="px-6 py-4 bg-white border-t border-gray-200 rounded-b-xl" />
      </>
    );
  }

  return (
    <>
      <div className="overflow-y-auto flex-1 px-6 py-5 space-y-4">

        {/* Producteur */}
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="bg-gray-50 p-1.5 rounded-lg"><User size={15} className="text-gray-500" /></div>
            <span className="font-semibold text-gray-700 text-sm">Producteur</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center font-bold text-green-700 text-sm flex-shrink-0">
              {producteurNom.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-bold text-gray-800">{producteurNom}</p>
              <p className="text-xs text-gray-400">{items.length} article{items.length > 1 ? "s" : ""}</p>
            </div>
            <div className="ml-auto text-right text-xs text-gray-400">
              <p className="flex items-center gap-1 justify-end"><Calendar size={11} /> {today}</p>
            </div>
          </div>
        </div>

        {/* Adresse */}
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="bg-gray-50 p-1.5 rounded-lg"><MapPin size={15} className="text-gray-500" /></div>
              <span className="font-semibold text-gray-700 text-sm">Adresse de livraison</span>
            </div>
            <button type="button" onClick={() => setShowMap(v => !v)}
              className="flex items-center gap-1.5 text-xs text-green-600 border border-green-200 px-3 py-1.5 rounded-lg hover:bg-green-50 transition">
              <Navigation size={12} />
              {showMap ? "Masquer" : "Localiser sur la carte"}
            </button>
          </div>

          {showMap && (
            <div className="mb-4 rounded-xl overflow-hidden border border-gray-200">
              <MapContainer center={[6.3654, 2.4183]} zoom={12} style={{ height: "180px", width: "100%" }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap" />
                <MapClickHandler onSelect={handleMapSelect} />
                {coords && <Marker position={[coords.lat, coords.lng]} />}
              </MapContainer>
              {reverseAddr && (
                <div className="px-3 py-2 bg-green-50 text-xs text-green-700 flex items-start gap-1.5">
                  <MapPin size={11} className="mt-0.5 flex-shrink-0" /><span>{reverseAddr}</span>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Destinataire <span className="text-red-400">*</span></label>
              <input type="text" placeholder="Ex : Jean Ahouansou" value={destinataire}
                onChange={(e) => setDestinataire(e.target.value)}
                className={`${inp} ${errors.destinataire ? "!border-red-300" : ""}`} />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Téléphone <span className="text-red-400">*</span></label>
              <input type="tel" placeholder="+229 00 00 00 00" value={telephone}
                onChange={(e) => setTelephone(e.target.value)}
                className={`${inp} ${errors.telephone ? "!border-red-300" : ""}`} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-3">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Département <span className="text-red-400">*</span></label>
              <select value={departement} onChange={(e) => { setDepartement(e.target.value); setVille(""); }}
                className={`${inp} bg-white ${errors.departement ? "!border-red-300" : ""}`}>
                <option value="">Choisir un département</option>
                {Object.keys(departements).map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Commune / Ville <span className="text-red-400">*</span></label>
              <select value={ville} disabled={!departement} onChange={(e) => setVille(e.target.value)}
                className={`${inp} bg-white disabled:opacity-50 ${errors.ville ? "!border-red-300" : ""}`}>
                <option value="">Choisir une commune</option>
                {villes.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
          </div>

          <div className="mt-3">
            <label className="text-xs text-gray-400 mb-1 block">Quartier <span className="text-red-400">*</span></label>
            <input type="text" placeholder="Ex : Akpakpa, Cadjehoun..." value={quartier}
              onChange={(e) => setQuartier(e.target.value)}
              className={`${inp} ${errors.quartier ? "!border-red-300" : ""}`} />
          </div>

          <div className="mt-3">
            <label className="text-xs text-gray-400 mb-1 block">
              Point de repère {!coords && <span className="text-red-400">*</span>}
            </label>
            <input type="text" placeholder="Ex : Près du marché Dantokpa..." value={repere}
              onChange={(e) => setRepere(e.target.value)}
              className={`${inp} ${errors.repere ? "!border-red-300" : ""}`} />
            {errors.repere
              ? <p className="text-[10px] text-red-400 mt-1">{errors.repere}</p>
              : <p className="text-[10px] text-gray-400 mt-1">{coords ? "Optionnel — position épinglée" : "Obligatoire si vous n'utilisez pas la carte"}</p>
            }
          </div>
        </div>

        {/* Frais */}
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="bg-gray-50 p-1.5 rounded-lg"><Truck size={15} className="text-gray-500" /></div>
            <span className="font-semibold text-gray-700 text-sm">Frais de livraison</span>
          </div>
          <div className="flex items-center justify-between border border-gray-200 rounded-lg px-4 py-2.5 text-xs text-gray-400">
            <span>À déterminer par le producteur</span>
            <Lock size={13} className="text-gray-300" />
          </div>
        </div>

        {/* Articles */}
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="bg-gray-50 p-1.5 rounded-lg"><ShoppingCart size={15} className="text-gray-500" /></div>
            <span className="font-semibold text-gray-700 text-sm">Articles ({items.length})</span>
          </div>
          <div className="space-y-2">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                <img src={item.offre.image ?? DEFAULT_IMAGE} alt={item.offre.libelle} className="w-10 h-10 rounded object-cover flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-gray-800 truncate">{item.offre.libelle}</p>
                  <p className="text-xs text-gray-400">{item.offre.prixUnitaire} F/{item.offre.unite} × {item.qte}</p>
                </div>
                <span className="text-xs font-bold text-gray-700">{(item.offre.prixUnitaire * item.qte).toLocaleString()} F</span>
              </div>
            ))}
          </div>
          <div className="mt-3 pt-2 border-t border-gray-100 flex justify-end text-xs">
            <span className="font-bold text-green-700">{sousTotal.toLocaleString()} FCFA +</span>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
          <div className="flex items-center gap-2 mb-1">
            <Info size={14} className="text-blue-500" />
            <span className="font-semibold text-blue-700 text-xs">À savoir</span>
          </div>
          <ul className="text-xs text-blue-500 space-y-0.5 list-disc list-inside">
            <li>Votre commande sera confirmée par le producteur sous 24h.</li>
            <li>Le paiement s'effectue via Mobile Money après confirmation.</li>
          </ul>
        </div>
      </div>

      {/* Footer */}
      <div className="flex justify-end gap-3 px-6 py-4 bg-white border-t border-gray-200 rounded-b-xl">
        <button onClick={onSkip}
          className="px-5 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-100 transition">
          {isLast ? "Annuler" : "Ignorer cette commande"}
        </button>
        <button onClick={handleSubmit} disabled={sending}
          className="px-7 py-2 text-sm bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition disabled:opacity-60">
          {sending ? "Envoi en cours..." : "Passer la commande"}
        </button>
      </div>
    </>
  );
};

// ── Conteneur principal : pile de modals ─────────────────────
const CommandeStack: React.FC<CommandeStackProps> = ({
  groupes, onClose, onGroupeSuccess, onGroupeSkip,
}) => {
  if (groupes.length === 0) return null;

  const total = groupes.length;
  // Le PREMIER élément (index 0) est le modal actif (avant-plan)

  // Générer une référence stable par groupe (une seule fois au montage)
  const references = React.useMemo(
    () => groupes.map((_, i) => `BC-${Date.now().toString().slice(-6)}${i}`),
    [groupes.length]
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Overlay unique */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Tous les modals rendus ensemble dans le même contexte */}
      {groupes.map((groupe, idx) => {
        const profondeur = idx; // 0 = avant-plan, 1 = derrière, etc.
        const isActif    = idx === 0;
        const decalage   = profondeur * 10;
        const scale      = 1 - profondeur * 0.04;
        const brightness = 1 - profondeur * 0.25;
        // Numéros permanents (ne changent pas quand la pile se réduit)
        const numBadge   = groupe.originalIndex + 1;
        const numTotal   = groupe.originalTotal;

        return (
          <div
            key={`${groupe.nom}-${idx}`}
            className="absolute bg-gray-50 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col rounded-t-xl transition-all duration-300"
            style={{
              transform:  `translateY(${decalage}px) translateX(${decalage}px) scale(${scale})`,
              filter:     `brightness(${brightness})`,
              zIndex:     10 + (total - idx), // index 0 = z-index le plus élevé
              pointerEvents: isActif ? "auto" : "none",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-gray-200">
              <div className="flex items-center gap-3">
                {/* Badge numéroté */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-extrabold flex-shrink-0 shadow-sm ${
                  isActif
                    ? "bg-green-600 text-white ring-2 ring-green-200"
                    : "bg-gray-200 text-gray-500"
                }`}>
                  {numBadge}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-green-600">Bon de commande</h2>
                    {numTotal > 1 && (
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isActif ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-400"
                      }`}>
                        {numBadge} / {numTotal}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5 font-semibold">{references[idx]}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {/* Indicateur de pile — pastilles */}
                {numTotal > 1 && (
                  <div className="flex gap-1.5 items-center">
                    {Array.from({ length: numTotal }).map((_, i) => {
                      const estActif   = i === groupe.originalIndex && isActif;
                      const estFait    = groupes.every(g => g.originalIndex !== i); // déjà retiré de la pile
                      return (
                        <div key={i}
                          className={`rounded-full transition-all duration-300 ${
                            estActif
                              ? "w-4 h-4 bg-green-600 ring-2 ring-green-200 flex items-center justify-center"
                              : estFait
                              ? "w-3 h-3 bg-green-300"
                              : "w-3 h-3 bg-gray-200"
                          }`}
                        >
                          {estActif && (
                            <span className="text-[8px] font-bold text-white leading-none">{i + 1}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
                {isActif && (
                  <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
                    <X size={22} />
                  </button>
                )}
              </div>
            </div>

            {/* Contenu — seulement le modal actif est interactif */}
            {isActif && (
              <FormulaireCommande
                items={groupe.items}
                producteurNom={groupe.nom}
                onSuccess={onGroupeSuccess}
                onSkip={onGroupeSkip}
                isLast={total === 1}
              />
            )}

            {/* Les modals derrière montrent juste un aperçu */}
            {!isActif && (
              <div className="flex-1 px-6 py-4 overflow-hidden">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center font-bold text-gray-500 text-sm flex-shrink-0">
                    {numBadge}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-500">{groupe.nom}</p>
                    <p className="text-xs text-gray-400">{groupe.items.length} article{groupe.items.length > 1 ? "s" : ""} · En attente</p>
                  </div>
                  <span className="ml-auto text-[10px] font-bold bg-gray-100 text-gray-400 px-2 py-0.5 rounded-full">
                    {numBadge} / {numTotal}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {groupe.items.slice(0, 3).map((item) => (
                    <div key={item.id} className="flex items-center gap-2 opacity-60">
                      <img src={item.offre.image ?? DEFAULT_IMAGE} className="w-7 h-7 rounded object-cover" alt="" />
                      <span className="text-xs text-gray-400 truncate">{item.offre.libelle}</span>
                      <span className="ml-auto text-xs text-gray-400 flex-shrink-0">
                        {(item.offre.prixUnitaire * item.qte).toLocaleString()} F
                      </span>
                    </div>
                  ))}
                  {groupe.items.length > 3 && (
                    <p className="text-[10px] text-gray-400 pl-9">+{groupe.items.length - 3} autre{groupe.items.length - 3 > 1 ? "s" : ""}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default CommandeStack;
