const { test } = require("node:test");
const assert = require("node:assert/strict");

test("generateAnswer uses offline rules when OpenAI key is unset", async () => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.GROQ_API_KEY;
  delete require.cache[require.resolve("../src/services/openaiClient")];
  delete require.cache[require.resolve("../src/services/answerService")];
  const { generateAnswer } = require("../src/services/answerService");

  const jwtAns = await generateAnswer("how does jwt token work", "Web");
  assert.match(jwtAns.text, /JWT/i);
  assert.equal(jwtAns.source, "offline");

  const htmlAns = await generateAnswer("what is html", "Web");
  assert.match(htmlAns.text, /HTML/i);
  assert.match(htmlAns.text, /markup/i);
  assert.equal(htmlAns.source, "offline");

  const generic = await generateAnswer("something obscure xyz123", "General");
  assert.match(generic.text, /General/);
});
