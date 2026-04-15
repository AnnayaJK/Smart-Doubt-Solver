const rateLimit = require("express-rate-limit");

const windowMs = 15 * 60 * 1000;

const createLimiter = (max) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
  });

module.exports = {
  authLimiter: createLimiter(80),
  doubtLimiter: createLimiter(200),
};
