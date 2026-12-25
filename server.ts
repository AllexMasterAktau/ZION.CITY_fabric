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
        "- Все промпты строго на английском языке, ориентированные на живые, яркие, контрастные редакционные постеры строго по смыслу конкретной статьи (разные места действия, разные люди/предметы, разные ракурсы).",
        "- Запрещено использовать заезженные штампы: Split Contrast, glowing blue globe, Bayterek, cracked smartphone, glassmorphism, shield, lock, padlock, handshake, carpenter, craftsman, electrician, blueprints, rating star, trash bin, diorama, wrench, invoice, middleman.",
        "- 4 формата: prompt_16_9 (1280x720), prompt_1_1 (1080x1080), prompt_4_5 (1080x1350), prompt_youtube_16_9 (динамичный CTR-кадр 1280x720 с крупной эмоцией и ярким текстовым баннером).",
        "- Для prompt_text_free_16_9 обязательно добавляй в конец: no text, no letters, no watermarks, clean visual composition.",
      ]
        .filter(Boolean)
        .join("\n");

      const prompt = `Подготовь выпуск ZION.CITY по теме: "${topic}".
Ключевая боль / тезис: "${thesis || "Как защитить приватность и время"}".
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
                description: "Короткое решение на бейдж (2-4 слова ЗАГЛАВНЫМИ).",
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
                description: "Уникальный яркий постер 16:9 (1280x720) на английском по сюжету статьи.",
              },
              prompt_1_1: {
                type: "string",
                description: "Уникальная квадратная композиция 1:1 (1080x1080) на английском по сюжету статьи.",
              },
              prompt_4_5: {
                type: "string",
                description: "Уникальный вертикальный постер 4:5 (1080x1350) на английском по сюжету статьи.",
              },
              prompt_youtube_16_9: {
                type: "string",
                description: "Динамичный CTR-кадр 16:9 (1280x720) на английском с ярким акцентом и эмоцией.",
              },
              prompt_text_free_16_9: {
                type: "string",
                description: "Универсальный промпт 16:9 без текста (no text, no letters, no watermarks, clean visual composition).",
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
              "prompt_youtube_16_9",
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

  // Generate 8 completely distinct article-specific cover prompts (1 RU + 7 pure EN)
  app.post("/api/generate-cover-prompts", async (req, res) => {
    try {
      const { articleId, title, category, hook, masterText, sheetPrompts } = req.body ?? {};
      if (!articleId || (!title && !masterText)) {
        res.status(400).json({ error: "Передайте ID, заголовок и текст статьи." });
        return;
      }

      const ai = getGeminiClient();

      const systemInstruction = [
        "Ты — креативный арт-директор с мировым вкусом для медиапроекта ZION.CITY.",
        "Твоя задача: прочитать статью ниже и придумать 8 совершенно разных, ярких, кликбейтных визуальных сцен СТРОГО ПО ЕЁ СМЫСЛУ (разные места действия, разные главные предметы или персонажи, разные ракурсы, освещение и композиции для каждой из 8 площадок).",
        "ЖЕСТКИЕ ЗАПРЕТЫ (НИКОГДА не используй эти слова и образы ни в одном промпте):",
        "carpenter, craftsman, electrician, blueprints, rating star, trash bin, handshake, diorama, wrench, invoice, middleman, Split Contrast, glowing blue globe, Bayterek, cracked smartphone, shield, lock, padlock, glassmorphism, minimalist, pastel, muted, serene, calm, subtle.",
        "Запрещено повторять одну сцену, один главный предмет или одну композицию дважды в рамках этих 8 карточек.",
        "СТРОГИЕ ПРАВИЛА ДЛЯ КАЖДОЙ ИЗ 8 КАРТОЧЕК:",
        '1. id: "blogger" (Google Blogger · RU · 16:9 · 1280x720) — яркий кликбейтный постер с описанием сцены на английском и ОБЯЗАТЕЛЬНОЙ финальной строкой: EXACT Russian Cyrillic text on banner: "<2-4 слова ЗАГЛАВНЫМИ КИРИЛЛИЦЕЙ по смыслу статьи>".',
        '2. id: "devto" (Dev.to · EN · 16:9 · 1280x720) — 100% ТОЛЬКО АНГЛИЙСКИЙ, НИ ОДНОЙ русской буквы! Уникальный редакционный кадр и финальная строка: EXACT English text on banner: "<2-4 words UPPERCASE English trigger>". No Cyrillic letters.',
        '3. id: "telegraph" (Telegraph · EN · 16:9 · 1280x720) — 100% ТОЛЬКО АНГЛИЙСКИЙ, НИ ОДНОЙ русской буквы! Живая кинематографичная история и финальная строка: EXACT English text on banner: "<2-4 words UPPERCASE English trigger>". No Cyrillic letters.',
        '4. id: "discord" (Discord · EN · 16:9 · 1280x720) — 100% ТОЛЬКО АНГЛИЙСКИЙ, НИ ОДНОЙ русской буквы! Эмоциональный крупный план с высоким CTR и финальная строка: EXACT English text on banner: "<2-4 words UPPERCASE English trigger>". No Cyrillic letters.',
        '5. id: "bluesky" (Bluesky · EN · 16:9 · 1280x720) — 100% ТОЛЬКО АНГЛИЙСКИЙ, НИ ОДНОЙ русской буквы! Смелый плакатный визуальный образ и финальная строка: EXACT English text on banner: "<2-4 words UPPERCASE English trigger>". No Cyrillic letters.',
        '6. id: "facebook" (Facebook · EN · 1:1 · 1080x1080) — 100% ТОЛЬКО АНГЛИЙСКИЙ, НИ ОДНОЙ русской буквы! Квадратный контрастный сюжет и финальная строка: EXACT English text on banner: "<2-4 words UPPERCASE English trigger>". No Cyrillic letters.',
        '7. id: "mastodon" (Mastodon · EN · 1:1 · 1080x1080) — 100% ТОЛЬКО АНГЛИЙСКИЙ, НИ ОДНОЙ русской буквы! Необычный квадратный арт-кадр (вид сверху / макро / сюрреалистичная метафора из статьи) и финальная строка: EXACT English text on banner: "<2-4 words UPPERCASE English trigger>". No Cyrillic letters.',
        '8. id: "tumblr" (Tumblr · EN · 4:5 · 1080x1350) — 100% ТОЛЬКО АНГЛИЙСКИЙ, НИ ОДНОЙ русской буквы! Вертикальный журнальный постер и финальная строка: EXACT English text on banner: "<2-4 words UPPERCASE English trigger>". No Cyrillic letters.',
        "Для поля note верни короткое (5–10 слов) русское описание именно этой сцены, чтобы редактор сразу видел отличие каждой из 8 карточек.",
      ].join("\n");

      const sheetContext =
        sheetPrompts && typeof sheetPrompts === "object"
          ? Object.entries(sheetPrompts)
              .filter(([, v]) => typeof v === "string" && v.trim().length > 0)
              .map(([k, v]) => `- ${k}: ${String(v).slice(0, 600)}`)
              .join("\n")
          : "";

      const input = [
        `Выпуск: ${articleId}`,
        `Заголовок: ${String(title || "").slice(0, 220)}`,
        `Рубрика/категория: ${String(category || "").slice(0, 120)}`,
        `Хук/тезис: ${String(hook || "").slice(0, 300)}`,
        `Полный текст статьи:\n${String(masterText || "").slice(0, 3500)}`,
        sheetContext ? `\nИсходные наброски из таблицы (колонка K — переработай в 8 разных сцен без повторов и без штампов):\n${sheetContext}` : "",
        "\nВерни строго JSON с массивом prompts ровно из 8 элементов (blogger, devto, telegraph, discord, bluesky, facebook, mastodon, tumblr).",
      ]
        .filter(Boolean)
        .join("\n");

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
              prompts: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: {
                      type: "string",
                      description:
                        "Один из: blogger, devto, telegraph, discord, bluesky, facebook, mastodon, tumblr",
                    },
                    prompt: {
                      type: "string",
                      description:
                        "Готовый уникальный промпт изображения строго по правилам площадки (EXACT Russian Cyrillic text on banner для blogger; 100% английский + EXACT English text on banner + No Cyrillic letters для остальных 7).",
                    },
                    note: {
                      type: "string",
                      description: "Короткое описание сцены на русском (5–10 слов).",
                    },
                  },
                  required: ["id", "prompt", "note"],
                },
              },
            },
            required: ["prompts"],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: "Gemini вернул пустой ответ при генерации промптов." });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        prompts?: Array<{ id?: string; prompt?: string; note?: string }>;
      };
      if (!Array.isArray(parsed.prompts) || parsed.prompts.length === 0) {
        res.status(502).json({ error: "Ответ Gemini не содержит массив prompts." });
        return;
      }

      const bannedRe =
        /\b(carpenter|craftsman|craftsmen|electrician|blueprints|rating\s+stars?|trash\s+bin|handshake|diorama|wrench|invoice|middleman|split\s+contrast|glowing\s+blue\s+globe|bayterek|cracked\s+smartphones?|shield\/lock|padlock|glassmorphism)\b/gi;

      const sanitized = parsed.prompts.map((item) => {
        const id = String(item.id || "").trim().toLowerCase();
        let promptText = String(item.prompt || "")
          .replace(bannedRe, "")
          .replace(/\s{2,}/g, " ")
          .replace(/\s+([,.;:])/g, "$1")
          .trim();

        if (id !== "blogger") {
          // Strip any stray Cyrillic letters from EN cards
          promptText = promptText
            .replace(/[а-яёА-ЯЁ]+/g, "")
            .replace(/[«»„“]/g, '"')
            .replace(/""\s*/g, "")
            .replace(/\s{2,}/g, " ")
            .replace(/\s+([,.;:])/g, "$1")
            .trim();
          if (!/no cyrillic letters/i.test(promptText)) {
            promptText = `${promptText.replace(/\.+$/, "")}. No Cyrillic letters.`;
          }
        }

        return {
          id,
          prompt: promptText,
          note: String(item.note || "").trim(),
        };
      });

      res.json({ ok: true, articleId, prompts: sanitized });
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
