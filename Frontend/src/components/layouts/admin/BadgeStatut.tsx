import React from "react";

type Statut = "actif" | "inactif" | "en_attente" | "valide" | "rejete" | "suspendu";

const config: Record<Statut, { label: string; color: string }> = {
  actif:       { label: "Actif",        color: "bg-green-50 text-green-600 border-green-200" },
  inactif:     { label: "Inactif",      color: "bg-gray-100 text-gray-400 border-gray-200" },
  en_attente:  { label: "En attente",   color: "bg-yellow-50 text-yellow-600 border-yellow-200" },
  valide:      { label: "Validé",       color: "bg-blue-50 text-blue-600 border-blue-200" },
  rejete:      { label: "Rejeté",       color: "bg-red-50 text-red-500 border-red-200" },
  suspendu:    { label: "Suspendu",     color: "bg-orange-50 text-orange-500 border-orange-200" },
};

interface Props { statut: Statut; }

const BadgeStatut: React.FC<Props> = ({ statut }) => {
  const { label, color } = config[statut];
  return (
    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${color}`}>
      {label}
    </span>
  );
};

export default BadgeStatut;