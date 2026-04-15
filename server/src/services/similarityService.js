const { shouldUseOpenAiEmbeddings, createEmbeddings } = require("./openaiClient");

const normalize = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

const similarityScore = (a, b) => {
  const setA = new Set(normalize(a));
  const setB = new Set(normalize(b));

  if (!setA.size || !setB.size) return 0;

  let intersection = 0;
  setA.forEach((token) => {
    if (setB.has(token)) intersection += 1;
  });

  const union = new Set([...setA, ...setB]).size;
  return intersection / union;
};

const cosineSimilarity = (a, b) => {
  if (!a?.length || !b?.length || a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom ? dot / denom : 0;
};

const findBestSimilarToken = (question, doubts, threshold) => {
  let best = null;
  let bestScore = 0;

  doubts.forEach((doubt) => {
    const score = similarityScore(question, doubt.question);
    if (score > bestScore) {
      bestScore = score;
      best = doubt;
    }
  });

  if (best && bestScore >= threshold) {
    return { doubt: best, score: Number(bestScore.toFixed(4)) };
  }
  return null;
};

const findBestSimilarEmbedding = async (question, doubts, threshold) => {
  if (!doubts.length) return null;

  const texts = [question, ...doubts.map((d) => d.question)];
  const vectors = await createEmbeddings(texts);
  const queryVec = vectors[0];
  let best = null;
  let bestScore = 0;

  for (let i = 0; i < doubts.length; i += 1) {
    const score = cosineSimilarity(queryVec, vectors[i + 1]);
    if (score > bestScore) {
      bestScore = score;
      best = doubts[i];
    }
  }

  if (best && bestScore >= threshold) {
    return { doubt: best, score: Number(bestScore.toFixed(4)) };
  }
  return null;
};

const findBestSimilar = async (question, doubts, overrides = {}) => {
  const tokenThreshold = overrides.tokenThreshold ?? Number(process.env.SIMILARITY_TOKEN_THRESHOLD || 0.45);
  const embeddingThreshold =
    overrides.embeddingThreshold ?? Number(process.env.SIMILARITY_EMBEDDING_THRESHOLD || 0.78);
  const maxCandidates =
    overrides.maxCandidates ?? Number(process.env.SIMILARITY_MAX_CANDIDATES || 100);

  const trimmed = String(question || "").trim();
  if (!trimmed || !doubts?.length) return null;

  const candidates = doubts.slice(0, maxCandidates);

  if (shouldUseOpenAiEmbeddings()) {
    try {
      const hit = await findBestSimilarEmbedding(trimmed, candidates, embeddingThreshold);
      if (hit) return hit;
    } catch (err) {
      console.warn("Embedding similarity failed, using token overlap:", err.message);
    }
  }

  return findBestSimilarToken(trimmed, candidates, tokenThreshold);
};

module.exports = { similarityScore, findBestSimilar, cosineSimilarity };
