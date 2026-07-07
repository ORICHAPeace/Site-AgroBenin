import {
  Injectable,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface MessageHistory {
  role: 'user' | 'model';
  parts: { text: string }[];
}

// ─── Quota en mémoire (reset chaque jour au redémarrage ou via cron) ──────────
// Structure : Map<utilisateurId, { count: number; date: string (YYYY-MM-DD) }>

const quotaMap = new Map<number, { count: number; date: string }>();

const LIMITE_JOURNALIERE = 5; // 3 à 5 questions/jour selon décision prise

function getDateToday(): string {
  return new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
}

// ─── System prompt Gemini ─────────────────────────────────────────────────────

const SYSTEM_PROMPT = `Tu es un conseiller agricole expert au Bénin, travaillant pour la plateforme AgroBenin.
Tu aides uniquement les petits producteurs béninois avec des conseils pratiques, simples et adaptés au contexte local.

Tes spécialités : maïs, igname, manioc, sorgho, mil, soja, légumes (tomate, gombo, piment), agrumes, arachide, coton.

Règles importantes :
- Réponds TOUJOURS en français simple, accessible à un agriculteur peu alphabétisé
- Sois concis : 2 à 5 phrases maximum par réponse
- Utilise des exemples concrets liés au Bénin (saisons des pluies, marchés locaux, etc.)
- Si la question n'est pas agricole, redirige poliment vers ton domaine
- Ne donne jamais de prix fixes car les marchés fluctuent
- Commence chaque réponse directement sans introduction inutile`;

@Injectable()
export class ChatbotService {
  // ── Vérification et incrémentation du quota ─────────────────────────────────
  private checkAndIncrementQuota(utilisateurId: number): void {
    const today = getDateToday();
    const entry = quotaMap.get(utilisateurId);

    if (!entry || entry.date !== today) {
      // Nouveau jour ou premier appel
      quotaMap.set(utilisateurId, { count: 1, date: today });
      return;
    }

    if (entry.count >= LIMITE_JOURNALIERE) {
      throw new ForbiddenException(
        `Vous avez atteint la limite de ${LIMITE_JOURNALIERE} questions par jour. Revenez demain !`,
      );
    }

    entry.count += 1;
  }

  // ── Nombre de questions restantes ───────────────────────────────────────────
  getQuestionsRestantes(utilisateurId: number): number {
    const today = getDateToday();
    const entry = quotaMap.get(utilisateurId);
    if (!entry || entry.date !== today) return LIMITE_JOURNALIERE;
    return Math.max(0, LIMITE_JOURNALIERE - entry.count);
  }

  // ── Appel principal ─────────────────────────────────────────────────────────
  async poserQuestion(
    utilisateurId: number,
    question: string,
    historique: MessageHistory[],
  ): Promise<{ reponse: string; questionsRestantes: number }> {
    if (!question || question.trim().length === 0) {
      throw new BadRequestException('La question ne peut pas être vide.');
    }

    // Vérifier quota avant d'appeler l'API
    this.checkAndIncrementQuota(utilisateurId);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY non configurée dans le fichier .env');
    }

    // Construction des messages : system prompt en premier message "user/model"
    // (Gemini Flash ne supporte pas systemInstruction sur tous les endpoints,
    //  on l'injecte comme premier tour de conversation)
    const contents: MessageHistory[] = [
      {
        role: 'user',
        parts: [{ text: SYSTEM_PROMPT }],
      },
      {
        role: 'model',
        parts: [
          {
            text: "Compris. Je suis votre conseiller agricole AgroBenin. Comment puis-je vous aider ?",
          },
        ],
      },
      ...historique,
      {
        role: 'user',
        parts: [{ text: question.trim() }],
      },
    ];

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 512,
        },
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Erreur Gemini API : ${response.status} — ${err}`);
    }

    const data = await response.json();

    const reponse: string =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ??
      "Je n'ai pas pu générer une réponse. Veuillez réessayer.";

    return {
      reponse: reponse.trim(),
      questionsRestantes: this.getQuestionsRestantes(utilisateurId),
    };
  }
}
