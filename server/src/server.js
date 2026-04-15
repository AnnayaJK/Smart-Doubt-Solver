const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const app = require("./app");
const connectDB = require("./config/db");
const { isOpenAIConfigured } = require("./services/openaiClient");

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(
        `OpenAI: ${isOpenAIConfigured() ? "enabled (fresh answers by default)" : "disabled — offline keyword/template answers"}`
      );
      if (isOpenAIConfigured()) {
        const reuse = process.env.REUSE_PAST_ANSWERS === "true";
        console.log(
          reuse
            ? "Reuse past answers: ON (may skip OpenAI when a similar doubt exists)"
            : "Reuse past answers: OFF — each new question calls the model"
        );
        const k = process.env.OPENAI_API_KEY?.trim() || "";
        if (k.length < 20) {
          console.warn(
            "OPENAI_API_KEY looks too short — use a full secret key from https://platform.openai.com/api-keys"
          );
        }
      } else {
        console.warn(
          "No OPENAI_API_KEY — answers use offline templates only. Set the key in server/.env and restart."
        );
      }
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

start();
