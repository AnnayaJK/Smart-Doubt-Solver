const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const request = require("supertest");

process.env.JWT_SECRET = "test-jwt-secret-for-api-tests";
delete process.env.OPENAI_API_KEY;
delete process.env.GROQ_API_KEY;

const TEST_URI =
  process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017/smart_doubt_solver_test";

let mongoAvailable = false;
let app;

describe("HTTP API (needs MongoDB on TEST_MONGO_URI or localhost)", () => {
  before(async () => {
    try {
      await mongoose.connect(TEST_URI, { serverSelectionTimeoutMS: 2500 });
      mongoAvailable = true;
    } catch {
      mongoAvailable = false;
      return;
    }
    app = require("../src/app");
  });

  after(async () => {
    if (!mongoAvailable) return;
    await mongoose.disconnect();
  });

  beforeEach(async () => {
    if (!mongoAvailable) return;
    await Promise.all(
      Object.values(mongoose.connection.collections).map((c) => c.deleteMany({}))
    );
  });

  it("signup then /me returns user", async (t) => {
    if (!mongoAvailable) t.skip();
    const signup = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Test User", email: "test@example.com", password: "secret123" })
      .expect(201);

    assert.ok(signup.body.token);
    const me = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${signup.body.token}`)
      .expect(200);

    assert.equal(me.body.user.email, "test@example.com");
  });

  it("asks a doubt and returns stored answer", async (t) => {
    if (!mongoAvailable) t.skip();
    const { body: auth } = await request(app)
      .post("/api/auth/signup")
      .send({ name: "U", email: "u@example.com", password: "password123" })
      .expect(201);

    const res = await request(app)
      .post("/api/doubts/ask")
      .set("Authorization", `Bearer ${auth.token}`)
      .send({ question: "What is JWT?" })
      .expect(201);

    assert.ok(res.body.doubt._id);
    assert.match(res.body.doubt.answer, /JWT/i);
    assert.equal(res.body.reusedFromPast, false);
    assert.equal(res.body.answerSource, "offline");
  });

  it("reuses a similar past doubt answer", async (t) => {
    if (!mongoAvailable) t.skip();
    const { body: auth } = await request(app)
      .post("/api/auth/signup")
      .send({ name: "R", email: "r@example.com", password: "password123" })
      .expect(201);

    const first = await request(app)
      .post("/api/doubts/ask")
      .set("Authorization", `Bearer ${auth.token}`)
      .send({ question: "What is a servlet in Java?" })
      .expect(201);

    const second = await request(app)
      .post("/api/doubts/ask")
      .set("Authorization", `Bearer ${auth.token}`)
      .send({ question: "What is a servlet in Java for web apps?" })
      .expect(201);

    assert.equal(second.body.reusedFromPast, true);
    assert.equal(second.body.answerSource, "reused");
    assert.equal(second.body.doubt.answer, first.body.doubt.answer);
  });

  it("supports history search, bookmarks, and suggestions", async (t) => {
    if (!mongoAvailable) t.skip();
    const { body: auth } = await request(app)
      .post("/api/auth/signup")
      .send({ name: "H", email: "h@example.com", password: "password123" })
      .expect(201);

    await request(app)
      .post("/api/doubts/ask")
      .set("Authorization", `Bearer ${auth.token}`)
      .send({ question: "Explain TCP in networking" })
      .expect(201);

    const hist = await request(app)
      .get("/api/doubts/history?search=tcp&limit=5")
      .set("Authorization", `Bearer ${auth.token}`)
      .expect(200);

    assert.ok(hist.body.total >= 1);
    assert.ok(hist.body.doubts.length >= 1);

    const doubtId = hist.body.doubts[0]._id;
    const bm = await request(app)
      .patch(`/api/doubts/${doubtId}/bookmark`)
      .set("Authorization", `Bearer ${auth.token}`)
      .expect(200);

    assert.equal(bm.body.doubt.isBookmarked, true);

    const marks = await request(app)
      .get("/api/doubts/bookmarks")
      .set("Authorization", `Bearer ${auth.token}`)
      .expect(200);

    assert.equal(marks.body.doubts.length, 1);

    const sug = await request(app)
      .get("/api/doubts/suggestions")
      .set("Authorization", `Bearer ${auth.token}`)
      .expect(200);

    assert.ok(Array.isArray(sug.body.frequentlyAskedTopics));
    assert.ok(Array.isArray(sug.body.relatedQuestions));
  });

  it("rejects questions that are too long", async (t) => {
    if (!mongoAvailable) t.skip();
    const { body: auth } = await request(app)
      .post("/api/auth/signup")
      .send({ name: "L", email: "l@example.com", password: "password123" })
      .expect(201);

    const longQuestion = "x".repeat(4001);
    const res = await request(app)
      .post("/api/doubts/ask")
      .set("Authorization", `Bearer ${auth.token}`)
      .send({ question: longQuestion })
      .expect(400);

    assert.match(res.body.message, /too long|at most/i);
  });
});
