import React, { useState, useEffect, useRef } from "react";
import {
  BookOpen,
  Search,
  ArrowLeft,
  ChevronRight,
  Tag,
  Bot,
  Send,
  X,
  Leaf,
  MessageCircle,
  AlertCircle,
} from "lucide-react";
import TopBarSeller from "../../components/layouts/Seller/TopbarSeller";
import Footer from "../../components/layouts/Footer";
import api from "../../services/api";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Conseil {
  id: number;
  titre: string;
  contenu: string;
  culture: string;
  type: string;
  createdAt: string;
  admin?: { utilisateur: { nom: string; prenom: string } };
}

interface ChatMessage {
  role: "user" | "bot";
  text: string;
}

// ─── Constantes ───────────────────────────────────────────────────────────────

const catColors: Record<string, string> = {
  maraîchage: "bg-green-50 text-green-700 border-green-200",
  céréales: "bg-yellow-50 text-yellow-700 border-yellow-200",
  tubercules: "bg-orange-50 text-orange-600 border-orange-200",
  légumineuses: "bg-blue-50 text-blue-600 border-blue-200",
  fruits: "bg-pink-50 text-pink-600 border-pink-200",
  général: "bg-gray-50 text-gray-600 border-gray-200",
};

function getCatColor(culture: string): string {
  const key = culture?.toLowerCase();
  return catColors[key] ?? catColors["général"];
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR");
}

// ─── Composant principal ──────────────────────────────────────────────────────

