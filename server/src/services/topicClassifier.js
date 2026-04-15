const TOPIC_KEYWORDS = {
  Java: ["java", "jvm", "servlet", "spring", "inheritance", "polymorphism", "interface", "javadoc"],
  Web: ["html", "css", "javascript", "react", "node", "browser", "dom", "frontend", "backend", "api", "rest"],
  Database: ["sql", "mongodb", "db", "database", "table", "query", "index", "postgres", "mysql", "nosql"],
  Networking: ["http", "https", "dns", "tcp", "udp", "ip", "socket", "router", "bandwidth"],
  DSA: ["array", "stack", "queue", "tree", "graph", "algorithm", "linked list", "recursion", "sort", "complexity", "big o"],
  Python: ["python", "pip", "django", "flask", "pandas"],
  Systems: ["linux", "process", "thread", "memory", "compiler", "kernel", "operating system"],
};

const extractKeywords = (question) => {
  return question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
};

const classifyTopic = (question) => {
  const words = extractKeywords(question);
  const lower = question.toLowerCase();
  let bestTopic = "General";
  let bestScore = 0;

  Object.entries(TOPIC_KEYWORDS).forEach(([topic, keywords]) => {
    const score = keywords.reduce((acc, keyword) => {
      if (keyword.includes(" ")) {
        return acc + (lower.includes(keyword) ? 1 : 0);
      }
      return acc + (words.includes(keyword) ? 1 : 0);
    }, 0);

    if (score > bestScore) {
      bestScore = score;
      bestTopic = topic;
    }
  });

  return { topic: bestTopic, keywords: [...new Set(words)].slice(0, 15) };
};

module.exports = { classifyTopic };
