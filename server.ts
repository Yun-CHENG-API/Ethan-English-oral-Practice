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

function formatFriendlyAiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || "");
  if (/503|UNAVAILABLE|high demand|overloaded|429|RESOURCE_EXHAUSTED/i.test(raw)) {
    return "AI 服务高峰期较忙，请等待 2 秒后再点一次重试。";
  }
  if (/timeout|aborted|ETIMEDOUT/i.test(raw)) {
    return "AI 识别响应稍慢，请再点一次重试。";
  }
  return raw && !raw.trim().startsWith("{") ? raw : "AI 识别暂时遇到波动，请再试一次。";
}

function handleApiError(res: express.Response, err: unknown, label: string) {
  console.error(`[${label}] error:`, err);
  res.status(500).json({ error: formatFriendlyAiError(err) });
}

// Resilient Gemini caller: tries gemini-4-hydrogen first, and on 503/high-demand/429/timeout
// immediately falls back to gemini-3.5-flash-lite (fast multimodal + JSON schema, no paid key required).
async function generateWithFallback(
  request: Parameters<typeof ai.models.generateContent>[0],
  preferFastFallbackOnError = true
) {
  const isRetryableError = (err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err || "");
    return /503|UNAVAILABLE|high demand|overloaded|429|RESOURCE_EXHAUSTED|DEADLINE_EXCEEDED|timeout|404|NOT_FOUND|not found|not supported/i.test(
      msg
    );
  };

  try {
    return await ai.models.generateContent(request);
  } catch (primaryErr) {
    if (!preferFastFallbackOnError || !isRetryableError(primaryErr)) {
      throw primaryErr;
    }
    console.warn(
      `[gemini] Primary model ${request.model} busy/unavailable (${primaryErr instanceof Error ? primaryErr.message.slice(0, 120) : "error"}), trying fallback models`
    );

    const fallbackConfig = request.config ? { ...request.config } : undefined;
    if (fallbackConfig && "thinkingConfig" in fallbackConfig) {
      delete (fallbackConfig as Record<string, unknown>).thinkingConfig;
    }

    const fallbackModels = ["gemini-3.5-flash-lite", "gemini-2.5-flash"];
    let lastErr: unknown = primaryErr;

    for (const modelName of fallbackModels) {
      const fallbackReq = {
        ...request,
        model: modelName,
        ...(fallbackConfig ? { config: fallbackConfig } : {}),
      };
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          return await ai.models.generateContent(fallbackReq);
        } catch (fbErr) {
          lastErr = fbErr;
          if (attempt === 0 && isRetryableError(fbErr)) {
            await new Promise((r) => setTimeout(r, 500));
            continue;
          }
          break;
        }
      }
    }
    throw lastErr;
  }
}

