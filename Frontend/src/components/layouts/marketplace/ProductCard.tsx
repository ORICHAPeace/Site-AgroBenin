import React from "react";
import { ShoppingCart } from "lucide-react";
import StarRating from "./StarRating";
import type { Product } from "./types";

interface Props {
  product: Product;
  onClick: (product: Product) => void;
}

const ProductCard: React.FC<Props> = ({ product, onClick }) => {
  return (
    <div
      className="bg-white border border-gray-200 overflow-hidden cursor-pointer hover:shadow-md transition-shadow duration-200 flex flex-col"
      onClick={() => onClick(product)}
    >
      {/* Ligne du haut : Voir + icône panier */}
      <div className="flex items-center justify-between px-2 pt-2 pb-1">
        <button
          className="bg-gray-200 text-gray-700 text-xs font-medium w-[40px] h-[44px] flex items-center justify-center hover:bg-gray-300 transition"
          onClick={(e) => e.stopPropagation()}
        >
          Voir
        </button>
        <button
          className="text-gray-700 hover:text-[#2d6a2d] transition"
          onClick={(e) => e.stopPropagation()}
        >
          <ShoppingCart size={18} strokeWidth={1.5} />
        </button>
      </div>

      {/* Image — même hauteur que CategoryCard */}
      <div className="px-2">
        <div className="w-full h-36 overflow-hidden bg-gray-100">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Texte */}
      <div className="px-2 pt-1.5 pb-2 flex flex-col gap-0.5">
        <h3 className="font-bold text-gray-900 text-xs truncate">{product.name}</h3>
        <p className="text-gray-400 text-xs truncate">{product.description}</p>

        {/* Étoiles dynamiques */}
        {product.rating > 0 ? (
          <StarRating rating={product.rating} showValue size={12} />
        ) : (
          <span className="text-[10px] text-gray-300 italic">Aucun avis</span>
        )}

        <p className="text-blue-500 font-bold text-xs">{product.price}</p>
      </div>
    </div>
  );
};

export default ProductCard;
