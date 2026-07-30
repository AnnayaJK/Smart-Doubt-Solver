# Smart Doubt Solver - Server    

Backend API for the Smart Doubt Solver application.

It supports user authentication, doubt/question storage, smart answer generation, answer reuse from similar past doubts, bookmarks, and suggestion endpoints.

## Features

- JWT-based auth (`signup`, `login`, `me`)
- Ask doubts via API and get answers
- Memory-based reuse of similar past answers
- AI-powered answers when configured (OpenAI-compatible)
- Offline fallback answers when AI is unavailable
- Topic classification and keyword extraction
- Doubt history with filtering and pagination
- Bookmark and suggestion endpoints
- Basic security middleware (`helmet`, CORS, rate limits)

## Tech Stack

- Node.js
- Express
- MongoDB + Mongoose
- JWT + bcryptjs
- Optional OpenAI-compatible provider for AI answers

## Project Structure

```text
server/
  src/
    config/         # DB config
    controllers/    # Route handlers
    middleware/     # Auth + rate limits
    models/         # Mongoose models
    routes/         # API route definitions
    services/       # AI, similarity, answer logic
    utils/          # JWT helpers, etc.
    app.js          # Express app
    server.js       # App startup
  public/           # Static frontend files
  test/             # Node test files
```

## Getting Started

### 1) Install dependencies

```bash
npm install
```

### 2) Create environment file

On Windows (PowerShell):

```powershell
Copy-Item .env.example .env
```

On macOS/Linux:

```bash
cp .env.example .env
```

### 3) Configure environment variables

Minimum required variables:

- `PORT` - server port (default `5000`)
- `MONGO_URI` - MongoDB connection string
- `JWT_SECRET` - secret used to sign JWTs

Optional AI variables are documented in `.env.example` (for OpenAI-compatible providers).

### 4) Run the server

Development:

```bash
npm run dev
```

Production:

```bash
npm start
```

Health check:

```text
GET /health
```

## API Overview

Base URL (local): `http://localhost:5000`

### Auth Routes

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/me` (protected)

### Doubt Routes (all protected)

- `POST /api/doubts/ask`
- `GET /api/doubts/history`
- `GET /api/doubts/bookmarks`
- `PATCH /api/doubts/:id/bookmark`
- `GET /api/doubts/suggestions`

Use `Authorization: Bearer <token>` for protected routes.

## Example Requests

### Signup

```http
POST /api/auth/signup
Content-Type: application/json

{
  "name": "Kumar",
  "email": "kumar@example.com",
  "password": "yourPassword123"
}
```

### Ask a doubt

```http
POST /api/doubts/ask
Authorization: Bearer <token>
Content-Type: application/json

{
  "question": "What is the difference between let, const, and var in JavaScript?"
}
```

## Testing

Run all tests:

```bash
npm test
```

Notes:

- Tests use `node:test` + `supertest`
- API tests use `TEST_MONGO_URI` when provided
- If MongoDB is unavailable, API tests may be skipped

## Deployment Notes

- Set production-safe values for `JWT_SECRET` and database URI
- Configure CORS policy as needed for your frontend domain
- Keep `.env` out of version control (already ignored)
- Restart app after changing environment variables

## License

ISC
