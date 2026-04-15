const messagesEl = document.getElementById("messages");
const formEl = document.getElementById("chat-form");
const questionInputEl = document.getElementById("question-input");
const historyListEl = document.getElementById("history-list");
const historySearchEl = document.getElementById("history-search");
const historyTopicEl = document.getElementById("history-topic");
const historyFromEl = document.getElementById("history-from");
const historyToEl = document.getElementById("history-to");
const historyApplyBtn = document.getElementById("history-apply");
const historyMoreBtn = document.getElementById("history-more");
const bookmarksListEl = document.getElementById("bookmarks-list");
const suggestionTopicsEl = document.getElementById("suggestion-topics");
const suggestionRelatedEl = document.getElementById("suggestion-related");
const suggestionsRefreshBtn = document.getElementById("suggestions-refresh");
const newChatBtnEl = document.getElementById("new-chat-btn");
const chatSubtitleEl = document.getElementById("chat-subtitle");
const authFormEl = document.getElementById("auth-form");
const nameInputEl = document.getElementById("name-input");
const emailInputEl = document.getElementById("email-input");
const passwordInputEl = document.getElementById("password-input");
const authSubmitBtnEl = document.getElementById("auth-submit-btn");
const userCardEl = document.getElementById("user-card");
const userNameEl = document.getElementById("user-name");
const userEmailEl = document.getElementById("user-email");
const logoutBtnEl = document.getElementById("logout-btn");
const authModeToggleEl = document.getElementById("auth-mode-toggle");

const state = {
  chat: [],
  authMode: "login",
  token: localStorage.getItem("token") || "",
  user: null,
  history: [],
  historyPage: 1,
  historyTotal: 0,
  bookmarks: [],
};

const escapeHtml = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const authHeaders = () => ({
  Authorization: `Bearer ${state.token}`,
});

const renderBubble = (role, text, meta = "", bookmark = null) => {
  const bubble = document.createElement("article");
  bubble.className = `bubble ${role}`;
  bubble.innerHTML = `
    <div>${escapeHtml(text)}</div>
    ${meta ? `<div class="meta">${escapeHtml(meta)}</div>` : ""}
  `;
  if (bookmark?.doubtId) {
    const row = document.createElement("div");
    row.className = "bubble-actions";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `bubble-bookmark-btn${bookmark.isBookmarked ? " is-on" : ""}`;
    btn.dataset.doubtId = String(bookmark.doubtId);
    btn.textContent = bookmark.isBookmarked ? "Saved" : "Bookmark";
    row.appendChild(btn);
    bubble.appendChild(row);
  }
  messagesEl.appendChild(bubble);
  messagesEl.scrollTop = messagesEl.scrollHeight;
};

const renderTyping = () => {
  const wrapper = document.createElement("article");
  wrapper.className = "bubble bot";
  wrapper.id = "typing-indicator";
  wrapper.innerHTML = `
    <div class="typing">
      <span></span><span></span><span></span>
    </div>
  `;
  messagesEl.appendChild(wrapper);
  messagesEl.scrollTop = messagesEl.scrollHeight;
};

const removeTyping = () => {
  const el = document.getElementById("typing-indicator");
  if (el) el.remove();
};

const truncate = (text, max = 72) => {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
};

const renderHistoryList = () => {
  historyListEl.innerHTML = "";
  if (!state.token) {
    const li = document.createElement("li");
    li.className = "history-empty";
    li.textContent = "Login to load your doubt history.";
    historyListEl.appendChild(li);
    return;
  }
  if (!state.history.length) {
    const li = document.createElement("li");
    li.className = "history-empty";
    li.textContent = "No doubts match these filters yet.";
    historyListEl.appendChild(li);
    return;
  }
  state.history.forEach((d) => {
    const li = document.createElement("li");
    li.className = "history-item";

    const bm = document.createElement("button");
    bm.type = "button";
    bm.className = `history-bookmark${d.isBookmarked ? " is-on" : ""}`;
    bm.setAttribute("aria-label", d.isBookmarked ? "Remove bookmark" : "Add bookmark");
    bm.dataset.action = "bookmark";
    bm.dataset.doubtId = String(d._id);
    bm.textContent = d.isBookmarked ? "★" : "☆";

    const main = document.createElement("div");
    main.className = "history-item-main";
    main.dataset.question = d.question;

    const topic = document.createElement("span");
    topic.className = "history-topic";
    topic.textContent = d.topic;

    const q = document.createElement("p");
    q.className = "history-q";
    q.textContent = truncate(d.question, 90);

    main.append(topic, q);
    li.append(bm, main);
    historyListEl.appendChild(li);
  });
};

