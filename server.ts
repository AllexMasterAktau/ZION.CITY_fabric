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
        "- Все промпты строго на английском языке, фирменный стиль: кинематографичный футуристичный постер-инфографика ZION.CITY (Split Contrast: проблема vs будущее), photorealistic 3D digital art.",
        "- Палитра: глубокий сапфирово-синий (#061838–#0B3B8C), сияющий электрический циан (#00D4FF–#3CF2FF), тёплое закатное золото (#FFC83D); для стороны «проблемы» — тёмный грозовой серо-графитовый с редкими красными неоновыми тревожными акцентами.",
        "- Композиция «До / После»: слева — тёмная напряжённая сцена боли/проблемы из темы статьи (перегруженный человек, трещины, шум, красный предупреждающий свет); справа/в центре — светлый солнечный футуристичный мегаполис у воды среди зелени, уверенные люди, устремлённые к горизонту, и сияющая голографическая голубая сфера / глобус с линиями связей.",
        "- Фирменные акценты: полупрозрачные тёмно-синие стеклянные карточки (glassmorphism) с круглыми белыми линейными иконками в неоновых циановых/золотых кольцах (shield, people, globe, padlock, growth chart), volumetric sunbeams, golden rim light, cinematic lens flare.",
        "- 4 формата: prompt_16_9 (1920x1080), prompt_1_1 (1080x1080), prompt_4_5 (1080x1350), prompt_youtube_16_9 (ultra-expressive high-contrast YouTube thumbnail с эмоциональной реакцией, ярким yellow/red brush banner hook, neon cyan screens и glowing directional arrows).",
        "- Для prompt_text_free_16_9 обязательно добавляй в конец: no text, no letters, no watermarks, clean visual composition.",
        "- ЗАПРЕЩЕНО: boring minimalism, pale pastel colors, blank white background, flat vector drawings.",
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
                description: "Wide 16:9 cinematic Split Contrast poster (1920x1080) на английском.",
              },
              prompt_1_1: {
                type: "string",
                description: "Balanced square 1:1 Split Contrast composition (1080x1080) на английском.",
              },
              prompt_4_5: {
                type: "string",
                description: "Vertical 4:5 Split Contrast poster composition (1080x1350) на английском.",
              },
              prompt_youtube_16_9: {
                type: "string",
                description: "Ultra-expressive high-contrast YouTube CTR thumbnail (1920x1080) с yellow/red brush banner hook, neon cyan screens и glowing directional arrows.",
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
