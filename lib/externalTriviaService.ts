export type ExternalTriviaQuestion = {
  externalId: string;
  question: string;
  answer: string;
  category: string;
  difficulty: "easy" | "medium" | "hard";
  sourceLanguage: "fr" | "en";
};

const OPEN_TRIVIA_URL = "https://opentdb.com/api.php";
const TRANSLATE_URL = "https://api.mymemory.translated.net/get";

const categoryMap: Record<string, number> = {
  histoire: 23,
  geographie: 22,
  sport: 21,
  sciences: 17,
  politique: 24,
  economie: 28,
  philosophie: 9,
  litterature: 10,
  arts: 25,
  cinema: 11,
  musique: 12,
  technologies: 18,
  mythologie: 20,
  religion: 20,
  culturepop: 16,
  astronomie: 17,
  medecine: 17,
  droit: 24,
  langues: 10,
  architecture: 27
};

const categoryLabels: Record<string, string> = {
  "General Knowledge": "Culture generale",
  "Entertainment: Books": "Litterature",
  "Entertainment: Film": "Cinema",
  "Entertainment: Music": "Musique",
  "Entertainment: Television": "Culture pop",
  "Entertainment: Video Games": "Culture pop",
  "Entertainment: Board Games": "Culture pop",
  "Science & Nature": "Sciences",
  "Science: Computers": "Technologies",
  "Science: Mathematics": "Sciences",
  Mythology: "Mythologie",
  Sports: "Sport",
  Geography: "Geographie",
  History: "Histoire",
  Politics: "Politique",
  Art: "Arts",
  Celebrities: "Culture pop"
};

const englishHints = /\b(what|which|when|where|who|how|is|are|was|were|does|did|of|the|in|for|with)\b/i;

function normalizeCategory(category?: string) {
  if (!category) return undefined;
  const key = category
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "");
  return categoryMap[key];
}

function decodeEntities(text: string) {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&eacute;/g, "e")
    .replace(/&uuml;/g, "u")
    .replace(/&rsquo;/g, "'")
    .replace(/&ldquo;/g, '"')
    .replace(/&rdquo;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)));
}

function mapDifficulty(value?: string): "easy" | "medium" | "hard" | undefined {
  if (!value) return undefined;
  if (value === "easy" || value === "medium" || value === "hard") return value;
  return undefined;
}

function looksEnglish(text: string) {
  return englishHints.test(text);
}

async function translateToFrench(text: string) {
  try {
    const query = new URLSearchParams({
      q: text,
      langpair: "en|fr"
    });

    const response = await fetch(`${TRANSLATE_URL}?${query.toString()}`, { cache: "no-store" });
    if (!response.ok) return text;

    const payload = (await response.json()) as {
      responseData?: { translatedText?: string };
    };

    const translated = payload.responseData?.translatedText?.trim();
    return translated || text;
  } catch {
    return text;
  }
}

async function translateQuestion(question: string, answer: string) {
  if (!looksEnglish(question) && !looksEnglish(answer)) {
    return { question, answer, sourceLanguage: "fr" as const };
  }

  const [questionFr, answerFr] = await Promise.all([translateToFrench(question), translateToFrench(answer)]);
  return { question: questionFr, answer: answerFr, sourceLanguage: "en" as const };
}

export async function fetchTriviaQuestions(params?: {
  category?: string;
  difficulty?: "easy" | "medium" | "hard";
  amount?: number;
}): Promise<ExternalTriviaQuestion[]> {
  const amount = Math.min(Math.max(params?.amount ?? 10, 1), 20);
  const categoryId = normalizeCategory(params?.category);
  const difficulty = mapDifficulty(params?.difficulty);

  const query = new URLSearchParams({
    amount: String(amount),
    type: "multiple"
  });
  if (categoryId) query.set("category", String(categoryId));
  if (difficulty) query.set("difficulty", difficulty);

  const response = await fetch(`${OPEN_TRIVIA_URL}?${query.toString()}`, {
    cache: "no-store"
  });
  if (!response.ok) {
    throw new Error("Impossible de contacter l'API de questions");
  }

  const payload = (await response.json()) as {
    response_code: number;
    results: Array<{
      category: string;
      difficulty: "easy" | "medium" | "hard";
      question: string;
      correct_answer: string;
    }>;
  };

  if (payload.response_code !== 0) {
    throw new Error("Aucune question disponible pour ces filtres");
  }

  const translated = await Promise.all(
    payload.results.map(async (item, index) => {
      const question = decodeEntities(item.question);
      const answer = decodeEntities(item.correct_answer);
      const category = categoryLabels[item.category] ?? decodeEntities(item.category);
      const translatedTexts = await translateQuestion(question, answer);

      return {
        externalId: `${Date.now()}-${index}-${question.slice(0, 12)}`,
        question: translatedTexts.question,
        answer: translatedTexts.answer,
        category,
        difficulty: item.difficulty,
        sourceLanguage: translatedTexts.sourceLanguage
      };
    })
  );

  return translated;
}
