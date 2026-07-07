import React from "react";
import { Heart } from "lucide-react";
import type { Category } from "./types";

interface Props {
  category: Category;
  selected?: boolean;
  onClick?: () => void;
}

const CategoryCard: React.FC<Props> = ({ category, selected = false, onClick }) => {
  return (
    <div
      onClick={onClick}
      className={`bg-white border overflow-hidden cursor-pointer hover:shadow-md transition-shadow duration-200 flex flex-col
        ${selected ? "border-[#2d6a2d] ring-1 ring-[#2d6a2d]" : "border-gray-200"}`}
    >
      {/* Ligne du haut : Voir + cœur */}
      <div className="flex items-center justify-between px-2 pt-2 pb-1">
        <button
          className={`text-xs font-medium w-[40px] h-[44px] flex items-center justify-center transition
            ${selected ? "bg-[#2d6a2d] text-white" : "bg-gray-200 text-gray-700 hover:bg-gray-300"}`}
          onClick={(e) => e.stopPropagation()}
        >
          Voir
        </button>
        <button
          className="text-gray-400 hover:text-red-500 transition"
          onClick={(e) => e.stopPropagation()}
        >
          <Heart size={16} strokeWidth={1.5} />
        </button>
      </div>

      {/* Image carrée */}
      <div className="px-2">
        <div className="w-full h-36 overflow-hidden bg-gray-100">
          <img
            src={category.image}
            alt={category.name}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Texte */}
      <div className="px-2 pt-1.5 pb-2 flex flex-col gap-0.5">
        <h3 className={`font-bold text-xs truncate ${selected ? "text-[#2d6a2d]" : "text-gray-900"}`}>
          {category.name}
        </h3>
      </div>
    </div>
  );
};

export default CategoryCard;
