import React from "react";

interface Props {
  rating: number;
  /** Affiche la note en chiffre à côté des étoiles */
  showValue?: boolean;
  /** Taille des étoiles en px (défaut 13) */
  size?: number;
}

const StarRating: React.FC<Props> = ({ rating, showValue = false, size = 13 }) => {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = rating >= star;
        const half   = !filled && rating >= star - 0.5;
        return (
          <svg
            key={star}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            className="flex-shrink-0"
          >
            {half ? (
              /* demi-étoile : moitié gauche remplie */
              <>
                <defs>
                  <linearGradient id={`half-${star}`}>
                    <stop offset="50%" stopColor="#facc15" />
                    <stop offset="50%" stopColor="transparent" />
                  </linearGradient>
                </defs>
                <polygon
                  points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"
                  fill={`url(#half-${star})`}
                  stroke="#facc15"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </>
            ) : (
              <polygon
                points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"
                fill={filled ? "#facc15" : "none"}
                stroke={filled ? "#facc15" : "#d1d5db"}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            )}
          </svg>
        );
      })}
      {showValue && rating > 0 && (
        <span className="text-[10px] text-gray-500 font-medium ml-0.5">
          {rating.toFixed(1)}
        </span>
      )}
    </div>
  );
};

export default StarRating;