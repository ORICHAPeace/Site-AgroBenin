import React, { useState, useEffect, useRef } from "react";
import TopBarMarket from "../../components/layouts/TopbarMarket";
import Footer from "../../components/layouts/Footer";
import ProductCard from "../../components/layouts/marketplace/ProductCard";
import ProductModal from "../../components/layouts/marketplace/ProductModal";
import CategoryCard from "../../components/layouts/marketplace/CategoryCard";
import type { Product, Category } from "../../components/layouts/marketplace/types";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import { DEFAULT_IMAGE } from "../../services/defaults";

const ITEMS_PER_PAGE = 14;

const Marketplace: React.FC = () => {
  const navigate     = useNavigate();
  const carouselRef  = useRef<HTMLDivElement>(null);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [currentPage, setCurrentPage]         = useState<number>(1);
  const [selectedCatId, setSelectedCatId]     = useState<number | null>(null);
  const [searchQuery, setSearchQuery]         = useState("");
  const [categories, setCategories]           = useState<Category[]>([]);
  const [products, setProducts]               = useState<Product[]>([]);
  const [loading, setLoading]                 = useState(true);

  // ── Chargement ──────────────────────────────────────────────
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [catsRes, offresRes] = await Promise.all([
          api.get("/categories"),
          api.get("/offres"),
        ]);

        setCategories(
          catsRes.data.map((c: any) => ({
            id: c.id,
            name: c.libelle,
            description: c.description ?? "",
            image: c.image ?? DEFAULT_IMAGE,
          }))
        );

        const rawProducts: Product[] = offresRes.data.map((o: any) => ({
          id: o.id,
          name: o.libelle,
          description: o.produit?.nom ?? "",
          rating: 0,
          price: `${o.prixUnitaire} f /${o.unite}`,
          priceRaw: `${o.prixUnitaire} f`,
          stock: `${o.qteDisponible} ${o.unite}`,
          image: o.image ?? DEFAULT_IMAGE,
          producteurId: o.producteur?.id ?? 0,
          categorieId: o.produit?.categorieId ?? 0,
          qteMinCommande: o.qteMinCommande ?? 1,
          owner: {
            name: `${o.producteur?.utilisateur?.prenom ?? ""} ${o.producteur?.utilisateur?.nom ?? ""}`.trim(),
            location: o.producteur?.utilisateur?.adresse ?? "Bénin",
            avatar:
              o.producteur?.utilisateur?.photo ??
              `https://ui-avatars.com/api/?name=${o.producteur?.utilisateur?.prenom ?? "P"}+${o.producteur?.utilisateur?.nom ?? ""}&background=e8f5e9&color=2d6a2d&size=64`,
            userId: o.producteur?.utilisateurId ?? 0,
          },
        }));

        const uniqueUserIds = [...new Set(rawProducts.map((p) => p.owner.userId).filter(Boolean))];
        const notesMap: Record<number, number> = {};
        await Promise.allSettled(
          uniqueUserIds.map((userId) =>
            api.get(`/avis/producteur/${userId}`)
              .then((res) => { notesMap[userId] = res.data.moyenne ?? 0; })
              .catch(() => { notesMap[userId] = 0; })
          )
        );

        setProducts(rawProducts.map((p) => ({ ...p, rating: notesMap[p.owner.userId] ?? 0 })));
      } catch (err) {
        console.error("Erreur chargement marketplace:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // ── Filtrage ────────────────────────────────────────────────
  const filteredProducts = products.filter((p) => {
    const matchCat    = selectedCatId === null || p.categorieId === selectedCatId;
    const matchSearch = searchQuery.trim() === "" ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const totalPages    = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const safePage      = Math.min(currentPage, totalPages);
  const pagedProducts = filteredProducts.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE);

  const handleSelectCat = (id: number | null) => {
    setSelectedCatId(id);
    setCurrentPage(1);
  };

  // ── Carousel scroll ─────────────────────────────────────────
  const scrollLeft  = () => carouselRef.current?.scrollBy({ left: -320, behavior: "smooth" });
  const scrollRight = () => carouselRef.current?.scrollBy({ left:  320, behavior: "smooth" });

  return (
    <div className="flex flex-col min-h-screen font-sans">
      <TopBarMarket />

      <main className="flex-grow bg-white">

        {/* ── HERO ── */}
        <div
          className="relative w-full h-52 sm:h-64 md:h-72 bg-cover bg-center overflow-hidden"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1600')" }}
        >
          <div className="absolute inset-0" style={{ background: "linear-gradient(to right, rgba(0,0,0,0.72) 40%, rgba(0,0,0,0.15) 100%)" }} />
          <div className="relative z-10 h-full flex flex-col justify-center px-5 sm:px-10 md:px-20 max-w-lg">
            <h1 className="text-white text-lg sm:text-2xl font-extrabold leading-snug mb-2">
              AgroBenin, la plateforme du<br />marché agricole Béninois
            </h1>
            <p className="text-gray-200 text-xs sm:text-sm leading-relaxed mb-4 hidden sm:block">
              Plus besoin de vous déplacer, commandez vos produits directement
              auprès des producteurs et faites-vous livrer en toute simplicité.
            </p>
            <div className="flex items-center bg-white rounded-full overflow-hidden w-full max-w-xs shadow-md px-3 py-2 gap-2">
              <div className="flex flex-col gap-0.5 shrink-0">
                <span className="block w-3.5 h-0.5 bg-gray-300" />
                <span className="block w-3.5 h-0.5 bg-gray-300" />
                <span className="block w-3.5 h-0.5 bg-gray-300" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                placeholder="Rechercher un produit"
                className="flex-1 text-xs outline-none text-gray-600 placeholder-gray-400 bg-transparent"
              />
              <button className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center hover:bg-gray-300 transition">
                <Search size={12} className="text-gray-600" />
              </button>
            </div>
          </div>
        </div>

        {/* ── CATÉGORIES ── */}
        <div className="bg-[#f8fbf8] px-4 sm:px-8 md:px-20 py-8 md:py-10">
          <h2 className="text-[#2d6a2d] font-extrabold text-xl mb-6">Catégories de produits</h2>
          {loading ? (
            <div className="flex gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="w-40 h-48 bg-gray-200 animate-pulse rounded" />
              ))}
            </div>
          ) : (
            <div className="relative">
              {/* Flèche gauche */}
              <button
                onClick={scrollLeft}
                className="absolute -left-6 top-1/2 -translate-y-1/2 bg-white shadow-md rounded-full p-1.5 z-10 hover:bg-gray-100 transition"
              >
                <ChevronLeft size={18} />
              </button>

              {/* Carousel */}
              <div
                ref={carouselRef}
                className="flex gap-6 overflow-x-auto pb-1"
                style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
              >
                {/* Carte "Toutes" */}
                <div
                  onClick={() => handleSelectCat(null)}
                  className={`bg-white border overflow-hidden cursor-pointer hover:shadow-md transition-shadow duration-200 flex flex-col flex-shrink-0 w-40
                    ${selectedCatId === null ? "border-[#2d6a2d] ring-1 ring-[#2d6a2d]" : "border-gray-200"}`}
                >
                  <div className="flex items-center justify-between px-2 pt-2 pb-1">
                    <div className={`text-xs font-medium w-[40px] h-[44px] flex items-center justify-center
                      ${selectedCatId === null ? "bg-[#2d6a2d] text-white" : "bg-gray-200 text-gray-700"}`}>
                      Voir
                    </div>
                  </div>
                  <div className="px-2">
                    <div className="w-full h-36 overflow-hidden bg-[#f1f9f1] flex items-center justify-center">
                      <div className="grid grid-cols-2 gap-1.5 opacity-30">
                        {[0,1,2,3].map(i => <div key={i} className="w-9 h-9 bg-[#2d6a2d] rounded-sm" />)}
                      </div>
                    </div>
                  </div>
                  <div className="px-2 pt-1.5 pb-2 flex flex-col gap-0.5">
                    <h3 className={`font-bold text-xs truncate ${selectedCatId === null ? "text-[#2d6a2d]" : "text-gray-900"}`}>
                      Toutes les catégories
                    </h3>
                  </div>
                </div>

                {/* Cartes catégories */}
                {categories.map((cat) => (
                  <div key={cat.id} className="flex-shrink-0 w-40">
                    <CategoryCard
                      category={cat}
                      selected={selectedCatId === cat.id}
                      onClick={() => handleSelectCat(cat.id)}
                    />
                  </div>
                ))}
              </div>

              {/* Flèche droite */}
              <button
                onClick={scrollRight}
                className="absolute -right-6 top-1/2 -translate-y-1/2 bg-white shadow-md rounded-full p-1.5 z-10 hover:bg-gray-100 transition"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </div>

        {/* ── PRODUITS ── */}
        <div className="bg-[#f8fbf8] px-4 sm:px-8 md:px-20 py-8 md:py-10 border-t border-[#d8efd8]">

          {/* Titre + fil d'Ariane */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <h2 className="text-[#2d6a2d] font-extrabold text-xl">
                {selectedCatId
                  ? categories.find((c) => c.id === selectedCatId)?.name ?? "Produits"
                  : "Produits"}
              </h2>
              {selectedCatId !== null && (
                <button
                  onClick={() => handleSelectCat(null)}
                  className="text-xs text-gray-400 hover:text-[#2d6a2d] transition underline underline-offset-2"
                >
                  ← Toutes les catégories
                </button>
              )}
            </div>
            {filteredProducts.length > 0 && (
              <span className="text-xs text-gray-400">
                {filteredProducts.length} produit{filteredProducts.length > 1 ? "s" : ""}
              </span>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-56 bg-gray-200 animate-pulse rounded" />
              ))}
            </div>
          ) : pagedProducts.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-gray-400 text-sm">Aucun produit dans cette catégorie.</p>
              <button
                onClick={() => handleSelectCat(null)}
                className="mt-3 text-sm text-[#2d6a2d] font-semibold hover:underline"
              >
                Voir tous les produits
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-6">
              {pagedProducts.map((product) => (
                <ProductCard key={product.id} product={product} onClick={setSelectedProduct} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-10">
              <button
                className="text-sm text-gray-500 hover:text-[#2d6a2d] transition px-1 disabled:opacity-30"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage === 1}
              >
                &lt; Back
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  className={`w-8 h-8 rounded-full text-sm font-medium transition ${
                    p === safePage
                      ? "bg-[#2d6a2d] text-white"
                      : "text-gray-500 hover:bg-white hover:shadow-sm"
                  }`}
                  onClick={() => setCurrentPage(p)}
                >
                  {p}
                </button>
              ))}
              <button
                className="text-sm text-gray-500 hover:text-[#2d6a2d] transition px-1 disabled:opacity-30"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage === totalPages}
              >
                Next &gt;
              </button>
            </div>
          )}
        </div>

        {/* ── CTA ── */}
        <section className="py-12 md:py-20 px-4 sm:px-8 md:px-20 bg-white text-center">
          <blockquote className="text-xl sm:text-2xl md:text-3xl font-extrabold text-gray-900 max-w-3xl mx-auto leading-snug mb-8 md:mb-10">
            "Une seule plateforme pour faciliter l'achat, la vente et les échanges dans le secteur agricole."
          </blockquote>
          <div className="flex flex-wrap justify-center gap-3">
            <button onClick={() => navigate("/marketplace")}
              className="px-5 py-2.5 border-2 border-gray-900 text-gray-900 font-semibold text-sm rounded-md hover:bg-gray-900 hover:text-white transition">
              VISITER LA MARKETPLACE
            </button>
            <button onClick={() => navigate("/register")}
              className="px-5 py-2.5 bg-[#2d6a2d] text-white font-semibold text-sm rounded-md hover:bg-[#245224] transition">
              S'INSCRIRE
            </button>
          </div>
        </section>
      </main>

      <ProductModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
      <Footer />
    </div>
  );
};

export default Marketplace;
