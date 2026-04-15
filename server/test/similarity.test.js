const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  similarityScore,
  findBestSimilar,
  cosineSimilarity,
} = require("../src/services/similarityService");

test("similarityScore is 1 for identical strings", () => {
  assert.equal(similarityScore("hello world", "hello world"), 1);
});

test("cosineSimilarity handles orthogonal vectors", () => {
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
});

test("cosineSimilarity is 1 for same vector", () => {
  assert.equal(cosineSimilarity([0.6, 0.8], [0.6, 0.8]), 1);
});

test("findBestSimilar returns null when no doubts", async () => {
  const hit = await findBestSimilar("what is java", []);
  assert.equal(hit, null);
});

test("findBestSimilar matches overlapping wording without OpenAI", async () => {
  delete process.env.OPENAI_API_KEY;
  const doubts = [
    { question: "what is a servlet in java", answer: "A servlet handles HTTP." },
  ];
  const hit = await findBestSimilar("explain servlet java http", doubts, {
    tokenThreshold: 0.2,
  });
  assert.ok(hit);
  assert.ok(hit.score > 0);
  assert.equal(hit.doubt.answer, "A servlet handles HTTP.");
});
