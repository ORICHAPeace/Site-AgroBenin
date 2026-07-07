import Logo from "../assets/Logo.png";
import Image1 from "../assets/Image1.png";

interface AuthLayoutProps {
  children: React.ReactNode;
  onGoLogin: () => void;
  onGoRegister: () => void;
  activeTab: "login" | "register";
}

function AuthLayout({ children, onGoLogin, onGoRegister, activeTab }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex">
      {/* ── Panneau gauche — fixé à la hauteur de l'écran ── */}
      <div className="hidden md:flex w-2/5 sticky top-0 h-screen overflow-hidden flex-shrink-0">
        {/* Image de fond */}
        <img
          src={Image1}
          alt="fond agricole"
          className="absolute inset-0 w-full h-full object-cover"
        />
        {/* Overlay vert très transparent */}
        <div className="absolute inset-0" style={{ backgroundColor: 'rgba(220, 237, 220, 0.55)' }} />

        {/* Contenu au dessus de l'overlay */}
        <div className="relative z-10 w-full h-full flex flex-col p-10">
          {/* Logo grand en haut centré */}
          <div className="flex-1 flex items-start justify-center pt-10">
            <img src={Logo} alt="AGRO BENIN" style={{ width: '90%', maxWidth: '380px', height: 'auto' }} />
          </div>

          {/* Texte en bas */}
          <div className="flex justify-center" style={{ paddingBottom: '12rem', paddingLeft: '3rem' }}>
            <p style={{ fontFamily: 'inter, sans serif', fontSize: '2rem', fontStyle: 'italic', color: '#555', lineHeight: '3rem', textAlign: 'left' }}>
              Bienvenue<br />sur la plateforme<br />du Marché Agricole Béninois
            </p>
          </div>
        </div>
      </div>

      {/* ── Panneau droit — scrollable ── */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Navbar top */}
        <div className="flex justify-end items-center px-8 py-4 gap-4">
          <button
            onClick={onGoLogin}
            className={`font-medium transition ${
              activeTab === "login"
                ? "text-green-700 underline underline-offset-4"
                : "text-gray-700 hover:text-green-700"
            }`}
          >
            Se Connecter
          </button>
          <button
            onClick={onGoRegister}
            className={`px-5 py-2 rounded-lg font-medium transition ${
              activeTab === "register"
                ? "bg-green-700 text-white"
                : "bg-black text-white hover:bg-green-700"
            }`}
          >
            S'inscrire
          </button>
        </div>

        {/* Contenu du formulaire */}
        <div className="flex-1 flex items-center justify-center px-8 py-6">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;