const ConseilsSeller: React.FC = () => {

  // ── Conseils statiques
  const [conseils, setConseils] = useState<Conseil[]>([]);
  const [loadingConseils, setLoadingConseils] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Conseil | null>(null);

  // ── Chatbot
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "bot",
      text: "Bonjour ! Je suis votre conseiller agricole AgroBenin. Posez-moi une question sur vos cultures 🌱",
    },
  ]);
  // Historique au format Gemini (pour envoyer au backend)
  const [geminiHistory, setGeminiHistory] = useState<
    { role: "user" | "model"; parts: { text: string }[] }[]
  >([]);
  const [inputChat, setInputChat] = useState("");
  const [loadingChat, setLoadingChat] = useState(false);
  const [questionsRestantes, setQuestionsRestantes] = useState<number | null>(
    null
  );
  const [chatError, setChatError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ── Chargement conseils ───────────────────────────────────────────────────

  useEffect(() => {
    api
      .get("/conseils")
      .then((res) => setConseils(res.data))
      .catch(() => setConseils([]))
      .finally(() => setLoadingConseils(false));
  }, []);

  // Quota initial
  useEffect(() => {
    if (chatOpen && questionsRestantes === null) {
      api
        .get("/chatbot/quota")
        .then((res) => setQuestionsRestantes(res.data.questionsRestantes))
        .catch(() => {});
    }
  }, [chatOpen, questionsRestantes]);

  // Scroll auto
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Filtrage ─────────────────────────────────────────────────────────────

  const filtered = conseils.filter((c) =>
    c.titre.toLowerCase().includes(search.toLowerCase())
  );

  // ── Envoi question chatbot ────────────────────────────────────────────────

  const envoyerQuestion = async () => {
    const q = inputChat.trim();
    if (!q || loadingChat) return;
    if (questionsRestantes !== null && questionsRestantes <= 0) {
      setChatError(
        "Vous avez atteint la limite de questions pour aujourd'hui. Revenez demain !"
      );
      return;
    }

    setChatError("");
    setInputChat("");
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setLoadingChat(true);

    try {
      const res = await api.post("/chatbot/question", {
        question: q,
        historique: geminiHistory,
      });

      const reponse: string = res.data.reponse;
      const restantes: number = res.data.questionsRestantes;

      setMessages((prev) => [...prev, { role: "bot", text: reponse }]);
      setQuestionsRestantes(restantes);

      // Mettre à jour l'historique Gemini
      setGeminiHistory((prev) => [
        ...prev,
        { role: "user", parts: [{ text: q }] },
        { role: "model", parts: [{ text: reponse }] },
      ]);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ??
        "Une erreur est survenue. Réessayez dans un moment.";
      setChatError(msg);
      // Retirer le message user en cas d'erreur quota
      if (err?.response?.status === 403) {
        setQuestionsRestantes(0);
      }
    } finally {
      setLoadingChat(false);
    }
  };

  // ── Vue détail conseil ────────────────────────────────────────────────────

  if (selected) {
    return (
      <div className="flex flex-col min-h-screen font-sans">
        <TopBarSeller />
        <main className="flex-grow bg-[#f8fbf8] px-4 sm:px-6 md:px-10 lg:px-20 py-8 md:py-10">
          <button
            onClick={() => setSelected(null)}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-green-700 transition mb-6"
          >
            <ArrowLeft size={16} /> Retour aux conseils
          </button>

          <div className="relative bg-white rounded-lg border border-gray-100 shadow-sm p-6 md:p-8 max-w-3xl overflow-hidden">

            {/* Livre en filigrane centré */}
            <BookOpen
              size={80}
              strokeWidth={0.8}
              className="absolute bottom-1/2 right-1/2 translate-x-1/2 translate-y-1/2 text-gray-100 pointer-events-none select-none"
            />

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border mb-4 ${getCatColor(selected.culture)}`}
            >
              <Tag size={11} /> {selected.culture}
            </span>

            <h1 className="text-xl md:text-2xl font-extrabold text-gray-900 mb-2">
              {selected.titre}
            </h1>

            <p className="text-xs text-gray-400 mb-6 flex items-center gap-2">
              <BookOpen size={12} />
              Publié par{" "}
              <span className="font-semibold text-gray-600">
                {selected.admin
                  ? `${selected.admin.utilisateur.prenom} ${selected.admin.utilisateur.nom}`
                  : "Admin AgroBenin"}
              </span>{" "}
              · {formatDate(selected.createdAt)}
            </p>

            <div className="border-t border-gray-100 mb-6" />
            <div
              className="text-gray-700 leading-relaxed text-sm relative z-10 rich-content"
              dangerouslySetInnerHTML={{ __html: selected.contenu }}
            />

            {/* Autres conseils */}
            <div className="mt-8 relative z-10">
              <h2 className="font-bold text-gray-700 text-sm mb-4">
                Autres conseils sur cette culture
              </h2>
              <div className="flex flex-col gap-2">
                {conseils
                  .filter((c) => c.culture === selected.culture && c.id !== selected.id)
                  .slice(0, 3)
                  .map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setSelected(c)}
                      className="flex items-center justify-between p-3 rounded-lg border border-gray-100 hover:bg-green-50 hover:border-green-200 transition text-left"
                    >
                      <p className="text-sm font-medium text-gray-700">{c.titre}</p>
                      <ChevronRight size={15} className="text-gray-400" />
                    </button>
                  ))}
                {conseils.filter(
                  (c) => c.culture === selected.culture && c.id !== selected.id
                ).length === 0 && (
                  <p className="text-xs text-gray-400">Aucun autre conseil sur cette culture.</p>
                )}
              </div>
            </div>
          </div>
        </main>
        <Footer />

        {/* Bouton flottant chatbot */}
        <ChatbotButton onClick={() => setChatOpen(true)} />
        {chatOpen && (
          <ChatbotDrawer
            messages={messages}
            inputChat={inputChat}
            setInputChat={setInputChat}
            loadingChat={loadingChat}
            questionsRestantes={questionsRestantes}
            chatError={chatError}
            envoyerQuestion={envoyerQuestion}
            onClose={() => setChatOpen(false)}
            messagesEndRef={messagesEndRef}
          />
        )}
      </div>
    );
  }

  // ── Vue liste ─────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col min-h-screen font-sans">
      <TopBarSeller />

      <main className="flex-grow bg-[#f8fbf8] px-4 sm:px-6 md:px-10 lg:px-20 py-8 md:py-10">
        {/* En-tête */}
        <div className="mb-8">
          <h1 className="text-2xl font-extrabold text-[#2d6a2d]">
            Conseils agricoles
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Conseils publiés par l'équipe AgroBenin + assistant IA disponible
            pour vos questions.
          </p>
        </div>

        {/* Bannière chatbot */}
        <div
          onClick={() => setChatOpen(true)}
          className="mb-8 bg-gradient-to-r from-[#2d6a2d] to-[#3d8a3d] rounded-2xl p-5 flex items-center justify-between cursor-pointer hover:shadow-lg transition"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
              <Bot size={24} className="text-white" />
            </div>
            <div>
              <p className="font-bold text-white text-sm">
                Conseiller IA AgroBenin
              </p>
              <p className="text-white/70 text-xs mt-0.5">
                Posez vos questions sur vos cultures — réponses instantanées
                {questionsRestantes !== null &&
                  ` · ${questionsRestantes} question${questionsRestantes > 1 ? "s" : ""} restante${questionsRestantes > 1 ? "s" : ""} aujourd'hui`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-white/20 hover:bg-white/30 transition rounded-xl px-4 py-2">
            <MessageCircle size={15} className="text-white" />
            <span className="text-white text-xs font-semibold">
              Poser une question
            </span>
          </div>
        </div>

        {/* Recherche */}
        <div className="flex items-center border border-gray-200 rounded-xl px-3 py-2 gap-2 bg-white shadow-sm max-w-sm mb-6">
          <Search size={14} className="text-gray-400 flex-shrink-0" />
          <input
            type="text"
            placeholder="Rechercher un conseil..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 text-xs outline-none bg-transparent placeholder-gray-400"
          />
        </div>

        {/* Grille */}
        {loadingConseils ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="aspect-square bg-white rounded-xl border border-gray-100 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-gray-300">
            <BookOpen size={40} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">Aucun conseil trouvé.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((conseil) => (
              <div
                key={conseil.id}
                onClick={() => setSelected(conseil)}
                className="relative aspect-square bg-white rounded-lg border border-gray-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer overflow-hidden flex flex-col p-4"
              >
                {/* Icône livre en filigrane */}
                <BookOpen
                  size={80}
                  strokeWidth={0.8}
                  className="absolute bottom-1/2 right-1/2 translate-x-1/2 translate-y-1/2 text-gray-100 pointer-events-none select-none"
                />

                {/* Badge culture */}
                <span className={`self-start text-[10px] font-semibold px-2.5 py-1 rounded-full border mb-4 ${getCatColor(conseil.culture)}`}>
                  {conseil.culture}
                </span>

                {/* Titre */}
                <h3 className="font-extrabold text-gray-800 text-sm leading-snug mb-2 line-clamp-3">
                  {conseil.titre}
                </h3>

                {/* Extrait — HTML rendu avec mise en forme, limité en hauteur */}
                <div
                  className="text-xs text-gray-500 flex-1 rich-content"
                  style={{ maxHeight: "9rem", overflow: "hidden" }}
                  dangerouslySetInnerHTML={{ __html: conseil.contenu }}
                />

                {/* Footer */}
                <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-50">
                  <p className="text-[10px] text-gray-300 font-medium">
                    {formatDate(conseil.createdAt)}
                  </p>
                  <span className="text-[10px] text-[#2d6a2d] font-bold flex items-center gap-0.5 uppercase tracking-wide">
                    Lire <ChevronRight size={11} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />

      {/* Bouton flottant */}
      <ChatbotButton onClick={() => setChatOpen(true)} />

      {/* Drawer chatbot */}
      {chatOpen && (
        <ChatbotDrawer
          messages={messages}
          inputChat={inputChat}
          setInputChat={setInputChat}
          loadingChat={loadingChat}
          questionsRestantes={questionsRestantes}
          chatError={chatError}
          envoyerQuestion={envoyerQuestion}
          onClose={() => setChatOpen(false)}
          messagesEndRef={messagesEndRef}
        />
      )}
    </div>
  );
};

// ─── Bouton flottant ──────────────────────────────────────────────────────────

const ChatbotButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    onClick={onClick}
    className="fixed bottom-6 right-6 w-14 h-14 bg-[#2d6a2d] hover:bg-[#256025] text-white rounded-full shadow-lg flex items-center justify-center transition z-40"
    title="Conseiller IA"
  >
    <Bot size={24} />
  </button>
);

// ─── Drawer Chatbot ───────────────────────────────────────────────────────────

interface DrawerProps {
  messages: ChatMessage[];
  inputChat: string;
  setInputChat: (v: string) => void;
  loadingChat: boolean;
  questionsRestantes: number | null;
  chatError: string;
  envoyerQuestion: () => void;
  onClose: () => void;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
}

const ChatbotDrawer: React.FC<DrawerProps> = ({
  messages,
  inputChat,
  setInputChat,
  loadingChat,
  questionsRestantes,
  chatError,
  envoyerQuestion,
  onClose,
  messagesEndRef,
}) => {
  const epuise = questionsRestantes !== null && questionsRestantes <= 0;

  return (
    <div className="fixed bottom-6 right-6 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col z-50 overflow-hidden"
      style={{ height: "480px" }}
    >
      {/* Header */}
      <div className="bg-[#2d6a2d] px-4 py-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <Bot size={18} className="text-white" />
          <div>
            <p className="text-white text-sm font-bold leading-none">
              Conseiller IA
            </p>
            <p className="text-white/60 text-xs">
              {questionsRestantes !== null
                ? epuise
                  ? "Limite atteinte pour aujourd'hui"
                  : `${questionsRestantes} question${questionsRestantes > 1 ? "s" : ""} restante${questionsRestantes > 1 ? "s" : ""}`
                : "AgroBenin"}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-white/70 hover:text-white transition"
        >
          <X size={18} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {msg.role === "bot" && (
              <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mr-2 mt-0.5">
                <Leaf size={12} className="text-green-600" />
              </div>
            )}
            <div
              className={`max-w-[80%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                msg.role === "user"
                  ? "bg-[#2d6a2d] text-white rounded-br-sm"
                  : "bg-gray-100 text-gray-700 rounded-bl-sm"
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {/* Loader */}
        {loadingChat && (
          <div className="flex justify-start">
            <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center mr-2 mt-0.5">
              <Leaf size={12} className="text-green-600" />
            </div>
            <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-3 py-2 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
            </div>
          </div>
        )}

        {/* Erreur */}
        {chatError && (
          <div className="flex items-start gap-2 bg-red-50 text-red-600 text-xs px-3 py-2 rounded-xl border border-red-100">
            <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
            {chatError}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="px-3 py-3 border-t border-gray-100 flex-shrink-0">
        {epuise ? (
          <div className="text-center text-xs text-gray-400 py-1">
            Limite de questions atteinte. Revenez demain !
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
            <input
              type="text"
              placeholder="Posez votre question agricole..."
              value={inputChat}
              onChange={(e) => setInputChat(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && envoyerQuestion()}
              disabled={loadingChat}
              className="flex-1 text-xs outline-none bg-transparent placeholder-gray-400 disabled:opacity-50"
            />
            <button
              onClick={envoyerQuestion}
              disabled={loadingChat || !inputChat.trim()}
              className="w-7 h-7 bg-[#2d6a2d] hover:bg-[#256025] disabled:opacity-40 text-white rounded-lg flex items-center justify-center transition flex-shrink-0"
            >
              <Send size={13} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ConseilsSeller;
