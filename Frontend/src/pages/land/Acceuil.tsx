import { useNavigate } from "react-router-dom";
import TopBar from "../../components/layouts/Topbar";
import TopBarMarket from "../../components/layouts/TopbarMarket";
import Footer from "../../components/layouts/Footer";
import homeimg from "../../components/assets/homeimg.png";
import Image1 from "../../components/assets/Image1.png";
import agro from "../../components/assets/agro.jpg";
import femme from "../../components/assets/femme telephone.png";
import dan from "../../components/assets/dan-meyers-IQVFVH0ajag-unsplash.jpg";
import img56 from "../../components/assets/56513302_804.jpg";
import { useAuthStore } from "../../store/authStore";

function Acceuil() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const connected = isAuthenticated();

  // Destination principale selon le rôle
  const primaryAction = () => {
    if (!connected) return navigate("/marketplace");
    if (user?.role === "producteur")    return navigate("/seller/dashboard");
    if (user?.role === "administrateur") return navigate("/admin/dashboard");
    return navigate("/marketplace");
  };

  const secondaryAction = () => {
    if (!connected) return navigate("/register");
    if (user?.role === "acheteur") return navigate("/buyer/commandes");
    return navigate("/seller/produits");
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-white">
      {connected ? <TopBarMarket /> : <TopBar />}

      {/* ── HERO ── */}
      <section className="flex flex-col md:flex-row items-center bg-[#F1F9F1] px-4 sm:px-8 md:px-20 py-10 md:py-14 gap-8 md:gap-10">
        <div className="flex-1 max-w-xl w-full">
          {connected && (
            <p className="text-sm font-semibold text-[#2d6a2d] mb-2">
              👋 Bonjour, {user?.prenom} !
            </p>
          )}
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-gray-900 leading-tight mb-4">
            AgroBenin, la plateforme du{" "}
            <br className="hidden sm:block" />
            marché agricole Béninois
          </h1>
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed mb-8 text-justify">
            Une solution numérique qui facilite la mise en relation entre
            producteurs et acheteurs, avec des transactions simples, une
            commercialisation rapide des produits vivriers et adaptées au
            contexte local.
          </p>
          <div className="flex flex-wrap gap-3">
            {connected ? (
              <>
                <button
                  onClick={primaryAction}
                  className="px-5 py-2.5 bg-[#2d6a2d] text-white font-semibold rounded-md hover:bg-[#245224] transition text-sm"
                >
                  {user?.role === "acheteur" ? "MARKETPLACE" :
                   user?.role === "producteur" ? "MON TABLEAU DE BORD" : "ADMINISTRATION"}
                </button>
                <button
                  onClick={secondaryAction}
                  className="px-5 py-2.5 border-2 border-[#2d6a2d] text-[#2d6a2d] font-semibold rounded-md hover:bg-[#2d6a2d] hover:text-white transition text-sm"
                >
                  {user?.role === "acheteur" ? "MES COMMANDES" : "MES PRODUITS"}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => navigate("/register")}
                  className="px-5 py-2.5 border-2 border-[#2d6a2d] text-[#2d6a2d] font-semibold rounded-md hover:bg-[#2d6a2d] hover:text-white transition text-sm"
                >
                  VENDRE
                </button>
                <button
                  onClick={() => navigate("/marketplace")}
                  className="px-5 py-2.5 bg-[#2d6a2d] text-white font-semibold rounded-md hover:bg-[#245224] transition text-sm"
                >
                  ACHETER
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex-1 flex justify-center md:justify-end w-full">
          <div className="w-full max-w-sm md:w-4/5 aspect-[4/3] overflow-hidden rounded-xl shadow-md">
            <img src={homeimg} alt="Marché agricole" className="w-full h-full object-cover" />
          </div>
        </div>
      </section>

      {/* ── FONCTIONNALITÉS ── */}
      <section className="py-12 md:py-16 px-4 sm:px-8 md:px-20 bg-white">
        <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-center text-gray-900 mb-2">
          Découvrez les fonctionnalités de{" "}
          <span className="text-[#2d6a2d]">AgroBenin</span>
        </h2>
        <div className="w-16 h-1 bg-[#2d6a2d] mx-auto mb-10 rounded-full" />

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {/* Carte 1 */}
          <div className="flex flex-col border border-gray-200 rounded-xl overflow-hidden">
            <div className="w-full aspect-[4/3] overflow-hidden">
              <img src={Image1} alt="Publiez vos récoltes" className="w-full h-full object-cover" />
            </div>
            <div className="p-6 flex flex-col flex-1">
              <h3 className="text-base font-bold text-gray-900 mb-2">
                Publiez et vendez vos récoltes
              </h3>
              <p className="text-gray-500 text-sm leading-relaxed flex-1 text-justify">
                Publiez vos produits agricoles en quelques clics et accédez
                rapidement à des acheteurs potentiels.
              </p>
              <a href="/register" className="mt-4 text-sm font-semibold text-[#2d6a2d] hover:underline">
                Commencer à vendre →
              </a>
            </div>
          </div>

          {/* Carte 2 */}
          <div className="flex flex-col border border-gray-200 rounded-xl overflow-hidden">
            <div className="w-full aspect-[4/3] overflow-hidden">
              <img src={dan} alt="Achetez sans vous déplacer" className="w-full h-full object-cover" />
            </div>
            <div className="p-6 flex flex-col flex-1">
              <h3 className="text-base font-bold text-gray-900 mb-2">
                Achetez sans vous déplacer
              </h3>
              <p className="text-gray-500 text-sm leading-relaxed flex-1 text-justify">
                Plus besoin du bouche à oreilles pour chercher un producteur.
                Accédez aux meilleures offres agricoles, comparez et commandez
                sans vous déplacer.
              </p>
              <a href="/marketplace" className="mt-4 text-sm font-semibold text-[#2d6a2d] hover:underline">
                Passer vos commandes →
              </a>
            </div>
          </div>

          {/* Carte 3 */}
          <div className="flex flex-col border border-gray-200 rounded-xl overflow-hidden">
            <div className="w-full aspect-[4/3] overflow-hidden">
              <img src={img56} alt="Transactions sécurisées" className="w-full h-full object-cover" />
            </div>
            <div className="p-6 flex flex-col flex-1">
              <h3 className="text-base font-bold text-gray-900 mb-2">
                Transactions sécurisées
              </h3>
              <p className="text-gray-500 text-sm leading-relaxed flex-1 text-justify">
                Effectuez vos paiements en toute confiance grâce à un système de
                validation des commandes et de sécurisation des transactions
                jusqu'à la confirmation de leur réception.
              </p>
              <a href="/register" className="mt-4 text-sm font-semibold text-[#2d6a2d] hover:underline">
                S'inscrire →
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── COMMENT VENDRE + ACHETER ── */}
      <section className="py-12 md:py-16 px-4 sm:px-8 md:px-20 bg-[#F1F9F1]">
        <div className="max-w-5xl mx-auto flex flex-col gap-12 md:gap-16">

          {/* Comment vendre */}
          <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12">
            <div className="flex-1 w-full">
              <h2 className="text-xl md:text-2xl font-extrabold text-gray-900 mb-4">
                Comment vendre sur AgroBenin
              </h2>
              <p className="text-gray-600 text-sm leading-relaxed mb-6 text-justify">
                Publiez des produits en renseignant les informations essentielles
                telles que le prix, la quantité et la description, afin de les
                rendre visibles aux acheteurs. Les commandes sont ensuite reçues
                directement via la plateforme, puis validées selon la
                disponibilité. Après préparation et livraison du produit, la
                transaction est finalisée dès la confirmation de réception par
                l'acheteur, assurant un échange simple et sécurisé entre les deux
                parties.
              </p>
              <button
                onClick={() => navigate("/register")}
                className="px-6 py-2.5 bg-gray-900 text-white text-sm font-semibold rounded-md hover:bg-[#2d6a2d] transition"
              >
                Voir plus
              </button>
            </div>
            <div className="flex-1 flex justify-center">
              <div className="w-full max-w-md aspect-[5/4] overflow-hidden rounded-xl shadow-md">
                <img src={agro} alt="Comment vendre" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>

          {/* Séparateur discret */}
          <div className="border-t border-[#c8e6c8]" />

          {/* Comment acheter */}
          <div className="flex flex-col md:flex-row-reverse items-center gap-8 md:gap-12">
            <div className="flex-1 w-full">
              <h2 className="text-xl md:text-2xl font-extrabold text-gray-900 mb-4">
                Comment acheter sur AgroBenin
              </h2>
              <p className="text-gray-600 text-sm leading-relaxed mb-6 text-justify">
                Recherchez un produit agricole via la barre de recherche ou les
                catégories disponibles, parcourez les différentes offres proposées
                par les producteurs, puis sélectionnez le produit souhaité pour
                passer commande. Une fois la commande validée par le producteur,
                le paiement s'effectue via Mobile Money et reste sécurisé jusqu'à
                la confirmation de réception du produit, garantissant une
                transaction fiable et transparente.
              </p>
              <button
                onClick={() => navigate("/marketplace")}
                className="px-6 py-2.5 bg-gray-900 text-white text-sm font-semibold rounded-md hover:bg-[#2d6a2d] transition"
              >
                Voir plus
              </button>
            </div>
            <div className="flex-1 flex justify-center">
              <div className="w-full max-w-md aspect-[5/4] overflow-hidden rounded-xl shadow-md">
                <img src={femme} alt="Comment acheter" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ── CITATION CTA ── */}
      <section className="py-14 md:py-20 px-4 sm:px-8 md:px-20 bg-white text-center">
        <blockquote className="text-xl sm:text-2xl md:text-3xl font-extrabold text-gray-900 max-w-3xl mx-auto leading-snug mb-8 md:mb-10">
          "Une seule plateforme pour faciliter l'achat, la vente et les échanges dans le secteur agricole."
        </blockquote>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={() => navigate("/marketplace")}
            className="px-5 py-2.5 border-2 border-gray-900 text-gray-900 font-semibold text-sm rounded-md hover:bg-gray-900 hover:text-white transition"
          >
            VISITER LA MARKETPLACE
          </button>
          {!connected && (
            <button
              onClick={() => navigate("/register")}
              className="px-5 py-2.5 bg-[#2d6a2d] text-white font-semibold text-sm rounded-md hover:bg-[#245224] transition"
            >
              S'INSCRIRE
            </button>
          )}
          {connected && (
            <button
              onClick={primaryAction}
              className="px-5 py-2.5 bg-[#2d6a2d] text-white font-semibold text-sm rounded-md hover:bg-[#245224] transition"
            >
              {user?.role === "acheteur" ? "MES COMMANDES" :
               user?.role === "producteur" ? "MON TABLEAU DE BORD" : "ADMINISTRATION"}
            </button>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}

export default Acceuil;
