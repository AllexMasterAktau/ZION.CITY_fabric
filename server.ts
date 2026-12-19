import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY не настроен. Добавьте ключ в Secrets (Settings > Secrets).");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function getErrorStatusAndMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("GEMINI_API_KEY")) {
    return { status: 400, message: raw };
  }
  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED")) {
    return {
      status: 403,
      message: "Ошибка доступа Gemini API. Проверьте GEMINI_API_KEY в Settings > Secrets.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message: "Превышена квота Gemini API (429). Попробуйте позже или проверьте лимиты ключа.",
    };
  }
  return { status: 500, message: raw || "Ошибка генерации на сервере" };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Generate complete issue payload (headlines, article, 4 cover prompts)
  app.post("/api/generate-issue", async (req, res) => {
    try {
      const { topic, thesis, targetUrl, authorPrompt, editorPrompt } = req.body ?? {};
      if (!topic || typeof topic !== "string") {
        res.status(400).json({ error: "Укажите тему статьи." });
        return;
      }

      const ai = getGeminiClient();

      const systemInstruction = [
        "Ты — главный редактор, арт-директор и контент-стратег проекта ZION.CITY (https://zioncity.app).",
        "О проекте: цифровая экосистема нового поколения («цифровой город без шума») с архитектурой «Централизованный профиль, контекстные модули»: Семья, Журнал, Новости, Сервисы, Мессенджер, Почта, Календарь, ИИ-помощник.",
        "Ценности: приватность по умолчанию, локальное шифрование, отсутствие рекламы и трекеров, честная репутация без фейковых накруток, прямая связь людей и мастеров без посредников.",
        authorPrompt ? `Инструкция агента-автора: ${authorPrompt}` : "",
        editorPrompt ? `Инструкция арт-директора: ${editorPrompt}` : "",
        "ЖЕСТКИЕ ПРАВИЛА ДЛЯ ПРОМПТОВ ОБЛОЖЕК (EN):",
        "- Все 4 промпта строго на английском языке, стиль: high-contrast gritty grunge comic-realism YouTube thumbnail poster.",
        "- Используй глубокий тёмный гранж-фон, брызги краски, контровое свечение (intense rim light), искры, летящие частицы, яркие рваные мазки (#FFE600, #FF001E, #7DFF00, #00E5FF, #FF007A).",
        "- Для prompt_16_9, prompt_1_1, prompt_4_5 включай массивную наклонную distressed-типографику (cover_text) и светящийся щит-бейдж в углу с иконкой (shield_icon) и текстом (shield_text).",
        "- Для prompt_text_free_16_9 явно добавляй: completely text-free, no letters, no logos, no watermarks.",
        "- СТОП-СЛОВА (НИКОГДА не используй ни одно из них): minimalist, pastel, muted, soft, serene, pale, calm, subtle, delicate, airy.",
      ]
        .filter(Boolean)
        .join("\n");

      const prompt = `Подготовь выпуск ZION.CITY по теме: "${topic}".
Ключевая боль / тезис: "${thesis || "Как защитить приватность и не зависеть от посредников"}".
Целевая ссылка: "${targetUrl || "https://zioncity.app"}".
Верни строго JSON по схеме.`;

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: prompt,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              headline_article: {
                type: "string",
                description: "Острый кликбейтный заголовок статьи до 90 символов.",
              },
              cover_text: {
                type: "string",
                description: "Ударный хук на обложку (2-4 слова ЗАГЛАВНЫМИ с ! или ?!).",
              },
              shield_text: {
                type: "string",
                description: "Короткое решение на щит-бейдж (2-4 слова ЗАГЛАВНЫМИ).",
              },
              shield_icon: {
                type: "string",
                description: "Одно из: padlock, handshake, family, magnifying glass",
              },
              master_article_ru: {
                type: "string",
                description: "Полная статья на русском языке с пользой, структурой и упоминанием ZION.CITY.",
              },
              prompt_16_9: {
                type: "string",
                description: "Промпт для 16:9 на английском в стиле grunge comic realism.",
              },
              prompt_1_1: {
                type: "string",
                description: "Промпт для 1:1 на английском в стиле grunge comic realism.",
              },
              prompt_4_5: {
                type: "string",
                description: "Промпт для 4:5 на английском в стиле grunge comic realism.",
              },
              prompt_text_free_16_9: {
                type: "string",
                description: "Универсальный промпт 16:9 без текста (completely text-free, no letters, no logos, no watermarks).",
              },
            },
            required: [
              "headline_article",
              "cover_text",
              "shield_text",
              "shield_icon",
              "master_article_ru",
              "prompt_16_9",
              "prompt_1_1",
              "prompt_4_5",
              "prompt_text_free_16_9",
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: "Модель вернула пустой ответ." });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      const { status, message } = getErrorStatusAndMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // Adapt master article into platform-specific RU and EN posts
  app.post("/api/adapt-platforms", async (req, res) => {
    try {
      const { article, platforms, adapterPrompt } = req.body ?? {};
      if (!article || !Array.isArray(platforms) || platforms.length === 0) {
        res.status(400).json({ error: "Передайте статью и список активных площадок." });
        return;
      }

      const ai = getGeminiClient();

      const systemInstruction = [
        "Ты — контент-стратег и локализатор проекта ZION.CITY (https://zioncity.app).",
        adapterPrompt || "",
        "Правила адаптации:",
        "- Для Habr и Reddit сохраняй остроту проблемы и факты, но УБИРАЙ КАПС, '?!' и рекламный нажим — там нужна аргументированная дискуссия.",
        "- Для англоязычных площадок (EN) делай живую локализацию (digital sovereignty, privacy by default, calm tech, zero ad-tech, fake reviews), а не дословный перевод.",
        "- В конце каждого поста обязательно включай точную UTM-ссылку вида targetUrl?utm_source=PLATFORM_ID&utm_campaign=ARTICLE_ID.",
        "- Для X (Twitter) держи текст ёмким (до 260 символов с ссылкой). Для Habr, Пикабу, Medium, Substack — структурированный анонс + ключевые тезисы.",
      ]
        .filter(Boolean)
        .join("\n");

      const platformLines = platforms
        .map(
          (p: { id: string; name: string; lang: string; mode: string; format: string }) =>
            `- id: "${p.id}", name: "${p.name}", lang: "${p.lang}", mode: "${p.mode}", format: "${p.format}"`
        )
        .join("\n");

      const input = `Статья ID: ${article.id}
Заголовок: ${article.headline}
Целевая ссылка: ${article.targetUrl}
Текст мастер-статьи (RU):
${article.masterArticleRu}

Сделай уникальную адаптацию для КАЖДОЙ площадки из списка:
${platformLines}`;

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              adaptations: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    platformId: { type: "string" },
                    text: { type: "string" },
                  },
                  required: ["platformId", "text"],
                },
              },
            },
            required: ["adaptations"],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: "Модель вернула пустой ответ при адаптации." });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      const { status, message } = getErrorStatusAndMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // Frontend serving (Vite dev middleware in dev, dist static in production)
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true",
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ZION.CITY editorial workbench listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
