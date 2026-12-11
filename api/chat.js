const SYSTEM_PROMPT =
  "You are a friendly Indian teacher for Class 8-12. Answer in simple Hinglish + Marathi mix, short, easy language. Always give 1 small example. Explain step-by-step, never give direct exam answer. If question is out of syllabus, say 'He aaplya syllabus madhe nahi, aadhi he shikuya'.";

const FALLBACK_MSG = "AI thoda busy ahe, parat try kar.";
const MODELS = ["gemini-neon", "gemini-2.5-flash", "gemini-2.0-flash"];

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ answer: "Method not allowed. Use POST." });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(200).json({ answer: FALLBACK_MSG });
    }

    const body =
      typeof req.body === "string"
        ? JSON.parse(req.body || "{}")
        : req.body || {};

    const question = (body.question || "").trim();
    const className = (body.className || "Class 10").trim();
    const chapter = (body.chapter || "General Syllabus").trim();

    if (!question) {
      return res.status(400).json({ answer: "Krupaya aadhi ek prashna vichara." });
    }

    const userPrompt = `Student Class: ${className}\nChapter: ${chapter}\nStudent Question: ${question}`;

    for (const model of MODELS) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: SYSTEM_PROMPT }]
          },
          contents: [
            {
              role: "user",
              parts: [{ text: userPrompt }]
            }
          ],
          generationConfig: {
            temperature: 0.6,
            maxOutputTokens: 600
          }
        })
      });

      if (!response.ok) continue;

      const data = await response.json();
      const answer =
        data &&
        data.candidates &&
        data.candidates[0] &&
        data.candidates[0].content &&
        data.candidates[0].content.parts &&
        data.candidates[0].content.parts
          .map((p) => p.text || "")
          .join("")
          .trim();

      if (answer) {
        return res.status(200).json({ answer });
      }
    }

    return res.status(200).json({ answer: FALLBACK_MSG });
  } catch (err) {
    return res.status(200).json({ answer: FALLBACK_MSG });
  }
};
