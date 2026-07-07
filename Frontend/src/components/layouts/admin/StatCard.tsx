import React from "react";

interface Props {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  bg: string;
  border: string;
  evolution?: string;
  positif?: boolean;
}

const StatCard: React.FC<Props> = ({ label, value, icon, color, bg, border, evolution, positif }) => (
  <div className={`bg-white rounded-2xl border ${border} shadow-sm p-5 flex flex-col gap-3`}>
    <div className="flex items-start justify-between">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${bg} ${color}`}>
        {icon}
      </div>
      {evolution && (
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
          positif ? "bg-green-50 text-green-600" : "bg-red-50 text-red-500"
        }`}>
          {evolution}
        </span>
      )}
    </div>
    <div>
      <p className="text-2xl font-extrabold text-gray-900">{value}</p>
      <p className="text-xs text-gray-400 mt-0.5">{label}</p>
    </div>
  </div>
);

export default StatCard;