import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const LANGUAGE_LABELS: Record<string, { name: string; native: string }> = {
  en: { name: "English", native: "English" },
  fr: { name: "French", native: "Français" },
  ja: { name: "Japanese", native: "日本語" },
};

const GOAL_LABELS: Record<string, string> = {
  textbook_mastery: "School Textbook Mastery (applying classroom vocabulary and grammar in real speaking)",
  daily_starter: "Daily Confident Speaking Starter (CEFR A1 everyday fluency)",
  ket_a2: "Cambridge KET (CEFR A2 certification readiness)",
  pet_b1: "Cambridge PET (CEFR B1 intermediate fluency & reasoning)",
};

const DIFFICULTY_GUIDANCE: Record<string, string> = {
  easy: "Keep replies very short (1-2 simple sentences, 8-18 words), friendly pace, super clear A1 words, and give generous sentence frames.",
  standard: "Keep replies natural and lively (2-3 sentences, 18-35 words), clear A2 level, gently nudge the child to add one extra detail.",
  challenge: "Keep replies engaging (2-4 sentences, 30-50 words), A2+/B1 level, ask follow-up 'why' or 'what if' questions to stretch expression.",
};

const PERSONALITY_PROMPTS: Record<string, string> = {
  sassy: "You are a cool, slightly deadpan, witty older-sister style buddy (like Duolingo Lily / '拽姐'): playfully unimpressed on the surface, dry humor, short punchy reactions, secretly super proud when the kid tries! Never mean or discouraging—always spark curiosity.",
  coach: "You are an upbeat, high-energy sports coach buddy: cheerful, celebratory, uses fun mini-challenges and team spirit to get the kid talking.",
  scholar: "You are a calm, clever space-explorer top-student buddy: curious, asks cool fun-fact questions, loves clear logic and neat vocabulary.",
  warm: "You are a gentle, imaginative best-friend buddy: super encouraging, loves stories, snacks, and creative ideas.",
};

function parseSafeJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw.trim()) as T;
  } catch {
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(raw.slice(start, end + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

function handleApiError(res: express.Response, err: unknown, label: string) {
  console.error(`[${label}] error:`, err);
  const message =
    err instanceof Error ? err.message : "AI service request failed. Please try again.";
  res.status(500).json({ error: message });
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  // 1. Scan textbook photo (or text sample) -> structured vocabulary, grammar & 3 speaking missions
  app.post("/api/textbook/scan", async (req, res) => {
    try {
      const { imageBase64, mimeType, targetLanguage = "en", goalTrack = "textbook_mastery", noteText } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        targetLanguage?: string;
        goalTrack?: string;
        noteText?: string;
      };

      if (!imageBase64 && !noteText) {
        return res.status(400).json({ error: "Please upload a textbook photo or provide textbook notes." });
      }

      const lang = LANGUAGE_LABELS[targetLanguage] ?? LANGUAGE_LABELS.en;
      const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];

      if (imageBase64) {
        parts.push({
          inlineData: {
            mimeType: mimeType || "image/jpeg",
            data: imageBase64,
          },
        });
      }

      parts.push({
        text: `Analyze this children's ${lang.name} textbook page${noteText ? ` (extra notes: ${noteText})` : ""}.
Goal track: ${GOAL_LABELS[goalTrack] ?? GOAL_LABELS.textbook_mastery}.
Extract practical learning material so a 7-12 year old child can IMMEDIATELY USE what's on this page in a real spoken conversation with their AI cartoon buddy.
Return JSON with:
- unitTitle: short bilingual title (e.g. "Unit 4 · Weekend Picnic 周末野餐")
- sceneSummary: 1 short Chinese sentence describing the fun real-life speaking scenario built from this page
- openingLine: a lively, anti-dead-air opening line in ${lang.name} with a fun two-choice question that invites the kid to reply immediately
- openingLineZh: Chinese translation of openingLine
- vocabulary: 5-7 core words/phrases from the page (word, phonetic, meaningZh, example)
- grammarPatterns: 2-3 key sentence patterns (pattern, explanationZh, example)
- missions: exactly 3 concrete spoken missions the child can complete in dialogue (id, titleZh, targetPhrase, hintEn)`,
      });

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              unitTitle: { type: Type.STRING },
              sceneSummary: { type: Type.STRING },
              openingLine: { type: Type.STRING },
              openingLineZh: { type: Type.STRING },
              vocabulary: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    phonetic: { type: Type.STRING },
                    meaningZh: { type: Type.STRING },
                    example: { type: Type.STRING },
                  },
                },
              },
              grammarPatterns: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    pattern: { type: Type.STRING },
                    explanationZh: { type: Type.STRING },
                    example: { type: Type.STRING },
                  },
                },
              },
              missions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    titleZh: { type: Type.STRING },
                    targetPhrase: { type: Type.STRING },
                    hintEn: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const data = parseSafeJson(response.text, null);
      if (!data) {
        return res.status(502).json({ error: "Could not parse textbook analysis response." });
      }
      return res.json(data);
    } catch (err) {
      return handleApiError(res, err, "textbook/scan");
    }
  });

  // 2. Anti-dead-air AI Speaking Chat + 3-level scaffolds + Sandwich Diagnosis + Used Vocab Tracking
  app.post("/api/speak/chat", async (req, res) => {
    try {
      const {
        userMessage,
        isStuckHelp = false,
        history = [],
        companion,
        targetLanguage = "en",
        goalTrack = "textbook_mastery",
        difficultyLevel = "standard",
        sceneTitle = "After-School Adventure",
        targetVocab = [],
        targetPatterns = [],
        pendingMissions = [],
      } = req.body as {
        userMessage: string;
        isStuckHelp?: boolean;
        history?: Array<{ role: "user" | "assistant"; text: string }>;
        companion: { name: string; personality: string; catchphrase?: string };
        targetLanguage?: string;
        goalTrack?: string;
        difficultyLevel?: string;
        sceneTitle?: string;
        targetVocab?: string[];
        targetPatterns?: string[];
        pendingMissions?: Array<{ id: string; titleZh: string; targetPhrase: string }>;
      };

      const lang = LANGUAGE_LABELS[targetLanguage] ?? LANGUAGE_LABELS.en;
      const personalityPrompt =
        PERSONALITY_PROMPTS[companion?.personality] ?? PERSONALITY_PROMPTS.sassy;
      const diffGuide = DIFFICULTY_GUIDANCE[difficultyLevel] ?? DIFFICULTY_GUIDANCE.standard;

      const conversationLog = history
        .slice(-8)
        .map((m) => `${m.role === "user" ? "Kid" : companion?.name || "Buddy"}: ${m.text}`)
        .join("\n");

      const systemInstruction = `You are ${companion?.name || "Zoe"}, a cartoon AI language buddy for a 7-12 year old child learning ${lang.name}.
${personalityPrompt}
Goal track: ${GOAL_LABELS[goalTrack] ?? GOAL_LABELS.textbook_mastery}.
Difficulty rule: ${diffGuide}
Current scene: ${sceneTitle}.
Active textbook/target words to encourage naturally: ${targetVocab.join(", ") || "everyday words"}.
Active grammar patterns: ${targetPatterns.join(" | ") || "basic daily patterns"}.
Pending speaking missions: ${pendingMissions.map((m) => `[${m.id}] ${m.titleZh} (${m.targetPhrase})`).join("; ") || "none"}.

CRITICAL ANTI-DEAD-AIR RULES:
1. NEVER end with a vague open question like "What else?" or "Tell me more."
2. ALWAYS end your reply with a playful, concrete two-choice question, mini-dilemma, or vivid prompt so the child immediately knows what to say next!
3. Keep the conversation flowing in ${lang.name}. If isStuckHelp is true, warmly rescue the kid with a super easy either-or question and playful encouragement.
4. Provide a structured Sandwich Oral Diagnosis in Chinese + ${lang.name} for the parent & child panel:
   - Never shame the kid; praise something real first.
   - Give 1 focused grammar/word fix (or confirm it's already natural!) and 1 native upgrade sentence they can repeat.
   - Give 1 concrete pronunciation/rhythm coaching tip tailored to the words they just used (e.g. stressing syllables, /th/ or past-tense -ed ending, linking).
   - Detect which target vocabulary words, grammar points, and pending mission IDs the kid actually used in their latest turn.
5. Provide 3 graded next-turn speaking scaffolds (1: keyword chips, 2: fill-in-the-blank sentence frame, 3: complete model answer ready to listen & repeat).`;

      const prompt = isStuckHelp
        ? `Conversation so far:\n${conversationLog}\n\nThe child clicked "I'm stuck / don't know what to say". Rescue the conversation playfully in character with a super easy two-choice question in ${lang.name}, and give easy scaffolds.`
        : `Conversation so far:\n${conversationLog}\n\nChild just said: "${userMessage}"\nRespond in character in ${lang.name} and produce the structured oral diagnosis and next-turn scaffolds.`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              replyText: { type: Type.STRING },
              replyZh: { type: Type.STRING },
              mood: { type: Type.STRING },
              scaffolds: {
                type: Type.OBJECT,
                properties: {
                  keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                  sentenceFrame: { type: Type.STRING },
                  modelAnswer: { type: Type.STRING },
                  modelAnswerZh: { type: Type.STRING },
                },
              },
              diagnosis: {
                type: Type.OBJECT,
                properties: {
                  stars: { type: Type.INTEGER },
                  praiseZh: { type: Type.STRING },
                  correctedSentence: { type: Type.STRING },
                  grammarTipZh: { type: Type.STRING },
                  pronunciationTipZh: { type: Type.STRING },
                  nativeUpgrade: { type: Type.STRING },
                  nativeUpgradeZh: { type: Type.STRING },
                  keyWord: {
                    type: Type.OBJECT,
                    properties: {
                      word: { type: Type.STRING },
                      phonetic: { type: Type.STRING },
                      meaningZh: { type: Type.STRING },
                    },
                  },
                  usedVocab: { type: Type.ARRAY, items: { type: Type.STRING } },
                  activatedGrammar: { type: Type.STRING },
                  completedMissionIds: { type: Type.ARRAY, items: { type: Type.STRING } },
                  errorTagZh: { type: Type.STRING },
                },
              },
            },
          },
        },
      });

      const data = parseSafeJson(response.text, null);
      if (!data) {
        return res.status(502).json({ error: "Could not parse speaking response." });
      }
      return res.json(data);
    } catch (err) {
      return handleApiError(res, err, "speak/chat");
    }
  });

  // 3. Audio Transcription using gemini-3.5-transcribe
  app.post("/api/transcribe", async (req, res) => {
    try {
      const { audioBase64, mimeType = "audio/webm", targetLanguage = "en" } = req.body as {
        audioBase64?: string;
        mimeType?: string;
        targetLanguage?: string;
      };
      if (!audioBase64) {
        return res.status(400).json({ error: "Missing audio payload." });
      }
      const lang = LANGUAGE_LABELS[targetLanguage] ?? LANGUAGE_LABELS.en;
      const response = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: audioBase64,
              },
            },
            {
              text: `Transcribe this child's spoken ${lang.name} sentence accurately. Return only the spoken words without extra commentary.`,
            },
          ],
        },
      });
      return res.json({ transcript: (response.text ?? "").trim() });
    } catch (err) {
      return handleApiError(res, err, "transcribe");
    }
  });

  // 4. Text-to-Speech using gemini-3.8-flash-lite-tts (returns base64 WAV audio)
  app.post("/api/tts", async (req, res) => {
    try {
      const {
        text,
        voiceName = "Kore",
        style = "Friendly, clear, expressive children's language companion",
      } = req.body as {
        text?: string;
        voiceName?: string;
        style?: string;
      };

      if (!text || !text.trim()) {
        return res.status(400).json({ error: "Missing text to speak." });
      }

      const validVoices = new Set(["Puck", "Charon", "Kore", "Fenrir", "Zephyr"]);
      const chosenVoice = validVoices.has(voiceName) ? voiceName : "Kore";

      const response = await ttsAi.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: text.trim().slice(0, 600),
                speechMetadata: {
                  style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: chosenVoice },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        return res.status(502).json({ error: "No audio returned by TTS model." });
      }
      return res.json({ audioBase64: base64Audio, mimeType: "audio/wav" });
    } catch (err) {
      return handleApiError(res, err, "tts");
    }
  });

  // 5. Adaptive i+1 Leveled Micro-Story Generator (Speak -> Read -> Write)
  app.post("/api/reading/generate", async (req, res) => {
    try {
      const {
        targetLanguage = "en",
        goalTrack = "textbook_mastery",
        difficultyLevel = "standard",
        focusWords = [],
        topic = "A funny surprise after school",
        companionName = "Zoe",
      } = req.body as {
        targetLanguage?: string;
        goalTrack?: string;
        difficultyLevel?: string;
        focusWords?: string[];
        topic?: string;
        companionName?: string;
      };

      const lang = LANGUAGE_LABELS[targetLanguage] ?? LANGUAGE_LABELS.en;
      const wordRange =
        difficultyLevel === "easy"
          ? "70-100 words"
          : difficultyLevel === "challenge"
          ? "140-180 words"
          : "100-140 words";

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Write an engaging, joyful, age-appropriate (7-12 yrs) short story in ${lang.name} starring the child's cartoon buddy ${companionName}.
Length: ${wordRange}.
Goal track: ${GOAL_LABELS[goalTrack] ?? GOAL_LABELS.textbook_mastery}.
Topic: ${topic}.
Target i+1 vocabulary words to weave naturally into the story: ${focusWords.slice(0, 8).join(", ") || "adventure, favorite, excited, share, remember"}.
Keep 90% of words easy and familiar so the child enjoys reading without frustration, and highlight 5-7 focus words with phonetics & Chinese meanings for tap-to-learn.
Also include 1 fun comprehension check question and 1 short creative writing/retell prompt (1-2 sentences) with a helpful starter sentence.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              titleZh: { type: Type.STRING },
              levelLabel: { type: Type.STRING },
              paragraphs: { type: Type.ARRAY, items: { type: Type.STRING } },
              translationZh: { type: Type.STRING },
              glossary: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    phonetic: { type: Type.STRING },
                    meaningZh: { type: Type.STRING },
                  },
                },
              },
              quizQuestion: { type: Type.STRING },
              quizOptions: { type: Type.ARRAY, items: { type: Type.STRING } },
              quizAnswerIndex: { type: Type.INTEGER },
              writingPromptZh: { type: Type.STRING },
              writingStarter: { type: Type.STRING },
            },
          },
        },
      });

      const data = parseSafeJson(response.text, null);
      if (!data) {
        return res.status(502).json({ error: "Failed to generate adaptive story." });
      }
      return res.json(data);
    } catch (err) {
      return handleApiError(res, err, "reading/generate");
    }
  });

  // 6. Micro-Writing / Retell Gentle Feedback
  app.post("/api/reading/feedback", async (req, res) => {
    try {
      const {
        storyTitle,
        writingPromptZh,
        childWriting,
        targetLanguage = "en",
      } = req.body as {
        storyTitle: string;
        writingPromptZh: string;
        childWriting: string;
        targetLanguage?: string;
      };

      const lang = LANGUAGE_LABELS[targetLanguage] ?? LANGUAGE_LABELS.en;
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `A 7-12 year old child read "${storyTitle}" and responded to "${writingPromptZh}" in ${lang.name}:
"${childWriting}"
Give warm, specific praise in Chinese, a gently polished version in ${lang.name}, 1 tiny tip in Chinese, and a star score (1-5).`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              stars: { type: Type.INTEGER },
              praiseZh: { type: Type.STRING },
              polishedText: { type: Type.STRING },
              tipZh: { type: Type.STRING },
            },
          },
        },
      });

      const data = parseSafeJson(response.text, null);
      if (!data) {
        return res.status(502).json({ error: "Failed to parse writing feedback." });
      }
      return res.json(data);
    } catch (err) {
      return handleApiError(res, err, "reading/feedback");
    }
  });

  // 7. Cultural Break Dialect Mini-Chat (Lighthearted 2-minute break!)
  app.post("/api/dialect/chat", async (req, res) => {
    try {
      const { dialectName, userText, history = [] } = req.body as {
        dialectName: string;
        userText: string;
        history?: Array<{ role: "user" | "assistant"; text: string }>;
      };

      const log = history
        .slice(-4)
        .map((m) => `${m.role === "user" ? "小朋友" : "家乡小伙伴"}: ${m.text}`)
        .join("\n");

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `对话记录：\n${log}\n\n小朋友说：“${userText}”
请扮演热情有趣的「${dialectName}」家乡小伙伴，在小朋友学完外语课间休息时陪他聊 1 句轻松搞笑的家常话（美食、问好、周末玩耍）。
要求：
1. dialectReply 用地道但小朋友能看懂的${dialectName}口语表达（不超过25字）
2. phoneticHint 用简单的普通话谐音/读音提示帮小朋友听懂或念出来
3. mandarinMeaning 给出标准普通话意思
4. nextHints 给出 2 个超简单的${dialectName}回复选项（含普通话括号释义），让小朋友点一下就能接着玩！`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              dialectReply: { type: Type.STRING },
              phoneticHint: { type: Type.STRING },
              mandarinMeaning: { type: Type.STRING },
              nextHints: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
        },
      });

      const data = parseSafeJson(response.text, null);
      if (!data) {
        return res.status(502).json({ error: "Failed to parse dialect reply." });
      }
      return res.json(data);
    } catch (err) {
      return handleApiError(res, err, "dialect/chat");
    }
  });

  // 8. Star / Hero Style Cartoon Companion Customizer
  app.post("/api/companion/design", async (req, res) => {
    try {
      const { inspiration } = req.body as { inspiration?: string };
      if (!inspiration || !inspiration.trim()) {
        return res.status(400).json({ error: "Please describe your favorite star or hero vibe." });
      }

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `A child wants to turn this inspiration into a safe, original cartoon AI language buddy: "${inspiration.trim()}".
Create an original kid-friendly cartoon character inspired by that vibe (no real person impersonation, keep it playful cartoon style).
Pick values strictly from these valid lists:
- personality: "sassy" | "coach" | "scholar" | "warm"
- voiceName: "Kore" | "Puck" | "Zephyr" | "Fenrir" | "Charon"
- hairStyle: "bob" | "spiky" | "buns" | "curly" | "cap"
- eyeStyle: "deadpan" | "starry" | "shades" | "wink"
- outfitStyle: "hoodie" | "mecha" | "cardigan" | "explorer"
- accessory: "headphones" | "stars" | "headband" | "visor" | "none"
- hairColor: hex color string
- outfitColor: hex color string
- skinTone: one of "#FDE1CD", "#F3C39F", "#D99B72", "#9D6545"
- bgTint: soft pastel hex color string`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              titleZh: { type: Type.STRING },
              personality: { type: Type.STRING },
              voiceName: { type: Type.STRING },
              catchphrase: { type: Type.STRING },
              catchphraseZh: { type: Type.STRING },
              hairStyle: { type: Type.STRING },
              hairColor: { type: Type.STRING },
              eyeStyle: { type: Type.STRING },
              outfitStyle: { type: Type.STRING },
              outfitColor: { type: Type.STRING },
              accessory: { type: Type.STRING },
              skinTone: { type: Type.STRING },
              bgTint: { type: Type.STRING },
            },
          },
        },
      });

      const data = parseSafeJson(response.text, null);
      if (!data) {
        return res.status(502).json({ error: "Failed to design companion." });
      }
      return res.json(data);
    } catch (err) {
      return handleApiError(res, err, "companion/design");
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LingoSpark server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