const renderBookmarksList = () => {
  bookmarksListEl.innerHTML = "";
  if (!state.token) {
    const li = document.createElement("li");
    li.className = "history-empty";
    li.textContent = "Login to see bookmarked doubts.";
    bookmarksListEl.appendChild(li);
    return;
  }
  if (!state.bookmarks.length) {
    const li = document.createElement("li");
    li.className = "history-empty";
    li.textContent = "No bookmarks yet. Save from an answer or history row.";
    bookmarksListEl.appendChild(li);
    return;
  }
  state.bookmarks.forEach((d) => {
    const li = document.createElement("li");
    li.className = "history-item";

    const bm = document.createElement("button");
    bm.type = "button";
    bm.className = "history-bookmark is-on";
    bm.setAttribute("aria-label", "Remove bookmark");
    bm.dataset.action = "bookmark";
    bm.dataset.doubtId = String(d._id);
    bm.textContent = "★";

    const main = document.createElement("div");
    main.className = "history-item-main";
    main.dataset.question = d.question;

    const topic = document.createElement("span");
    topic.className = "history-topic";
    topic.textContent = d.topic;

    const q = document.createElement("p");
    q.className = "history-q";
    q.textContent = truncate(d.question, 90);

    main.append(topic, q);
    li.append(bm, main);
    bookmarksListEl.appendChild(li);
  });
};

const renderSuggestions = (data) => {
  suggestionTopicsEl.innerHTML = "";
  suggestionRelatedEl.innerHTML = "";

  if (!state.token) {
    const p = document.createElement("p");
    p.className = "history-empty";
    p.textContent = "Login for personalized suggestions.";
    suggestionRelatedEl.appendChild(p);
    return;
  }

  (data.frequentlyAskedTopics || []).forEach(({ topic, count }) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.dataset.topic = topic;
    btn.textContent = `${topic} (${count})`;
    suggestionTopicsEl.appendChild(btn);
  });

  if (!suggestionTopicsEl.children.length) {
    const span = document.createElement("span");
    span.className = "history-empty";
    span.textContent = "Ask a few doubts to see topic trends.";
    suggestionTopicsEl.appendChild(span);
  }

  (data.relatedQuestions || []).forEach(({ question }) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "suggestion-row";
    btn.textContent = truncate(question, 100);
    btn.dataset.question = question;
    li.appendChild(btn);
    suggestionRelatedEl.appendChild(li);
  });

  if (!suggestionRelatedEl.children.length) {
    const li = document.createElement("li");
    li.className = "history-empty";
    li.textContent = "Type in the chat box and refresh to bias related picks.";
    suggestionRelatedEl.appendChild(li);
  }
};

const syncBookmarkButtons = (doubtId, isBookmarked) => {
  document.querySelectorAll(`[data-doubt-id="${String(doubtId)}"]`).forEach((el) => {
    if (el.classList.contains("bubble-bookmark-btn")) {
      el.classList.toggle("is-on", isBookmarked);
      el.textContent = isBookmarked ? "Saved" : "Bookmark";
    }
  });
};

const loadHistory = async (reset = false) => {
  if (!state.token) {
    state.history = [];
    state.historyTotal = 0;
    renderHistoryList();
    historyMoreBtn.classList.add("hidden");
    return;
  }
  const nextPage = reset ? 1 : state.historyPage + 1;
  if (!reset && state.history.length >= state.historyTotal && state.historyTotal > 0) return;

  const params = new URLSearchParams({ page: String(nextPage), limit: "15" });
  const search = historySearchEl.value.trim();
  const topic = historyTopicEl.value.trim();
  const dateFrom = historyFromEl.value;
  const dateTo = historyToEl.value;
  if (search) params.set("search", search);
  if (topic) params.set("topic", topic);
  if (dateFrom) params.set("dateFrom", dateFrom);
  if (dateTo) params.set("dateTo", dateTo);

  const response = await fetch(`/api/doubts/history?${params}`, { headers: authHeaders() });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Unable to load history");

  if (reset) state.history = data.doubts || [];
  else state.history = [...state.history, ...(data.doubts || [])];
  state.historyPage = data.page || nextPage;
  state.historyTotal = typeof data.total === "number" ? data.total : state.history.length;

  renderHistoryList();
  historyMoreBtn.classList.toggle("hidden", state.history.length >= state.historyTotal);
};

