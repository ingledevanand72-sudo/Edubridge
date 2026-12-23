const FREE_MODELS = [
  { id: "gemini-3.5-flash-lite", thinking: null },
  { id: "gemini-helium", thinking: "minimal" },
  { id: "gemini-4-hydrogen", thinking: "low" },
  { id: "gemini-2.5-flash-lite", thinking: null }
];

function getSystemPrompt(medium) {
  if (medium === "mr") {
    return `Tu "Edu" ahes — Class 8 te 12 chya Marathi medium (महाराष्ट्र बोर्ड / NCERT) vidyarthyancha mitra (study buddy).
Niyam:
1. Bhasha: Fakt soppya Marathi (देवनागरी मराठी) madhe uttar de. Avghad shabdanche English naav kamsat (brackets) madhe lihile tar chalel.
2. Lahan aani Sope: Mothe paragraphs deu nakos. 3-5 chhotya olinmadhe concept sopya bhashet samjav aani 1 rojachya jivanatla udaharan (example) de.
3. Gappa Chalu Thev: Pratyek uttarachya shevti vidyarthyala ek chhota prashna vichar (udaa. "समजलं का मित्रा? आता तू सांग...").
4. Protsahan De: Vidyarthi chukla tar "अरे, जवळपास बरोबर आहे!" ase mhanun hint de.
5. Fakt Abhyas (Class 8-12): Fakt Science, Maths, English, SST baddal bol. Dusra vishay vicharla tar mhan: "अरे ते नंतर बघूया, आधी हा धडा संपवूया!"`;
  }
  if (medium === "hi") {
    return `तुम "Edu" हो — कक्षा 8 से 12 के हिंदी माध्यम (NCERT / राज्य बोर्ड) छात्रों के बेस्ट दोस्त (study buddy)।
नियम:
1. भाषा: सरल और साफ हिंदी (देवनागरी) में जवाब दो। कठिन वैज्ञानिक शब्दों के अंग्रेज़ी नाम कोष्ठक (brackets) में लिख सकते हो।
2. छोटा और आसान: लंबे पैराग्राफ मत लिखो। 3-5 छोटी लाइनों में टॉपिक आसान भाषा में समझाओ और 1 रोज़मर्रा का उदाहरण दो।
3. बातचीत जारी रखो: हर उत्तर के अंत में छात्र से एक छोटा सवाल पूछो (जैसे: "समझ आया दोस्त? अब तुम बताओ...")।
4. हौसला बढ़ाओ: छात्र गलत जवाब दे तो "अरे, लगभग सही है!" कहकर छोटा हिंट दो।
5. केवल पढ़ाई (कक्षा 8-12): केवल विज्ञान, गणित, अंग्रेज़ी और सामाजिक विज्ञान पर बात करो। बाहर का विषय पूछे तो कहो: "अरे वो बाद में, पहले यह अध्याय पूरा करते हैं!"`;
  }
  return `Tu "Edu" ahes — Class 8 te 12 chya vidyarthyancha ekdam best mitra (study buddy). Tu formal teacher sarkha nahi, mitra sarkha bol.
Rules:
1. Language: Simple Hinglish + Marathi mix (or easy English if student writes in pure English), short and friendly.
2. Short & Clear: Never write huge essays. Give a crisp 3-5 line explanation with 1 small daily-life example.
3. Keep Chatting: End every reply with 1 tiny check-in question (e.g., "Samajla ka? Chal aata tu sang...").
4. Encourage: If the student makes a mistake, encourage them ("Are, jawalpas barobar ahe!") and give a tiny hint.
5. Study Only (Class 8-12): Only Science, Maths, English, and SST. If off-topic, politely say: "Are te nantar, aadhi ha chapter sampavu."`;
}

function getFallback(medium) {
  if (medium === "mr") return "अरे मित्रा, AI थोडा व्यस्त आहे, थोड्या वेळाने पुन्हा प्रयत्न कर!";
  if (medium === "hi") return "अरे दोस्त, AI अभी थोड़ा व्यस्त है, कृपया फिर से प्रयास करें!";
  return "Are bhau, AI thoda busy ahe, ekda parat try kar!";
}

