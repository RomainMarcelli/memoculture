import { fetchTriviaQuestions } from "@/lib/externalTriviaService";

describe("fetchTriviaQuestions", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("traduit automatiquement une question anglaise", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            response_code: 0,
            results: [
              {
                category: "History",
                difficulty: "easy",
                question: "When was the school law passed?",
                correct_answer: "1882"
              }
            ]
          })
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            responseData: { translatedText: "Quand la loi scolaire a-t-elle ete votee ?" }
          })
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            responseData: { translatedText: "1882" }
          })
        )
      );

    const questions = await fetchTriviaQuestions({ amount: 1, category: "Histoire", difficulty: "easy" });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(questions).toHaveLength(1);
    expect(questions[0]).toMatchObject({
      question: "Quand la loi scolaire a-t-elle ete votee ?",
      answer: "1882",
      category: "Histoire",
      difficulty: "easy",
      sourceLanguage: "en"
    });
  });

  it("garde une question francaise sans traduction", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          response_code: 0,
          results: [
            {
              category: "Geography",
              difficulty: "medium",
              question: "Quelle est la capitale de la France ?",
              correct_answer: "Paris"
            }
          ]
        })
      )
    );

    const questions = await fetchTriviaQuestions({ amount: 1 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(questions[0]).toMatchObject({
      question: "Quelle est la capitale de la France ?",
      answer: "Paris",
      category: "Geographie",
      sourceLanguage: "fr"
    });
  });

  it("remonte une erreur si l'API trivia ne retourne pas de resultat exploitable", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          response_code: 1,
          results: []
        })
      )
    );

    await expect(fetchTriviaQuestions({ amount: 1 })).rejects.toThrow("Aucune question disponible pour ces filtres");
  });
});
