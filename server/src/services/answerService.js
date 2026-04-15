const { isOpenAIConfigured, chatCompletion } = require("./openaiClient");

const STATIC_ANSWERS = [
  {
    keywords: ["servlet"],
    answer:
      "A servlet is a Java class that handles HTTP requests and responses on a web server.",
  },
  {
    keywords: ["jwt", "json web token"],
    answer:
      "JWT is a signed token format used to verify identity in stateless authentication.",
  },
  {
    keywords: ["mongodb", "index"],
    answer:
      "MongoDB indexes improve query performance by avoiding full collection scans.",
  },
  {
    keywords: ["recursion"],
    answer:
      "Recursion is when a function calls itself. You need a base case that stops the calls, and each step should move toward that base case.",
  },
  {
    keywords: ["polymorphism"],
    answer:
      "Polymorphism means one interface or parent type can stand for many concrete forms—like calling the same method name on different classes that behave differently.",
  },
  {
    keywords: ["constructor"],
    answer:
      "A constructor runs when an object is created. It usually sets up initial field values and enforces rules so the object starts in a valid state.",
  },
  {
    keywords: ["pointer"],
    answer:
      "A pointer stores a memory address of another value. It is powerful for performance and data structures, but wrong addresses cause crashes or undefined behavior.",
  },
  {
    keywords: ["python"],
    answer:
      "Python is a high-level language known for readable syntax. Use clear variable names, follow indentation rules, and prefer built-in libraries before reinventing utilities.",
  },
  {
    keywords: ["loop", "for loop", "while loop"],
    answer:
      "A loop repeats code while a condition is true. Make sure the condition can become false (or you break), and watch off-by-one errors with indexes.",
  },
  {
    keywords: ["function", "method"],
    answer:
      "A function groups reusable logic with inputs (parameters) and an output (return). Good functions have one clear job and names that describe what they do.",
  },
  {
    keywords: ["api", "rest"],
    answer:
      "An API is a defined way for programs to talk. REST often uses HTTP verbs (GET/POST/PUT/DELETE), URLs for resources, and JSON bodies for data exchange.",
  },
  {
    keywords: ["html"],
    answer:
      "HTML (HyperText Markup Language) is the standard markup language for web pages. You write elements like <h1>, <p>, and <a> to structure content; the browser turns that markup into headings, paragraphs, links, and so on. It describes meaning and structure, not the visual design—that is mostly CSS.",
  },
  {
    keywords: ["<br>", " br", "line break"],
    answer:
      "In HTML, <br> is a line-break element. It forces the next text to start on a new line without starting a new paragraph. Prefer <p>…</p> for real paragraphs; use <br> sparingly for addresses, poems, or single-line breaks inside one block.",
  },
  {
    keywords: ["sql", "select"],
    answer:
      "SQL queries data in tables. Start by identifying tables and keys, filter with WHERE, join carefully to avoid duplicates, and index columns you filter or join often.",
  },
];

const offlineScaffoldAnswer = (question, topic, { afterApiFailure = false } = {}) => {
  const q = question.trim();
  const preview = q.length > 220 ? `${q.slice(0, 220)}…` : q;
  const intro = afterApiFailure
    ? "The AI tutor could not run (see the note under the answer). Here is a simple way to work through your question without it."
    : "Offline tutor mode (no AI key): here is a simple way to think about your question.";
  const tip = afterApiFailure
    ? "Tip: fix billing or quota on your provider, try free Groq (GROQ_API_KEY), or remove the key to use offline mode only."
    : "Tip: add OPENAI_API_KEY or free GROQ_API_KEY (see .env.example), or use clearer topic words (java, python, sql, http, recursion, etc.).";
  return [
    intro,
    ``,
    `Your question: "${preview}"`,
    `Detected topic (keyword-based): ${topic}`,
    ``,
    `1) One-line idea — write the definition in your own words.`,
    `2) Mini example — a tiny scenario where it matters.`,
    `3) Check understanding — what would break if you removed a key part?`,
    ``,
    tip,
  ].join("\n");
};

const staticOrTemplateAnswer = (question, topic, options) => {
  const lowerQuestion = question.toLowerCase();
  const matched = STATIC_ANSWERS.find(({ keywords }) =>
    keywords.some((keyword) => lowerQuestion.includes(keyword))
  );
  if (matched) return matched.answer;
  return offlineScaffoldAnswer(question, topic, options);
};

const buildMessages = (question, topic) => [
  {
    role: "system",
    content: [
      "You are an accurate computer-science and programming tutor for students.",
      "Answer ONLY what the student asked. Address their exact question first; do not change the topic.",
      "If the question is ambiguous, state your best interpretation in one short line, then answer that.",
      "Use clear, simple English. Prefer short paragraphs or numbered steps. Add a tiny example only when it helps.",
      "If you are not sure, say what you are unsure about instead of guessing facts.",
      "Do not mention OpenAI, policies, or that you are an AI unless they ask.",
    ].join(" "),
  },
  {
    role: "user",
    content: `Rough topic tag (optional, may be wrong): ${topic}\n\nStudent question:\n${question.trim()}`,
  },
];

const generateAnswer = async (question, topic) => {
  if (!isOpenAIConfigured()) {
    return {
      text: staticOrTemplateAnswer(question, topic, { afterApiFailure: false }),
      source: "offline",
      errorMessage: null,
    };
  }

  try {
    const text = await chatCompletion(buildMessages(question, topic));
    return { text, source: "openai", errorMessage: null };
  } catch (err) {
    console.warn("OpenAI answer failed, using offline fallback:", err.message);
    return {
      text: staticOrTemplateAnswer(question, topic, { afterApiFailure: true }),
      source: "offline",
      errorMessage: err.message || "OpenAI request failed",
    };
  }
};

module.exports = { generateAnswer, staticOrTemplateAnswer };
