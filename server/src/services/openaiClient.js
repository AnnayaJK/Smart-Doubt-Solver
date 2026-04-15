const DEFAULT_BASE = "https://api.openai.com/v1";
const GROQ_BASE = "https://api.groq.com/openai/v1";

/** Prefer Groq when set so a leftover exhausted OpenAI key does not block free Groq. */
const apiKey = () => {
  const groq = process.env.GROQ_API_KEY?.trim();
  if (groq) return groq;
  return process.env.OPENAI_API_KEY?.trim();
};

const usesGroqEndpoint = () => {
  const explicit = (process.env.OPENAI_BASE_URL || "").toLowerCase();
  if (explicit.includes("groq.com")) return true;
  if (process.env.GROQ_API_KEY?.trim()) return true;
  const openaiNamed = process.env.OPENAI_API_KEY?.trim();
  if (openaiNamed?.startsWith("gsk_")) return true;
  return false;
};

const baseUrl = () => {
  const key = apiKey();
  if (key?.startsWith("gsk_")) return GROQ_BASE;
  const explicit = process.env.OPENAI_BASE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  if (usesGroqEndpoint()) return GROQ_BASE;
  return DEFAULT_BASE;
};

const defaultChatModel = () => {
  if (process.env.OPENAI_MODEL?.trim()) return process.env.OPENAI_MODEL.trim();
  const key = apiKey();
  if (key?.startsWith("gsk_")) return "llama-3.1-8b-instant";
  return "gpt-4o-mini";
};

const isOpenAIConfigured = () => Boolean(apiKey());

/** OpenAI.com supports /embeddings; Groq and many proxies do not — use keyword similarity instead. */
const shouldUseOpenAiEmbeddings = () => {
  if (!isOpenAIConfigured()) return false;
  if (process.env.OPENAI_DISABLE_EMBEDDINGS === "true") return false;
  if (usesGroqEndpoint()) return false;
  return true;
};

const numEnv = (key, fallback, min, max) => {
  if (process.env[key] === undefined || process.env[key] === "") return fallback;
  const n = Number(process.env[key]);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};

const parseTimeoutMs = () =>
  numEnv("OPENAI_TIMEOUT_MS", 90_000, 5_000, 180_000);

const formatApiError = (data, status) => {
  const err = data?.error;
  if (typeof err === "string") return err;
  if (err && typeof err === "object") {
    const parts = [];
    if (typeof err.message === "string") parts.push(err.message);
    if (err.code) parts.push(`code: ${err.code}`);
    if (err.type && err.type !== err.code) parts.push(`type: ${err.type}`);
    if (parts.length) return parts.join(" · ");
  }
  if (typeof data?.message === "string") return data.message;
  return `HTTP ${status}`;
};

const openaiFetch = async (path, body) => {
  const key = apiKey();
  if (!key) throw new Error("Set OPENAI_API_KEY or GROQ_API_KEY in .env");

  const url = `${baseUrl()}${path}`;
  const controller = new AbortController();
  const timeoutMs = parseTimeoutMs();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        ...(process.env.OPENAI_ORG_ID?.trim()
          ? { "OpenAI-Organization": process.env.OPENAI_ORG_ID.trim() }
          : {}),
      },
      body: JSON.stringify(body),
    });
  } catch (e) {
    if (e?.name === "AbortError") {
      throw new Error(
        `OpenAI request timed out after ${timeoutMs / 1000}s. Try OPENAI_TIMEOUT_MS or check your network.`
      );
    }
    if (e?.code === "ENOTFOUND" || e?.code === "ECONNREFUSED") {
      throw new Error(`Cannot reach OpenAI at this URL. Check OPENAI_BASE_URL and your internet connection.`);
    }
    throw new Error(e?.message || "Network error calling OpenAI");
  } finally {
    clearTimeout(timer);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = formatApiError(data, res.status);
    const err = new Error(`${msg} (HTTP ${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
};

const chatCompletion = async (messages) => {
  const model = defaultChatModel();
  const data = await openaiFetch("/chat/completions", {
    model,
    messages,
    temperature: numEnv("OPENAI_TEMPERATURE", 0.35, 0, 2),
    max_tokens: numEnv("OPENAI_MAX_TOKENS", 1200, 16, 4096),
  });
  const choice = data.choices?.[0];
  const text = choice?.message?.content?.trim();
  if (!text) {
    const reason = choice?.finish_reason || "unknown";
    throw new Error(`Empty completion from OpenAI (finish_reason=${reason}). Try another OPENAI_MODEL.`);
  }
  return text;
};

const createEmbeddings = async (inputs) => {
  const model = process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small";
  const data = await openaiFetch("/embeddings", { model, input: inputs });
  const list = data.data;
  if (!Array.isArray(list)) throw new Error("Invalid embeddings response");
  list.sort((a, b) => a.index - b.index);
  return list.map((item) => item.embedding);
};

module.exports = {
  isOpenAIConfigured,
  shouldUseOpenAiEmbeddings,
  chatCompletion,
  createEmbeddings,
};