function detectMimeFromBuffer(buf: Buffer, fallbackMime?: string, fileName?: string): string {
  if (buf.length >= 12) {
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
    if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
      return "image/webp";
    }
    if (buf.subarray(0, 4).toString("ascii") === "GIF8") return "image/gif";
    if (buf.subarray(0, 4).toString("ascii") === "%PDF") return "application/pdf";
    if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
      const brand = buf.subarray(8, 12).toString("ascii").toLowerCase();
      if (["heic", "heix", "hevc", "hevx", "heim", "heis"].includes(brand)) return "image/heic";
      if (["mif1", "msf1", "heif"].includes(brand)) return "image/heif";
    }
  }
  const lower = (fileName || "").toLowerCase();
  if (lower.endsWith(".heic")) return "image/heic";
  if (lower.endsWith(".heif")) return "image/heif";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (fallbackMime && (fallbackMime.startsWith("image/") || fallbackMime === "application/pdf")) {
    return fallbackMime;
  }
  return "image/jpeg";
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: "25mb" }));

  // Shared helper to run Gemini textbook scanning on base64 payload + optional notes
  async function analyzeTextbookPayload(params: {
    imageBase64?: string;
    mimeType?: string;
    targetLanguage?: string;
    goalTrack?: string;
    noteText?: string;
  }) {
    const {
      imageBase64,
      mimeType,
      targetLanguage = "en",
      goalTrack = "textbook_mastery",
      noteText,
    } = params;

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

    const scanRequest = {
      model: "gemini-4-hydrogen",
      contents: { parts },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: [
            "unitTitle",
            "sceneSummary",
            "openingLine",
            "openingLineZh",
            "vocabulary",
            "grammarPatterns",
            "missions",
          ],
          properties: {
            unitTitle: { type: Type.STRING },
            sceneSummary: { type: Type.STRING },
            openingLine: { type: Type.STRING },
            openingLineZh: { type: Type.STRING },
            vocabulary: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["word", "phonetic", "meaningZh", "example"],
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
                required: ["pattern", "explanationZh", "example"],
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
                required: ["id", "titleZh", "targetPhrase", "hintEn"],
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
    };

    const response = await generateWithFallback(scanRequest);
    if (!response) {
      throw new Error("AI 识别暂时繁忙，请稍后再试一次。");
    }

    const rawData = parseSafeJson<Record<string, unknown> | null>(response.text, null);
    if (!rawData) {
      throw new Error("课本识别结果解析失败，请重试。");
    }

    const rawVocab = Array.isArray(rawData.vocabulary) ? rawData.vocabulary : [];
    const vocabulary = rawVocab
      .map((v: Record<string, unknown>) => ({
        word: String(v?.word || "").trim(),
        phonetic: String(v?.phonetic || "").trim(),
        meaningZh: String(v?.meaningZh || "本课核心词").trim(),
        example: String(v?.example || "").trim(),
      }))
      .filter((v) => v.word.length > 0);

    const rawGrammar = Array.isArray(rawData.grammarPatterns) ? rawData.grammarPatterns : [];
    const grammarPatterns = rawGrammar
      .map((g: Record<string, unknown>) => ({
        pattern: String(g?.pattern || "").trim(),
        explanationZh: String(g?.explanationZh || "本课重点句型").trim(),
        example: String(g?.example || "").trim(),
      }))
      .filter((g) => g.pattern.length > 0);

    if (grammarPatterns.length === 0) {
      const sampleWord = vocabulary[0]?.word || "this";
      grammarPatterns.push({
        pattern: `I like ${sampleWord} because ...`,
        explanationZh: "用本课词汇表达自己的喜好与理由",
        example: `I like ${sampleWord} because it is fun!`,
      });
    }

    const rawMissions = Array.isArray(rawData.missions) ? rawData.missions : [];
    const missions = rawMissions
      .map((m: Record<string, unknown>, idx: number) => ({
        id: String(m?.id || `m_${Date.now()}_${idx + 1}`),
        titleZh: String(m?.titleZh || `在对话中用出本课新词 #${idx + 1}`).trim(),
        targetPhrase: String(m?.targetPhrase || vocabulary[idx]?.word || "speak out").trim(),
        hintEn: String(
          m?.hintEn || `I want to talk about ${vocabulary[idx]?.word || "our textbook"}!`
        ).trim(),
      }))
      .filter((m) => m.titleZh.length > 0);

    if (missions.length === 0) {
      const w1 = vocabulary[0]?.word || "favorite";
      const w2 = vocabulary[1]?.word || "fun";
      missions.push(
        {
          id: `m_${Date.now()}_1`,
          titleZh: `用本课新词「${w1}」说一句完整的话`,
          targetPhrase: w1,
          hintEn: `I really like ${w1}!`,
        },
        {
          id: `m_${Date.now()}_2`,
          titleZh: `在回应伙伴时用上「${w2}」`,
          targetPhrase: w2,
          hintEn: `I think it is very ${w2}!`,
        }
      );
    }

    return {
      unitTitle: String(rawData.unitTitle || "课本新单元 · 口语实战").trim(),
      sceneSummary: String(
        rawData.sceneSummary || "把刚才拍下的课本词汇和句型直接用到真实对话中！"
      ).trim(),
      openingLine: String(
        rawData.openingLine ||
          `Hey! I saw your new textbook page—do you want to start with "${vocabulary[0]?.word || "the first word"}" or make a fun sentence together?`
      ).trim(),
      openingLineZh: String(
        rawData.openingLineZh || "嘿！我看到你的新课本啦，我们先从第一个新词聊起，还是直接造个有趣句子？"
      ).trim(),
      vocabulary,
      grammarPatterns,
      missions,
    };
  }

  // 1a. Direct raw binary upload (bypasses browser FileReader/Base64 failures on iOS HEIC & large JPGs!)
  app.post(
    "/api/textbook/scan-file",
    express.raw({ type: "*/*", limit: "30mb" }),
    async (req, res) => {
      try {
        const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.from([]);
        if (buf.length === 0) {
          return res.status(400).json({ error: "未收到图片数据，请重新选择照片。" });
        }

        const targetLanguage = String(req.query.targetLanguage || "en");
        const goalTrack = String(req.query.goalTrack || "textbook_mastery");
        const noteText = String(req.query.noteText || "").trim() || undefined;
        const fileName = String(req.query.fileName || "");
        const headerMime = String(req.headers["content-type"] || "").split(";")[0].trim();
        const detectedMime = detectMimeFromBuffer(buf, headerMime, fileName);

        const result = await analyzeTextbookPayload({
          imageBase64: buf.toString("base64"),
          mimeType: detectedMime,
          targetLanguage,
          goalTrack,
          noteText,
        });
        return res.json(result);
      } catch (err) {
        return handleApiError(res, err, "textbook/scan-file");
      }
    }
  );

  // Pure-Buffer multipart/form-data parser for native <form> fallback (when browser JS FileReader is blocked)
  const parseMultipartFormData = (rawBuf: Buffer, contentTypeHeader: string) => {
    const match = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(contentTypeHeader || "");
    const boundary = match?.[1] || match?.[2];
    const fields: Record<string, string> = {};
    let fileBuf: Buffer | null = null;
    let fileName = "";
    let fileMime = "";

    if (!boundary) return { fields, fileBuf, fileName, fileMime };

    const delim = Buffer.from(`--${boundary}`);
    const headerSep = Buffer.from("\r\n\r\n");
    let pos = rawBuf.indexOf(delim);

    while (pos !== -1) {
      const partStart = pos + delim.length;
      if (rawBuf.subarray(partStart, partStart + 2).toString("ascii") === "--") break;
      const nextPos = rawBuf.indexOf(delim, partStart);
      if (nextPos === -1) break;

      const bodyStartOffset =
        rawBuf[partStart] === 0x0d && rawBuf[partStart + 1] === 0x0a ? partStart + 2 : partStart;
      const partBuf = rawBuf.subarray(bodyStartOffset, nextPos);
      const sepIdx = partBuf.indexOf(headerSep);

      if (sepIdx !== -1) {
        const headerStr = partBuf.subarray(0, sepIdx).toString("utf8");
        let contentBuf = partBuf.subarray(sepIdx + 4);
        if (
          contentBuf.length >= 2 &&
          contentBuf[contentBuf.length - 2] === 0x0d &&
          contentBuf[contentBuf.length - 1] === 0x0a
        ) {
          contentBuf = contentBuf.subarray(0, contentBuf.length - 2);
        }

        const nameMatch = /name="([^"]+)"/i.exec(headerStr);
        const fnMatch = /filename="([^"]*)"/i.exec(headerStr);
        const ctMatch = /content-type:\s*([^\r\n;]+)/i.exec(headerStr);
        const fieldName = nameMatch?.[1] || "";

        if (fnMatch) {
          fileBuf = contentBuf;
          fileName = fnMatch[1] || "photo.jpg";
          fileMime = ctMatch?.[1]?.trim() || "";
        } else if (fieldName) {
          fields[fieldName] = contentBuf.toString("utf8");
        }
      }

      pos = nextPos;
    }

    return { fields, fileBuf, fileName, fileMime };
  };

  // 1a-2. Native HTML <form encType="multipart/form-data"> fallback (bypasses JS FileReader/Blob sandbox completely)
  app.post(
    "/api/textbook/scan-form",
    express.raw({ type: "multipart/form-data", limit: "30mb" }),
    async (req, res) => {
      const sendPostMessageHtml = (payload: Record<string, unknown>) => {
        const safeJson = JSON.stringify(payload).replace(/</g, "\\u003c");
        res
          .status(200)
          .type("text/html; charset=utf-8")
          .send(
            `<!doctype html><html><body><script>window.parent.postMessage(${safeJson},"*");</script></body></html>`
          );
      };

      let uploadToken = "";
      try {
        const rawBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.from([]);
        const ct = String(req.headers["content-type"] || "");
        const { fields, fileBuf, fileName, fileMime } = parseMultipartFormData(rawBuf, ct);
        uploadToken = fields.uploadToken || "";

        if (!fileBuf || fileBuf.length === 0) {
          return sendPostMessageHtml({
            type: "LINGOSPARK_FORM_SCAN",
            uploadToken,
            ok: false,
            error:
              "浏览器未发送该文件的图片数据（0 字节），说明该照片位于系统受限目录或尚未从 iCloud 下载到本机。请先把照片拖到桌面再选，或复制图片后直接粘贴（Cmd+V / Ctrl+V）。",
          });
        }

        const detectedMime = detectMimeFromBuffer(fileBuf, fileMime, fileName);
        const result = await analyzeTextbookPayload({
          imageBase64: fileBuf.toString("base64"),
          mimeType: detectedMime,
          targetLanguage: fields.targetLanguage || "en",
          goalTrack: fields.goalTrack || "textbook_mastery",
          noteText: (fields.noteText || "").trim() || undefined,
        });

        return sendPostMessageHtml({
          type: "LINGOSPARK_FORM_SCAN",
          uploadToken,
          ok: true,
          data: result,
        });
      } catch (err) {
        return sendPostMessageHtml({
          type: "LINGOSPARK_FORM_SCAN",
          uploadToken,
          ok: false,
          error: formatFriendlyAiError(err),
        });
      }
    }
  );

  // In-memory store for chunked JSON uploads (prevents proxy body-size limits on large iOS HEIC/JPG photos)
  const pendingUploads = new Map<
    string,
    { chunks: string[]; total: number; createdAt: number }
  >();

  const cleanupOldUploads = () => {
    const cutoff = Date.now() - 5 * 60 * 1000;
    for (const [id, entry] of pendingUploads.entries()) {
      if (entry.createdAt < cutoff) pendingUploads.delete(id);
    }
  };

  // 1b. Receive one small base64 JSON chunk (<= 350KB each)
  app.post("/api/textbook/upload-chunk", (req, res) => {
    try {
      cleanupOldUploads();
      const { uploadId, index, total, chunk } = req.body as {
        uploadId?: string;
        index?: number;
        total?: number;
        chunk?: string;
      };
      if (
        !uploadId ||
        typeof index !== "number" ||
        typeof total !== "number" ||
        total < 1 ||
        total > 120 ||
        index < 0 ||
        index >= total ||
        typeof chunk !== "string"
      ) {
        return res.status(400).json({ error: "无效的图片分片参数。" });
      }
      let entry = pendingUploads.get(uploadId);
      if (!entry) {
        entry = { chunks: new Array(total).fill(""), total, createdAt: Date.now() };
        pendingUploads.set(uploadId, entry);
      }
      entry.chunks[index] = chunk;
      entry.createdAt = Date.now();
      return res.json({ ok: true, index, total });
    } catch (err) {
      return handleApiError(res, err, "textbook/upload-chunk");
    }
  });

  // 1c. Finalize chunked upload & analyze with magic-byte MIME detection
  app.post("/api/textbook/scan-upload", async (req, res) => {
    try {
      const {
        uploadId,
        fileName,
        mimeType,
        targetLanguage = "en",
        goalTrack = "textbook_mastery",
        noteText,
      } = req.body as {
        uploadId?: string;
        fileName?: string;
        mimeType?: string;
        targetLanguage?: string;
        goalTrack?: string;
        noteText?: string;
      };
      if (!uploadId) {
        return res.status(400).json({ error: "缺少上传标识，请重新上传图片。" });
      }
      const entry = pendingUploads.get(uploadId);
      if (!entry) {
        return res.status(400).json({ error: "上传已超时，请重新选择图片。" });
      }
      pendingUploads.delete(uploadId);

      const fullBase64 = entry.chunks.join("");
      const buf = Buffer.from(fullBase64, "base64");
      if (buf.length === 0) {
        return res.status(400).json({ error: "图片数据为空，请重新选择照片。" });
      }
      const detectedMime = detectMimeFromBuffer(buf, mimeType, fileName);

      const result = await analyzeTextbookPayload({
        imageBase64: fullBase64,
        mimeType: detectedMime,
        targetLanguage,
        goalTrack,
        noteText,
      });
      return res.json(result);
    } catch (err) {
      return handleApiError(res, err, "textbook/scan-upload");
    }
  });

  // 1d. Standard JSON scan endpoint (compressed JPEG, small HEIC/PNG, or text-only textbook notes)
  app.post("/api/textbook/scan", async (req, res) => {
    try {
      const {
        imageBase64,
        mimeType,
        fileName,
        targetLanguage = "en",
        goalTrack = "textbook_mastery",
        noteText,
      } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        fileName?: string;
        targetLanguage?: string;
        goalTrack?: string;
        noteText?: string;
      };

      if (!imageBase64 && !noteText) {
        return res.status(400).json({ error: "请上传课本照片或输入本课核心词句。" });
      }

      let resolvedMime = mimeType;
      if (imageBase64) {
        const headerBytes = Buffer.from(imageBase64.slice(0, 48), "base64");
        resolvedMime = detectMimeFromBuffer(headerBytes, mimeType, fileName);
      }

      const result = await analyzeTextbookPayload({
        imageBase64,
        mimeType: resolvedMime,
        targetLanguage,
        goalTrack,
        noteText,
      });
      return res.json(result);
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

      const response = await generateWithFallback({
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

  // 5. Adaptive i+1 Leveled Micro-Story Generator (Speak -> Read -> Retell)
  app.post("/api/reading/generate", async (req, res) => {
    try {
      const {
        targetLanguage = "en",
        goalTrack = "textbook_mastery",
        difficultyLevel = "standard",
        focusWords = [],
        topic = "A funny surprise after school",
        companionName = "Momo",
        avoidTitles = [],
      } = req.body as {
        targetLanguage?: string;
        goalTrack?: string;
        difficultyLevel?: string;
        focusWords?: string[];
        topic?: string;
        companionName?: string;
        avoidTitles?: string[];
      };

      const lang = LANGUAGE_LABELS[targetLanguage] ?? LANGUAGE_LABELS.en;
      const wordRange =
        difficultyLevel === "easy"
          ? "65-95 words across 2 short paragraphs"
          : difficultyLevel === "challenge"
          ? "125-165 words across 2-3 vivid paragraphs"
          : "90-130 words across 2 lively paragraphs";

      const cleanFocusWords = Array.isArray(focusWords)
        ? focusWords.map((w) => String(w || "").trim()).filter(Boolean).slice(0, 8)
        : [];
      const wordsPrompt =
        cleanFocusWords.length > 0
          ? cleanFocusWords.join(", ")
          : "adventure, favorite, excited, share, remember";
      const avoidLine =
        Array.isArray(avoidTitles) && avoidTitles.length > 0
          ? `Do NOT reuse these previous titles: ${avoidTitles.slice(0, 8).join("; ")}. Invent a fresh, playful new plot.`
          : "";

      const response = await generateWithFallback({
        model: "gemini-4-hydrogen",
        contents: `Write a fresh, joyful, age-appropriate (7-12 yrs) short picture-book story in ${lang.name} starring the child's cartoon buddy ${companionName}.
Length: ${wordRange}.
Goal track: ${GOAL_LABELS[goalTrack] ?? GOAL_LABELS.textbook_mastery}.
Topic inspiration: ${topic}.
${avoidLine}
Target i+1 vocabulary words to weave naturally into the story: ${wordsPrompt}.
Keep 90% of words easy and familiar so the child can read aloud smoothly, and include 4-6 focus words in glossary with phonetics & Chinese meanings.
Include 1 fun 3-option comprehension question AND 1 short 1-sentence oral retell prompt in Chinese (writingPromptZh) with a spoken starter sentence (writingStarter) in ${lang.name}.
CRITICAL: Return ALL required JSON fields including a non-empty paragraphs array and glossary array.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: [
              "title",
              "titleZh",
              "levelLabel",
              "paragraphs",
              "translationZh",
              "glossary",
              "quizQuestion",
              "quizOptions",
              "quizAnswerIndex",
              "writingPromptZh",
              "writingStarter",
            ],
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
                  required: ["word", "phonetic", "meaningZh"],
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

      const raw = parseSafeJson<Record<string, unknown> | null>(response.text, null);
      if (!raw) {
        return res.status(502).json({ error: "故事生成结果解析失败，请再点一次重试。" });
      }

      const rawParagraphs = Array.isArray(raw.paragraphs)
        ? raw.paragraphs.map((p) => String(p || "").trim()).filter(Boolean)
        : [];
      const fallbackWord1 = cleanFocusWords[0] || "adventure";
      const fallbackWord2 = cleanFocusWords[1] || "delicious";
      const paragraphs =
        rawParagraphs.length > 0
          ? rawParagraphs
          : [
              `${companionName} waves hello on a bright morning. "Today is our ${fallbackWord1} day!" says ${companionName} with a big smile.`,
              `Together, we share a ${fallbackWord2} snack and discover a fun new surprise before sunset.`,
            ];

      const rawGlossary = Array.isArray(raw.glossary) ? raw.glossary : [];
      const glossary = rawGlossary
        .map((g: unknown) => {
          const obj = (g && typeof g === "object" ? g : {}) as Record<string, unknown>;
          return {
            word: String(obj.word || "").trim(),
            phonetic: String(obj.phonetic || "").trim(),
            meaningZh: String(obj.meaningZh || "故事核心词").trim(),
          };
        })
        .filter((g) => g.word.length > 0);

      const safeGlossary =
        glossary.length > 0
          ? glossary
          : (cleanFocusWords.length > 0 ? cleanFocusWords.slice(0, 4) : [fallbackWord1, fallbackWord2]).map(
              (w) => ({ word: w, phonetic: "", meaningZh: "本篇核心词" })
            );

      const rawOptions = Array.isArray(raw.quizOptions)
        ? raw.quizOptions.map((o) => String(o || "").trim()).filter(Boolean)
        : [];
      const quizOptions =
        rawOptions.length >= 2
          ? rawOptions.slice(0, 3)
          : [
              `${companionName} starts a fun ${fallbackWord1} together`,
              "Everyone goes straight to sleep at noon",
              "It snows inside the classroom",
            ];

      const rawIdx = Number(raw.quizAnswerIndex);
      const quizAnswerIndex =
        Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx < quizOptions.length ? rawIdx : 0;

      return res.json({
        title: String(raw.title || `${companionName}'s New Adventure`).trim(),
        titleZh: String(raw.titleZh || `${companionName} 的全新奇遇`).trim(),
        levelLabel: String(raw.levelLabel || "蓝思 320L · 专属定制").trim(),
        paragraphs,
        translationZh: String(
          raw.translationZh || `${companionName} 邀请你一起开启一场有趣的新冒险，把刚学的新单词用进故事里！`
        ).trim(),
        glossary: safeGlossary,
        quizQuestion: String(
          raw.quizQuestion || `What happens in ${companionName}'s story today?`
        ).trim(),
        quizOptions,
        quizAnswerIndex,
        writingPromptZh: String(
          raw.writingPromptZh || "用 1 句话开口复述这个故事里你最喜欢的部分，领走星星奖励！"
        ).trim(),
        writingStarter: String(
          raw.writingStarter || `In this story, ${companionName} and I...`
        ).trim(),
      });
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
      const response = await generateWithFallback({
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

      const response = await generateWithFallback({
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

  // 8. 3D Blind-Box Designer Toy Companion Customizer
  app.post("/api/companion/design", async (req, res) => {
    try {
      const { inspiration } = req.body as { inspiration?: string };
      if (!inspiration || !inspiration.trim()) {
        return res.status(400).json({ error: "请先输入你想定制的潮玩伙伴风格描述。" });
      }

      const response = await generateWithFallback({
        model: "gemini-4-hydrogen",
        contents: `A child wants to customize an original 3D blind-box vinyl designer toy AI language buddy based on this vibe: "${inspiration.trim()}".
Pick the closest matching original 3D blind-box doll mold from our 8 studio-rendered figurines and customize its personality, expression mood, studio backdrop lighting, voice, name, and bilingual catchphrase:
- dollMoldId (choose ONE exact ID):
  * "mold_momo" — cool playful girl with cobalt-blue ribbed knit beanie, twin charcoal-plum space buns, mint oversized sweater over white collar, navy plaid culottes, tiny silver cassette player necklace
  * "mold_theo" — cool thoughtful boy with sandy-blonde wavy hair, terracotta quilted utility vest over cream waffle knit, charcoal corduroy pants, holding vintage teal toy film camera
  * "mold_chloe" — clever chill girl with ash-brown braided pigtails, oversized octagonal gold wire glasses, lavender knit sweater vest with star emblem, navy wide trousers, holding astronomy notebook
  * "mold_bobo" — warm joyful boy with fluffy jet-black curls, tiny pastel band-aid on rosy cheek, mustard puffer vest over striped tee, sage cargo joggers, tiny green plush dinosaur backpack charm
  * "mold_luna" — dreamy art-student girl with wavy chestnut bob, camel wool beret, cream cable-knit cardigan, pleated denim skirt, holding sketchbook
  * "mold_kai" — cheerful retro skater boy with backwards mustard corduroy cap, forest-green & cream varsity jacket, khaki cargo pants, holding mini skateboard
  * "mold_yumi" — sweet lively girl with cocoa wavy bob and pastel star hairclips, butter-yellow apron over peach-gingham shirt, cream corduroy pants, tiny croissant crossbody pouch
  * "mold_finn" — energetic curious boy with copper-ginger curls, translucent tangerine aviator goggles on forehead, sky-blue quilted planet bomber jacket, stone-grey cargo pants, silver rocket charm
- moodTag: "CALM" | "CURIOUS" | "DETERMINED" | "RELAXED" | "SURPRISED" | "NERVOUS" | "SAD" | "SILLY"
- studioBackdrop: "gallery" | "warm_sand" | "sky_mist" | "sage_clay" | "peach_studio" | "lilac_soft"
- personality: "sassy" | "coach" | "scholar" | "warm"
- voiceName: "Kore" | "Puck" | "Zephyr" | "Fenrir" | "Charon"
Keep the name cute, original, and kid-friendly. Write a fun English catchphrase + lively Chinese translation.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              titleZh: { type: Type.STRING },
              dollMoldId: { type: Type.STRING },
              moodTag: { type: Type.STRING },
              studioBackdrop: { type: Type.STRING },
              outfitNoteZh: { type: Type.STRING },
              personality: { type: Type.STRING },
              voiceName: { type: Type.STRING },
              catchphrase: { type: Type.STRING },
              catchphraseZh: { type: Type.STRING },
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

  const COACH_LANGUAGE_NAMES: Record<string, string> = {
    zh: "Mandarin Chinese (普通话，重点评估四声声调、平翘舌、前后鼻音与轻声)",
    en: "English (focus on phonemes/IPA, /θ/ /ð/, vowel length, and word stress)",
    fr: "French (focus on nasal vowels, uvular /ʁ/, and rounded /y/)",
    ja: "Japanese (focus on pitch accent, long vowels, and sokuon geminates)",
    es: "Spanish (focus on rolled rr, pure vowels, and syllable stress)",
    de: "German (focus on umlauts ü/ö, ich-Laut, and final devoicing)",
    ko: "Korean (focus on lax/tense/aspirated stops and batchim assimilation)",
    it: "Italian (focus on double consonants, rolled r, and open vowels)",
  };

  // 9. AI Pronunciation Coach — Per-Tone & Per-Phoneme Scoring (supports real audio or text)
  app.post("/api/pronounce/assess", async (req, res) => {
    try {
      const {
        targetText,
        languageId = "zh",
        audioBase64,
        mimeType = "audio/webm",
        spokenText,
      } = req.body as {
        targetText?: string;
        languageId?: string;
        audioBase64?: string;
        mimeType?: string;
        spokenText?: string;
      };

      if (!targetText || !targetText.trim()) {
        return res.status(400).json({ error: "缺少要评测的目标词句。" });
      }

      const langDesc = COACH_LANGUAGE_NAMES[languageId] ?? COACH_LANGUAGE_NAMES.zh;
      const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];

      if (audioBase64) {
        parts.push({
          inlineData: {
            mimeType,
            data: audioBase64,
          },
        });
      }

      parts.push({
        text: `You are a precision AI Pronunciation Coach for ${langDesc}.
Target word/phrase to pronounce: "${targetText.trim()}"
${audioBase64 ? "Evaluate the attached learner audio carefully: listen to every syllable, tone contour/pitch, consonant, vowel, and rhythm." : `Learner self-check/typed utterance: "${(spokenText || targetText).trim()}". Evaluate the expected pronunciation pitfalls and give realistic diagnostic scoring (typically 74-92) highlighting the trickiest tone/phoneme in this target so the learner gets actionable coaching.`}
Return strict JSON with:
- heardText: what was heard/transcribed
- overallScore: integer 0-100
- toneAccuracyScore: integer 0-100 (for Chinese/Japanese: tone/pitch accuracy; for others: stress & intonation accuracy)
- phonemeAccuracyScore: integer 0-100 (consonants & vowels accuracy)
- fluencyScore: integer 0-100
- summaryZh: 1 encouraging Chinese sentence summarizing what sounded great and the #1 sound to improve
- mouthGuideZh: 1 concrete Chinese articulation tip (tongue/lips/airflow)
- weakFocusTags: 1-2 short Chinese tags of sounds needing practice (e.g. "翘舌音 zh", "三声调值", "咬舌音 /θ/")
- units: break targetText into individual characters (for zh/ja/ko) or syllables/phoneme chunks (for en/fr/es/de/it), max 10 items. Each item MUST have:
  - unit: character or syllable
  - phonetic: pinyin with tone mark (for zh) or IPA/phonetic guide
  - toneLabel: for zh e.g. "1声" / "2声" / "3声" / "4声" / "轻声"; for others e.g. "重读" / "轻读" / "高音"
  - toneScore: integer 0-100
  - phonemeScore: integer 0-100
  - status: "accurate" (>=88) | "close" (75-87) | "needs_work" (<75)
  - tipZh: short Chinese coaching tip for this unit`,
      });

      const response = await generateWithFallback({
        model: "gemini-4-hydrogen",
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: [
              "heardText",
              "overallScore",
              "toneAccuracyScore",
              "phonemeAccuracyScore",
              "fluencyScore",
              "summaryZh",
              "mouthGuideZh",
              "weakFocusTags",
              "units",
            ],
            properties: {
              heardText: { type: Type.STRING },
              overallScore: { type: Type.INTEGER },
              toneAccuracyScore: { type: Type.INTEGER },
              phonemeAccuracyScore: { type: Type.INTEGER },
              fluencyScore: { type: Type.INTEGER },
              summaryZh: { type: Type.STRING },
              mouthGuideZh: { type: Type.STRING },
              weakFocusTags: { type: Type.ARRAY, items: { type: Type.STRING } },
              units: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: [
                    "unit",
                    "phonetic",
                    "toneLabel",
                    "toneScore",
                    "phonemeScore",
                    "status",
                    "tipZh",
                  ],
                  properties: {
                    unit: { type: Type.STRING },
                    phonetic: { type: Type.STRING },
                    toneLabel: { type: Type.STRING },
                    toneScore: { type: Type.INTEGER },
                    phonemeScore: { type: Type.INTEGER },
                    status: { type: Type.STRING },
                    tipZh: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const raw = parseSafeJson<Record<string, unknown> | null>(response.text, null);
      if (!raw) {
        return res.status(502).json({ error: "发音评测结果解析失败，请重试。" });
      }

      const clamp = (n: unknown, def = 82) => {
        const num = Number(n);
        if (!Number.isFinite(num)) return def;
        return Math.max(0, Math.min(100, Math.round(num)));
      };

      const rawUnits = Array.isArray(raw.units) ? raw.units : [];
      const units = rawUnits.map((u: Record<string, unknown>) => {
        const pScore = clamp(u?.phonemeScore, 84);
        const tScore = clamp(u?.toneScore, 82);
        const avg = Math.round((pScore + tScore) / 2);
        const status = avg >= 88 ? "accurate" : avg >= 75 ? "close" : "needs_work";
        return {
          unit: String(u?.unit || "").trim() || targetText.trim(),
          phonetic: String(u?.phonetic || "").trim(),
          toneLabel: String(u?.toneLabel || "").trim(),
          toneScore: tScore,
          phonemeScore: pScore,
          status,
          tipZh: String(u?.tipZh || "保持口型饱满、节奏清晰。").trim(),
        };
      });

      return res.json({
        targetText: targetText.trim(),
        languageId,
        heardText: String(raw.heardText || targetText.trim()),
        overallScore: clamp(raw.overallScore, 84),
        toneAccuracyScore: clamp(raw.toneAccuracyScore, 82),
        phonemeAccuracyScore: clamp(raw.phonemeAccuracyScore, 85),
        fluencyScore: clamp(raw.fluencyScore, 86),
        summaryZh: String(raw.summaryZh || "整体发音清晰，注意把重点声调和口型发到位。"),
        mouthGuideZh: String(raw.mouthGuideZh || "放慢半拍，先把关键音节的舌位和声调发饱满。"),
        weakFocusTags: Array.isArray(raw.weakFocusTags)
          ? raw.weakFocusTags.map((t) => String(t)).filter(Boolean).slice(0, 3)
          : ["声调与音准"],
        units,
      });
    } catch (err) {
      return handleApiError(res, err, "pronounce/assess");
    }
  });

  // 10. HSKK Oral Exam Simulator Scoring (Beginner / Intermediate / Advanced)
  app.post("/api/pronounce/hskk", async (req, res) => {
    try {
      const {
        level = "beginner",
        promptTitle = "",
        promptText = "",
        audioBase64,
        mimeType = "audio/webm",
        spokenText,
      } = req.body as {
        level?: string;
        promptTitle?: string;
        promptText?: string;
        audioBase64?: string;
        mimeType?: string;
        spokenText?: string;
      };

      if (!audioBase64 && (!spokenText || !spokenText.trim())) {
        return res.status(400).json({ error: "请先录音作答或输入口语模拟回答。" });
      }

      const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];
      if (audioBase64) {
        parts.push({
          inlineData: {
            mimeType,
            data: audioBase64,
          },
        });
      }

      parts.push({
        text: `You are an official HSKK (HSK Speaking Test) examiner evaluating a ${level} level candidate.
Exam Topic: "${promptTitle}"
Exam Prompt: "${promptText}"
${audioBase64 ? "Listen carefully to the candidate's Mandarin audio recording." : `Candidate response transcript: "${(spokenText || "").trim()}"`}
Grade strictly on the HSKK 100-point scale (60+ passes) and return JSON:
- transcript: accurate Mandarin transcription of what the candidate said
- totalScore: integer 0-100
- pronunciationScore: integer 0-100 (initials/finals clarity)
- toneScore: integer 0-100 (4 tones + tone sandhi + neutral tone)
- fluencyScore: integer 0-100 (coherence, pauses, task completion)
- passStatus: "通过" (if >=75) | "接近过线" (60-74) | "需冲刺" (<60)
- feedbackZh: 2 concise sentences of constructive HSKK examiner feedback in Chinese
- weakSounds: 2-3 specific Mandarin sounds/tones to drill next (e.g. "三声变调", "后鼻音 ng")
- improvedSample: a polished, natural HSKK model answer in Mandarin`,
      });

      const response = await generateWithFallback({
        model: "gemini-4-hydrogen",
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: [
              "transcript",
              "totalScore",
              "pronunciationScore",
              "toneScore",
              "fluencyScore",
              "passStatus",
              "feedbackZh",
              "weakSounds",
              "improvedSample",
            ],
            properties: {
              transcript: { type: Type.STRING },
              totalScore: { type: Type.INTEGER },
              pronunciationScore: { type: Type.INTEGER },
              toneScore: { type: Type.INTEGER },
              fluencyScore: { type: Type.INTEGER },
              passStatus: { type: Type.STRING },
              feedbackZh: { type: Type.STRING },
              weakSounds: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvedSample: { type: Type.STRING },
            },
          },
        },
      });

      const raw = parseSafeJson<Record<string, unknown> | null>(response.text, null);
      if (!raw) {
        return res.status(502).json({ error: "HSKK 评分解析失败，请重试。" });
      }
      const total = Math.max(0, Math.min(100, Math.round(Number(raw.totalScore) || 78)));
      const passStatus = total >= 75 ? "通过" : total >= 60 ? "接近过线" : "需冲刺";
      return res.json({
        id: `hskk_${Date.now()}`,
        level,
        promptTitle,
        transcript: String(raw.transcript || spokenText || "已完成口语作答"),
        totalScore: total,
        pronunciationScore: Math.max(0, Math.min(100, Math.round(Number(raw.pronunciationScore) || 80))),
        toneScore: Math.max(0, Math.min(100, Math.round(Number(raw.toneScore) || 76))),
        fluencyScore: Math.max(0, Math.min(100, Math.round(Number(raw.fluencyScore) || 80))),
        passStatus,
        feedbackZh: String(raw.feedbackZh || "表达自然清晰，建议放慢重点词声调过渡并加强语流连贯性。"),
        weakSounds: Array.isArray(raw.weakSounds)
          ? raw.weakSounds.map((s) => String(s)).filter(Boolean).slice(0, 4)
          : ["声调连贯度"],
        improvedSample: String(raw.improvedSample || promptText),
        createdAt: new Date().toISOString().slice(0, 10),
      });
    } catch (err) {
      return handleApiError(res, err, "pronounce/hskk");
    }
  });

  // 11. Free Chinese Pronunciation & Custom Text Analyzer Tool (Organic SEO Tool)
  app.post("/api/pronounce/chinese-tool", async (req, res) => {
    try {
      const { text, languageId = "zh" } = req.body as {
        text?: string;
        languageId?: string;
      };
      if (!text || !text.trim()) {
        return res.status(400).json({ error: "请输入想分析发音的中文或自定义文本。" });
      }

      const langDesc = COACH_LANGUAGE_NAMES[languageId] ?? COACH_LANGUAGE_NAMES.zh;
      const response = await generateWithFallback({
        model: "gemini-4-hydrogen",
        contents: `Break down the pronunciation of this text for ${langDesc}:
"${text.trim().slice(0, 120)}"
Return JSON with:
- fullPhonetic: complete pinyin with tone marks (for zh) or IPA/reading guide
- overallTipZh: 1-2 concise Chinese sentences pointing out key tone sandhi, tricky initials/finals, or stress rules
- trickyTags: 2-3 short Chinese labels of phonetic challenges in this text (e.g. "平翘舌切换", "三声连读变调")
- units: up to 16 character/syllable items, each with:
  - unit: character or word
  - phonetic: pinyin/IPA
  - toneLabel: e.g. "1声" / "2声" / "3声" / "4声" / "轻声" / "重读"
  - difficulty: "easy" | "tricky"
  - mouthTipZh: short tongue/tone coaching tip`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: ["fullPhonetic", "overallTipZh", "trickyTags", "units"],
            properties: {
              fullPhonetic: { type: Type.STRING },
              overallTipZh: { type: Type.STRING },
              trickyTags: { type: Type.ARRAY, items: { type: Type.STRING } },
              units: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ["unit", "phonetic", "toneLabel", "difficulty", "mouthTipZh"],
                  properties: {
                    unit: { type: Type.STRING },
                    phonetic: { type: Type.STRING },
                    toneLabel: { type: Type.STRING },
                    difficulty: { type: Type.STRING },
                    mouthTipZh: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const data = parseSafeJson<Record<string, unknown> | null>(response.text, null);
      if (!data) {
        return res.status(502).json({ error: "中文发音拆解失败，请重试。" });
      }
      return res.json(data);
    } catch (err) {
      return handleApiError(res, err, "pronounce/chinese-tool");
    }
  });

  // 12. YouTube Cartoon/Kids Movie Summary Gate Verification (Unlocks Next Video Only on Pass)
  app.post("/api/video/verify-summary", async (req, res) => {
    try {
      const {
        videoTitle = "",
        referenceContext = "",
        targetLanguage = "en",
        childSummary = "",
      } = req.body as {
        videoTitle?: string;
        referenceContext?: string;
        targetLanguage?: string;
        childSummary?: string;
      };

      const cleaned = childSummary.trim();
      if (cleaned.length < 4) {
        return res.json({
          passed: false,
          score: 20,
          praiseZh: "你已经迈出第一步啦！",
          feedbackZh: "再多说一点点吧：动画里的主角是谁、发生了什么有趣的事？写 1 句完整的话就能解锁下一集哦！",
          keyTakeaway: "",
          suggestedSentence: "",
        });
      }

      const lang = LANGUAGE_LABELS[targetLanguage] ?? LANGUAGE_LABELS.en;
      const response = await generateWithFallback({
        model: "gemini-4-hydrogen",
        contents: `You are a warm, encouraging children's language teacher checking whether a 6-13 year old child genuinely watched and understood a kids cartoon / animated movie clip before unlocking the next video.
Video Title: "${videoTitle}"
Video Plot Context: "${referenceContext}"
Target Language Being Learned: ${lang.name}
Child's Summary (may be in ${lang.name}, Chinese, or mixed): "${cleaned.slice(0, 600)}"

STRICT GATE RULES:
1. Set passed = true ONLY if the child's summary genuinely mentions at least 1 real character, action, object, or story event consistent with the video (even in very simple broken English/French/Japanese or Chinese!).
2. Set passed = false if the input is gibberish ("asdf", "1234", "aaa"), generic filler without content ("good", "nice", "很好看", "不错", "看完了", "不知道"), or completely unrelated to the video.
3. Keep praiseZh and feedbackZh warm, kid-friendly, and concise in Chinese.
4. Provide suggestedSentence: a clean, simple 1-sentence model summary in ${lang.name} that the child can listen to and imitate.
5. Provide score (integer 0-100; >= 65 when passed is true, < 60 when passed is false).`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: [
              "passed",
              "score",
              "praiseZh",
              "feedbackZh",
              "keyTakeaway",
              "suggestedSentence",
            ],
            properties: {
              passed: { type: Type.BOOLEAN },
              score: { type: Type.INTEGER },
              praiseZh: { type: Type.STRING },
              feedbackZh: { type: Type.STRING },
              keyTakeaway: { type: Type.STRING },
              suggestedSentence: { type: Type.STRING },
            },
          },
        },
      });

      const raw = parseSafeJson<Record<string, unknown> | null>(response.text, null);
      if (!raw) {
        return res.status(502).json({ error: "视频概括审核结果解析失败，请再试一次。" });
      }

      const passed = Boolean(raw.passed);
      const rawScore = Number(raw.score);
      const score = Number.isFinite(rawScore)
        ? Math.max(0, Math.min(100, Math.round(rawScore)))
        : passed
        ? 85
        : 40;

      return res.json({
        passed,
        score,
        praiseZh: String(
          raw.praiseZh || (passed ? "抓住了视频的关键情节，真棒！" : "再认真回想一下视频画面哦！")
        ),
        feedbackZh: String(
          raw.feedbackZh ||
            (passed
              ? "你已经听懂了这集的主要内容，下一个动画视频已为你解锁！"
              : "试着说出主角的名字或他/她做了一件什么事，通过后就能解锁下一个视频。")
        ),
        keyTakeaway: String(raw.keyTakeaway || ""),
        suggestedSentence: String(raw.suggestedSentence || ""),
      });
    } catch (err) {
      return handleApiError(res, err, "video/verify-summary");
    }
  });

  // 13. Under-5-Minute Language Placement Test Evaluator -> Calibrated CEFR/Lexile Level + 5-Axis Radar Scores
  app.post("/api/assessment/evaluate", async (req, res) => {
    try {
      const {
        targetLanguage = "en",
        grade = "小学三年级",
        studyDuration = "1 - 2 年",
        durationSeconds = 120,
        listeningCorrect = false,
        readingCorrect = false,
        grammarCorrectCount = 0,
        grammarTotal = 2,
        speakingPrompt = "",
        speakingResponse = "",
        writingPrompt = "",
        writingResponse = "",
      } = req.body as {
        targetLanguage?: string;
        grade?: string;
        studyDuration?: string;
        durationSeconds?: number;
        listeningCorrect?: boolean;
        readingCorrect?: boolean;
        grammarCorrectCount?: number;
        grammarTotal?: number;
        speakingPrompt?: string;
        speakingResponse?: string;
        writingPrompt?: string;
        writingResponse?: string;
      };

      const lang = LANGUAGE_LABELS[targetLanguage] ?? LANGUAGE_LABELS.en;
      const gTotal = Math.max(1, Number(grammarTotal) || 2);
      const gCorrect = Math.max(0, Math.min(gTotal, Number(grammarCorrectCount) || 0));

      const response = await generateWithFallback({
        model: "gemini-4-hydrogen",
        contents: `You are a friendly, calibrated children's language placement specialist evaluating a quick under-5-minute placement test for a child learning ${lang.name}.
Learner profile: Grade "${grade}", Study duration "${studyDuration}".
Objective subtest results:
- Listening comprehension: ${listeningCorrect ? "CORRECT (strong signal, score range 78-95)" : "INCORRECT (developing signal, score range 42-62)"}
- Reading comprehension: ${readingCorrect ? "CORRECT (strong signal, score range 78-95)" : "INCORRECT (developing signal, score range 42-62)"}
- Grammar accuracy: ${gCorrect} / ${gTotal} correct (${Math.round((gCorrect / gTotal) * 100)}%)

Productive subtest responses:
- Speaking prompt: "${speakingPrompt}"
- Child's speaking answer: "${speakingResponse.trim().slice(0, 400)}"
- Writing prompt: "${writingPrompt}"
- Child's writing answer: "${writingResponse.trim().slice(0, 400)}"

Evaluate Speaking and Writing fairly for a child learner (score 35-95 based on intelligibility, vocabulary, sentence completeness, and relevance; if gibberish or empty, score 30-45).
Calibrate all 5 radar dimensions (integers 30-98): speaking, listening, reading, grammar, writing.
Compute overallScore (average of the 5 dimensions) and determine:
- cefrLevel: "Pre-A1" (<55) | "A1" (55-68) | "A1+" (69-79) | "A2" (80-89) | "B1" (>=90)
- lexileLevel: e.g. "蓝思 180L" / "蓝思 260L" / "蓝思 350L" / "蓝思 480L" / "蓝思 620L"
- recommendedDifficulty: "easy" (<65) | "standard" (65-84) | "challenge" (>=85)
- strengthZh: 1 warm Chinese sentence highlighting their strongest radar dimension
- nextFocusZh: 1 concrete Chinese sentence advising what to practice next
- parentNoteZh: 1 concise Chinese summary for parents based on their test results.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: [
              "speaking",
              "listening",
              "reading",
              "grammar",
              "writing",
              "cefrLevel",
              "lexileLevel",
              "recommendedDifficulty",
              "strengthZh",
              "nextFocusZh",
              "parentNoteZh",
            ],
            properties: {
              speaking: { type: Type.INTEGER },
              listening: { type: Type.INTEGER },
              reading: { type: Type.INTEGER },
              grammar: { type: Type.INTEGER },
              writing: { type: Type.INTEGER },
              cefrLevel: { type: Type.STRING },
              lexileLevel: { type: Type.STRING },
              recommendedDifficulty: { type: Type.STRING },
              strengthZh: { type: Type.STRING },
              nextFocusZh: { type: Type.STRING },
              parentNoteZh: { type: Type.STRING },
            },
          },
        },
      });

      const raw = parseSafeJson<Record<string, unknown> | null>(response.text, null);
      if (!raw) {
        return res.status(502).json({ error: "定级测评解析失败，请再试一次。" });
      }

      const clamp = (val: unknown, fallback: number) => {
        const n = Number(val);
        if (!Number.isFinite(n)) return fallback;
        return Math.max(25, Math.min(98, Math.round(n)));
      };

      const radarScores = {
        speaking: clamp(raw.speaking, speakingResponse.trim().length > 8 ? 74 : 52),
        listening: clamp(raw.listening, listeningCorrect ? 86 : 54),
        reading: clamp(raw.reading, readingCorrect ? 85 : 55),
        grammar: clamp(raw.grammar, Math.round(45 + (gCorrect / gTotal) * 45)),
        writing: clamp(raw.writing, writingResponse.trim().length > 8 ? 72 : 50),
      };

      const overallScore = Math.round(
        (radarScores.speaking +
          radarScores.listening +
          radarScores.reading +
          radarScores.grammar +
          radarScores.writing) /
          5
      );

      const cefrLevel = String(
        raw.cefrLevel ||
          (overallScore >= 90
            ? "B1"
            : overallScore >= 80
            ? "A2"
            : overallScore >= 69
            ? "A1+"
            : overallScore >= 55
            ? "A1"
            : "Pre-A1")
      ).trim();

      const lexileLevel = String(
        raw.lexileLevel ||
          (overallScore >= 90
            ? "蓝思 600L"
            : overallScore >= 80
            ? "蓝思 460L"
            : overallScore >= 69
            ? "蓝思 350L"
            : overallScore >= 55
            ? "蓝思 240L"
            : "蓝思 160L")
      ).trim();

      const rawDiff = String(raw.recommendedDifficulty || "");
      const recommendedDifficulty =
        rawDiff === "easy" || rawDiff === "standard" || rawDiff === "challenge"
          ? rawDiff
          : overallScore >= 85
          ? "challenge"
          : overallScore >= 65
          ? "standard"
          : "easy";

      return res.json({
        completedAt: new Date().toISOString().slice(0, 10),
        targetLanguage,
        durationSeconds: Math.max(10, Math.min(300, Math.round(Number(durationSeconds) || 120))),
        overallScore,
        cefrLevel,
        lexileLevel,
        levelLabel: `CEFR ${cefrLevel} · ${lexileLevel}`,
        recommendedDifficulty,
        radarScores,
        strengthZh: String(raw.strengthZh || "听读理解基础扎实，敢于用完整句表达自己的想法！"),
        nextFocusZh: String(raw.nextFocusZh || "每天坚持 10 分钟动画看听和口语对话，稳步提升语法与写作。"),
        parentNoteZh: String(
          raw.parentNoteZh ||
            `本次 5 分钟自测综合 ${overallScore} 分（CEFR ${cefrLevel}），系统已自动匹配对应难度的绘本与口语练习。`
        ),
      });
    } catch (err) {
      return handleApiError(res, err, "assessment/evaluate");
    }
  });

  if (process.env.NODE_ENV !== "production") {
    app.get("/@vite/client", (_req, res) => {
      res.setHeader("Cache-Control", "no-store");
      res.type("application/javascript; charset=utf-8").send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) { return url; }
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true, hmr: false, ws: false },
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