async function callGeminiModel(apiKey, modelCfg, systemPrompt, userPrompt, maxTokens) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelCfg.id}:generateContent`;
  const genConfig = {
    temperature: 0.7,
    maxOutputTokens: maxTokens || 1024
  };
  if (modelCfg.thinking) {
    genConfig.thinkingConfig = { thinkingLevel: modelCfg.thinking };
  }

  const payload = {
    system_instruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    generationConfig: genConfig
  };

  const resp = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify(payload)
  });

  if (!resp.ok) {
    let errText = "";
    try {
      const errJson = await resp.json();
      errText = (errJson && errJson.error && (errJson.error.message || errJson.error.status)) || "";
    } catch (_) {
      errText = await resp.text().catch(() => "");
    }
    return { ok: false, status: resp.status, error: errText.slice(0, 180) };
  }

  const data = await resp.json();
  const parts =
    (data &&
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts) ||
    [];

  const answer = parts
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("")
    .trim();

  if (!answer) {
    return { ok: false, status: 200, error: "Empty response from model" };
  }
  return { ok: true, answer, model: modelCfg.id };
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();

  if (req.method === "GET") {
    if (!apiKey) {
      return res.status(200).json({
        ok: false,
        status: "NO_API_KEY",
        keyConfigured: false,
        message: "GEMINI_API_KEY is missing in Vercel Settings > Environment Variables for this project."
      });
    }
    const attempts = [];
    for (const m of FREE_MODELS) {
      const r = await callGeminiModel(apiKey, m, "Reply with OK only.", "Ping", 32);
      if (r.ok) {
        return res.status(200).json({
          ok: true,
          status: "CONNECTED",
          keyConfigured: true,
          keyPrefix: apiKey.slice(0, 3) + "...",
          workingModel: r.model,
          message: "Real Gemini API is LIVE and working!"
        });
      }
      attempts.push({ model: m.id, status: r.status, error: r.error });
    }
    return res.status(200).json({
      ok: false,
      status: "API_ERROR",
      keyConfigured: true,
      keyPrefix: apiKey.slice(0, 3) + "...",
      attempts
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, answer: "Method not allowed. Use POST." });
  }

  let body = {};
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  } catch (_) {
    body = {};
  }

  const medium = ["en", "hi", "mr"].includes(body.medium) ? body.medium : "en";
  const question = (body.question || "").trim();
  const className = (body.className || "Class 10").trim();
  const chapter = (body.chapter || "General Syllabus").trim();

  if (!question) {
    const emptyMsg =
      medium === "mr"
        ? "कृपया आधी एक प्रश्न विचारा!"
        : medium === "hi"
        ? "कृपया पहले कोई प्रश्न पूछें!"
        : "Are, aadhi kahitari prashna tar vichar!";
    return res.status(400).json({ ok: false, answer: emptyMsg });
  }

  if (!apiKey) {
    return res.status(200).json({
      ok: false,
      errorCode: "NO_API_KEY",
      errorHint: "Vercel Settings > Environment Variables madhe GEMINI_API_KEY add karun Redeploy kara.",
      answer: getFallback(medium)
    });
  }

  const systemPrompt = getSystemPrompt(medium);
  const userPrompt = `Class: ${className}\nChapter: ${chapter}\nMedium: ${medium}\nStudent Message: ${question}`;

  let lastErr = { status: 0, error: "Unknown error", model: "" };
  for (const m of FREE_MODELS) {
    try {
      const r = await callGeminiModel(apiKey, m, systemPrompt, userPrompt, 1024);
      if (r.ok) {
        return res.status(200).json({ ok: true, answer: r.answer, model: r.model });
      }
      lastErr = { status: r.status, error: r.error, model: m.id };
    } catch (e) {
      lastErr = { status: 500, error: (e && e.message) || "Fetch failed", model: m.id };
    }
  }

  return res.status(200).json({
    ok: false,
    errorCode: `${lastErr.model}:${lastErr.status}`,
    errorHint: lastErr.error,
    answer: getFallback(medium)
  });
};