const loadBookmarks = async () => {
  if (!state.token) {
    state.bookmarks = [];
    renderBookmarksList();
    return;
  }
  const response = await fetch("/api/doubts/bookmarks", { headers: authHeaders() });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Unable to load bookmarks");
  state.bookmarks = data.doubts || [];
  renderBookmarksList();
};

const loadSuggestions = async () => {
  if (!state.token) {
    renderSuggestions({ relatedQuestions: [], frequentlyAskedTopics: [] });
    return;
  }
  const q = questionInputEl.value.trim();
  const qs = q ? `?question=${encodeURIComponent(q)}` : "";
  const response = await fetch(`/api/doubts/suggestions${qs}`, { headers: authHeaders() });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Unable to load suggestions");
  renderSuggestions(data);
};

const refreshSidebar = async () => {
  if (!state.token) {
    state.history = [];
    state.bookmarks = [];
    state.historyTotal = 0;
    renderHistoryList();
    renderBookmarksList();
    renderSuggestions({ relatedQuestions: [], frequentlyAskedTopics: [] });
    historyMoreBtn.classList.add("hidden");
    return;
  }
  try {
    await loadHistory(true);
    await loadBookmarks();
    await loadSuggestions();
  } catch (error) {
    console.error(error);
  }
};

const patchBookmark = async (doubtId) => {
  const response = await fetch(`/api/doubts/${doubtId}/bookmark`, {
    method: "PATCH",
    headers: authHeaders(),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Bookmark update failed");
  const on = Boolean(data.doubt?.isBookmarked);
  syncBookmarkButtons(doubtId, on);
  await loadHistory(true);
  await loadBookmarks();
  await loadSuggestions();
};

const autoResize = () => {
  questionInputEl.style.height = "auto";
  questionInputEl.style.height = `${Math.min(questionInputEl.scrollHeight, 140)}px`;
};

const setAuthMode = (mode) => {
  state.authMode = mode;
  authModeToggleEl.querySelectorAll("button").forEach((buttonEl) => {
    buttonEl.classList.toggle("active", buttonEl.dataset.mode === mode);
  });
  const isSignup = mode === "signup";
  nameInputEl.required = isSignup;
  nameInputEl.classList.toggle("hidden", !isSignup);
  authSubmitBtnEl.textContent = isSignup ? "Create Account" : "Login";
};

const renderAuthState = () => {
  const loggedIn = Boolean(state.token && state.user);
  authFormEl.classList.toggle("hidden", loggedIn);
  userCardEl.classList.toggle("hidden", !loggedIn);
  authModeToggleEl.classList.toggle("hidden", loggedIn);

  if (loggedIn) {
    userNameEl.textContent = state.user.name || "User";
    userEmailEl.textContent = state.user.email || "";
    chatSubtitleEl.textContent = `Welcome ${state.user.name}. History, bookmarks, and suggestions stay on your account.`;
  } else {
    chatSubtitleEl.textContent = "Ask your question and get instant help";
  }
};

const authAPI = async (mode, payload) => {
  const response = await fetch(`/api/auth/${mode}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Authentication failed");
  return data;
};

const fetchMe = async () => {
  if (!state.token) return;
  const response = await fetch("/api/auth/me", {
    headers: authHeaders(),
  });
  if (!response.ok) {
    state.token = "";
    state.user = null;
    localStorage.removeItem("token");
    return;
  }
  const data = await response.json();
  state.user = data.user;
};

const askAPI = async (question) => {
  const response = await fetch("/api/doubts/ask", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify({ question }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || "Unable to get answer");
  }

  return response.json();
};

const handleAsk = async (question) => {
  if (!state.token) {
    renderBubble("bot", "Please login first to ask doubts.");
    return;
  }
  renderBubble("user", question);
  renderTyping();

  try {
    const data = await askAPI(question);
    removeTyping();

    const metaParts = [`Topic: ${data.doubt.topic}`];
    if (data.answerSource === "openai") {
      metaParts.push("AI answer");
    } else if (data.answerSource === "reused") {
      metaParts.push("From a similar past doubt");
    } else {
      metaParts.push("Offline / template (add OPENAI_API_KEY or free GROQ_API_KEY for AI)");
    }
    if (data.aiWarning) {
      metaParts.push(data.aiWarning);
    }

    renderBubble("bot", data.doubt.answer, metaParts.join(" | "), {
      doubtId: data.doubt._id,
      isBookmarked: Boolean(data.doubt.isBookmarked),
    });
    state.chat.push({ question, answer: data.doubt.answer });
    await refreshSidebar();
  } catch (error) {
    removeTyping();
    renderBubble("bot", error.message || "Unable to process your doubt");
  }
};

formEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  const question = questionInputEl.value.trim();
  if (!question) return;

  questionInputEl.value = "";
  autoResize();
  await handleAsk(question);
});

questionInputEl.addEventListener("input", autoResize);
questionInputEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    formEl.requestSubmit();
  }
});

document.querySelectorAll(".chips .chip").forEach((chipEl) => {
  if (!chipEl.closest("#suggestion-topics")) {
    chipEl.addEventListener("click", async () => {
      const question = chipEl.dataset.question;
      if (!question) return;
      await handleAsk(question);
    });
  }
});

suggestionTopicsEl.addEventListener("click", (event) => {
  const chip = event.target.closest(".chip[data-topic]");
  if (!chip) return;
  historyTopicEl.value = chip.dataset.topic || "";
  loadHistory(true).catch((err) => console.error(err));
});

suggestionRelatedEl.addEventListener("click", async (event) => {
  const row = event.target.closest(".suggestion-row");
  if (!row?.dataset.question) return;
  await handleAsk(row.dataset.question);
});

historyListEl.addEventListener("click", async (event) => {
  const bm = event.target.closest("button[data-action='bookmark']");
  if (bm?.dataset.doubtId) {
    event.preventDefault();
    try {
      await patchBookmark(bm.dataset.doubtId);
    } catch (err) {
      renderBubble("bot", err.message || "Could not update bookmark");
    }
    return;
  }
  const main = event.target.closest(".history-item-main");
  if (main?.dataset.question) await handleAsk(main.dataset.question);
});

bookmarksListEl.addEventListener("click", async (event) => {
  const bm = event.target.closest("button[data-action='bookmark']");
  if (bm?.dataset.doubtId) {
    event.preventDefault();
    try {
      await patchBookmark(bm.dataset.doubtId);
    } catch (err) {
      renderBubble("bot", err.message || "Could not update bookmark");
    }
    return;
  }
  const main = event.target.closest(".history-item-main");
  if (main?.dataset.question) await handleAsk(main.dataset.question);
});

messagesEl.addEventListener("click", async (event) => {
  const btn = event.target.closest(".bubble-bookmark-btn");
  if (!btn?.dataset.doubtId) return;
  event.preventDefault();
  try {
    await patchBookmark(btn.dataset.doubtId);
  } catch (err) {
    renderBubble("bot", err.message || "Could not update bookmark");
  }
});

historyApplyBtn.addEventListener("click", () => {
  loadHistory(true).catch((err) => console.error(err));
});

historyMoreBtn.addEventListener("click", () => {
  loadHistory(false).catch((err) => console.error(err));
});

suggestionsRefreshBtn.addEventListener("click", () => {
  loadSuggestions().catch((err) => console.error(err));
});

authModeToggleEl.querySelectorAll("button").forEach((buttonEl) => {
  buttonEl.addEventListener("click", () => setAuthMode(buttonEl.dataset.mode));
});

authFormEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = {
    email: emailInputEl.value.trim(),
    password: passwordInputEl.value.trim(),
  };
  if (state.authMode === "signup") payload.name = nameInputEl.value.trim();

  try {
    const data = await authAPI(state.authMode, payload);
    state.token = data.token;
    state.user = data.user;
    localStorage.setItem("token", data.token);
    passwordInputEl.value = "";
    renderAuthState();
    renderBubble("bot", `You are logged in as ${data.user.name}. Ask your first doubt.`);
    await refreshSidebar();
  } catch (error) {
    renderBubble("bot", error.message || "Unable to authenticate");
  }
});

logoutBtnEl.addEventListener("click", () => {
  state.token = "";
  state.user = null;
  state.chat = [];
  localStorage.removeItem("token");
  messagesEl.innerHTML = "";
  renderAuthState();
  refreshSidebar();
  renderBubble("bot", "You are logged out. Login again to continue.");
});

newChatBtnEl.addEventListener("click", () => {
  state.chat = [];
  messagesEl.innerHTML = "";
  renderBubble(
    "bot",
    "New conversation started. Ask any doubt in Java, Web, Database, Networking, or DSA."
  );
});

setAuthMode("login");
fetchMe()
  .finally(() => {
    renderAuthState();
    return refreshSidebar();
  })
  .finally(() => {
    renderBubble(
      "bot",
      state.user
        ? "Welcome back. Use History, Bookmarks, and Suggestions in the sidebar."
        : "Hi! Please login or signup from the left panel to start asking doubts."
    );
  });
