import React from "react";

interface PhoneInputProps {
  value: string;
  onChange: (value: string) => void;  // retourne "229" + les 10 chiffres
  error?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Champ téléphone Bénin.
 * Affiche le vrai drapeau du Bénin + "+229" fixe.
 * L'utilisateur saisit exactement 10 chiffres.
 * La valeur retournée via onChange est "229" + les 10 chiffres.
 */
const PhoneInput: React.FC<PhoneInputProps> = ({
  value,
  onChange,
  error,
  disabled = false,
  className = "",
}) => {
  // Extraire les 10 chiffres locaux depuis la valeur complète
  const localPart = value.startsWith("229") ? value.slice(3) : value;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
    onChange("229" + digits);
  };

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <div
        className={`flex items-center border rounded-lg overflow-hidden transition focus-within:ring-2 focus-within:ring-[#2d6a2d]/20 focus-within:border-[#2d6a2d] ${
          error ? "border-red-400 bg-red-50" : "border-gray-200 bg-white"
        } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
      >
        {/* Préfixe fixe : drapeau SVG du Bénin + indicatif */}
        <div className="flex items-center gap-2 px-3 py-2.5 bg-gray-50 border-r border-gray-200 flex-shrink-0 select-none">
          {/* Drapeau du Bénin : bande verte à gauche, jaune en haut à droite, rouge en bas à droite */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 900 600"
            className="w-5 h-[14px] flex-shrink-0"
            aria-label="Drapeau du Bénin"
          >
            {/* Bande verte (gauche, 1/3 de la largeur) */}
            <rect width="300" height="600" fill="#008751" />
            {/* Bande jaune (haut droite) */}
            <rect x="300" width="600" height="300" fill="#FCD116" />
            {/* Bande rouge (bas droite) */}
            <rect x="300" y="300" width="600" height="300" fill="#E8112D" />
          </svg>
          <span className="text-sm font-semibold text-gray-600">+229</span>
        </div>

        {/* Saisie des 10 chiffres */}
        <input
          type="tel"
          inputMode="numeric"
          pattern="[0-9]{10}"
          maxLength={10}
          placeholder="0000000000"
          value={localPart}
          onChange={handleChange}
          disabled={disabled}
          className="flex-1 px-3 py-2.5 text-sm text-gray-800 outline-none bg-transparent placeholder-gray-300 disabled:cursor-not-allowed"
        />
      </div>

      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
};

export default PhoneInput;
