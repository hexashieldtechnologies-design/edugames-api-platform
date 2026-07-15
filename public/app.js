const state = {
  categories: [],
  games: [],
  analytics: null,
  pricing: [],
  docs: null,
  keys: null,
  buyers: [],
  buyerSummary: null,
  activeCategory: "math",
  apiResponse: {}
};

const endpointTemplates = [
  { label: "GET /api/games", method: "GET", path: "/api/games", body: "" },
  { label: "GET /api/games/math", method: "GET", path: "/api/games/math", body: "" },
  { label: "GET /api/games/english", method: "GET", path: "/api/games/english", body: "" },
  { label: "GET /api/game/math-hello-friend-snowballs-3d", method: "GET", path: "/api/game/math-hello-friend-snowballs-3d", body: "" },
  { label: "GET /api/questions", method: "GET", path: "/api/questions?gameId=english-hello-bot-syllable-bats", body: "" },
  {
    label: "POST /api/score",
    method: "POST",
    path: "/api/score",
    body: JSON.stringify({ gameId: "math-hello-friend-snowballs-3d", playerName: "Demo Student", score: 92, maxScore: 100 }, null, 2)
  },
  {
    label: "POST /api/progress",
    method: "POST",
    path: "/api/progress",
    body: JSON.stringify({ gameId: "english-hello-bot-syllable-bats", playerId: "student-101", percent: 75, completed: false }, null, 2)
  },
  { label: "GET /api/leaderboard", method: "GET", path: "/api/leaderboard?gameId=math-hello-friend-snowballs-3d", body: "" },
  {
    label: "POST /api/login",
    method: "POST",
    path: "/api/login",
    body: JSON.stringify({ email: "demo@school.example", password: "demo" }, null, 2)
  },
  {
    label: "POST /api/verify",
    method: "POST",
    path: "/api/verify",
    body: JSON.stringify({ apiKey: "pk_sandbox_edugames_001" }, null, 2)
  },
  {
    label: "POST /api/checkout",
    method: "POST",
    path: "/api/checkout",
    body: JSON.stringify({ name: "Demo School", email: "admin@school.example", domain: "school.example", planId: "monthly-api" }, null, 2)
  },
  { label: "GET /api/admin/buyers", method: "GET", path: "/api/admin/buyers", body: "" },
  {
    label: "POST /api/certificate",
    method: "POST",
    path: "/api/certificate",
    body: JSON.stringify({ gameId: "math-hello-friend-snowballs-3d", studentName: "Demo Student", score: 100 }, null, 2)
  },
  { label: "GET /api/analytics", method: "GET", path: "/api/analytics", body: "" },
  { label: "GET /api/docs", method: "GET", path: "/api/docs", body: "" },
  { label: "GET /api/keys", method: "GET", path: "/api/keys", body: "" }
];

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function formatNumber(value) {
  if (typeof value === "number") return new Intl.NumberFormat("en-US").format(value);
  return value;
}

function htmlEscape(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function initials(value) {
  const parts = String(value || "Game").trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() || "").join("") || "G";
}

function gameMedia(game) {
  if (game.thumbnail) {
    return `<img src="${htmlEscape(game.thumbnail)}" alt="${htmlEscape(game.name)} preview" loading="lazy">`;
  }
  const subjectClass = game.subject === "english" ? "english" : "math";
  return `
    <div class="game-surface ${subjectClass}">
      <span>${htmlEscape(initials(game.name))}</span>
      <strong>${htmlEscape(game.name)}</strong>
    </div>
  `;
}

async function getJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response.json();
}

async function loadPlatform() {
  const [categories, games, analytics, pricing, docs, keys, buyers] = await Promise.all([
    getJson("/api/categories"),
    getJson("/api/games"),
    getJson("/api/analytics"),
    getJson("/api/pricing"),
    getJson("/api/docs"),
    getJson("/api/keys"),
    getJson("/api/admin/buyers")
  ]);

  state.categories = categories.categories;
  state.games = games.games;
  state.analytics = analytics;
  state.pricing = pricing.plans;
  state.docs = docs;
  state.keys = keys.keys;
  state.buyers = buyers.buyers || [];
  state.buyerSummary = buyers;

  renderAll();
}

function renderAll() {
  $("#stat-games").textContent = state.games.length;
  $("#stat-math").textContent = state.games.filter((game) => game.subject === "math").length;
  $("#stat-english").textContent = state.games.filter((game) => game.subject === "english").length;
  renderTabs();
  renderCategorySummary();
  renderGames();
  renderApiForm();
  renderDashboard();
  renderDocs();
  renderPricing();
}

function renderTabs() {
  $("#category-tabs").innerHTML = state.categories.map((category) => `
    <button
      class="tab-button"
      type="button"
      role="tab"
      aria-selected="${category.id === state.activeCategory}"
      data-category="${category.id}">
      ${htmlEscape(category.name)}
    </button>
  `).join("");

  $$(".tab-button").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeCategory = button.dataset.category;
      renderTabs();
      renderCategorySummary();
      renderGames();
    });
  });
}

function renderCategorySummary() {
  const category = state.categories.find((item) => item.id === state.activeCategory);
  if (!category) return;
  const categoryGames = state.games.filter((game) => game.subject === category.id);
  const count = categoryGames.length;
  $("#category-summary").innerHTML = `
    <div>
      <p class="eyebrow">${htmlEscape(category.shortName)} endpoint</p>
      <h3>${htmlEscape(category.apiPath)}</h3>
      <p>${htmlEscape(count)} playable games connected to this API category.</p>
    </div>
    <div class="topic-list">
      ${category.topics.map((topic) => `<span>${htmlEscape(topic)}</span>`).join("")}
    </div>
  `;
}

function renderGames() {
  const games = state.games
    .filter((game) => game.subject === state.activeCategory);
  $("#game-grid").innerHTML = games.map((game) => `
    <article class="game-card">
      <div class="game-media">
        ${gameMedia(game)}
      </div>
      <div class="game-body">
        <p class="eyebrow">${htmlEscape(game.categoryName)} / ${htmlEscape(game.topic)}</p>
        <h3>${htmlEscape(game.name)}</h3>
        <p>${htmlEscape(game.description)}</p>
        <div class="card-meta">
          <span>${htmlEscape(game.grade)}</span>
          <span>${htmlEscape(game.difficulty)}</span>
          <span>${htmlEscape(game.status)}</span>
      </div>
        <div class="card-actions">
          <a class="small-button primary" href="${htmlEscape(game.playUrl || game.demo || "#")}">Play</a>
          <button class="small-button" type="button" data-embed="${htmlEscape(game.id)}" ${game.demo ? "" : "disabled"}>Copy embed</button>
        </div>
      </div>
    </article>
  `).join("");

  $$("[data-embed]").forEach((button) => {
    button.addEventListener("click", () => copyEmbed(button.dataset.embed, button));
  });
}

function renderApiForm() {
  const select = $("#endpoint-select");
  select.innerHTML = endpointTemplates.map((endpoint, index) => `
    <option value="${index}">${htmlEscape(endpoint.label)}</option>
  `).join("");
  $("#request-body").value = endpointTemplates[0].body;

  select.addEventListener("change", () => {
    const endpoint = endpointTemplates[Number(select.value)];
    $("#request-body").value = endpoint.body || "";
  });

  $("#api-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const endpoint = endpointTemplates[Number(select.value)];
    await runEndpoint({
      ...endpoint,
      body: $("#request-body").value
    });
  });

  $("#copy-response").addEventListener("click", () => copyText($("#api-response").textContent, $("#copy-response"), "Copied"));
}

async function runEndpoint(endpoint) {
  const headers = {};
  const apiKey = $("#api-key-input")?.value.trim();
  if (apiKey) headers["x-api-key"] = apiKey;
  const options = {
    method: endpoint.method,
    headers
  };
  if (endpoint.method !== "GET") {
    headers["Content-Type"] = "application/json";
    options.body = endpoint.body || "{}";
  }

  try {
    const response = await fetch(endpoint.path, options);
    const data = await response.json();
    state.apiResponse = { status: response.status, data };
    $("#api-response").textContent = JSON.stringify(state.apiResponse, null, 2);
  } catch (error) {
    state.apiResponse = { error: error.message };
    $("#api-response").textContent = JSON.stringify(state.apiResponse, null, 2);
  }
}

function renderDashboard() {
  const keys = state.keys || {};
  $("#key-grid").innerHTML = Object.entries(keys)
    .filter(([key]) => ["publicKey", "secretKey", "sandboxKey", "productionKey", "rateLimit"].includes(key))
    .map(([key, value]) => `
      <div class="key-item">
        <span>${htmlEscape(key)}</span>
        <code>${htmlEscape(value)}</code>
      </div>
    `).join("");

  const metrics = [
    ["Active APIs", state.analytics.activeApis],
    ["Total requests", state.analytics.totalRequests],
    ["Success rate", `${state.analytics.successRate}%`],
    ["Revenue", `$${formatNumber(state.analytics.revenue)}`]
  ];

  $("#metric-grid").innerHTML = metrics.map(([label, value]) => `
    <div class="metric-card">
      <span>${htmlEscape(label)}</span>
      <strong>${htmlEscape(formatNumber(value))}</strong>
    </div>
  `).join("");

  const maxRequests = Math.max(...state.analytics.mostPopularGames.map((game) => game.requests), 1);
  $("#bar-chart").innerHTML = state.analytics.mostPopularGames.map((game) => `
    <div class="bar-row">
      <strong>${htmlEscape(game.name)}</strong>
      <span class="bar-track"><span class="bar-fill" style="width:${Math.round((game.requests / maxRequests) * 100)}%"></span></span>
      <span>${formatNumber(game.requests)}</span>
    </div>
  `).join("");

  renderBuyers();
}

function renderBuyers() {
  const buyers = state.buyers || [];
  const activeCount = state.buyerSummary?.active ?? buyers.filter((buyer) => buyer.status === "active").length;
  $("#buyer-summary").textContent = `${activeCount} active`;
  if (!buyers.length) {
    $("#buyer-list").innerHTML = `
      <div class="empty-state">
        <strong>No buyers yet</strong>
        <span>New $20/month API purchases will appear here with their API keys.</span>
      </div>
    `;
    return;
  }

  $("#buyer-list").innerHTML = buyers.map((buyer) => `
    <article class="buyer-card">
      <div class="buyer-main">
        <span class="buyer-avatar">${htmlEscape(initials(buyer.name))}</span>
        <div>
          <strong>${htmlEscape(buyer.name)}</strong>
          <small>${htmlEscape(buyer.email)}</small>
        </div>
      </div>
      <div class="buyer-plan">
        <span>${htmlEscape(buyer.planName || "Monthly API")}</span>
        <strong>$${htmlEscape(buyer.price || 20)}/${htmlEscape(buyer.interval || "month")}</strong>
      </div>
      <div class="buyer-key">
        <span>Public API key</span>
        <code>${htmlEscape(buyer.apiKey)}</code>
      </div>
      <button class="small-button" type="button" data-copy-key="${htmlEscape(buyer.apiKey)}">Copy key</button>
      <span class="status-pill">${htmlEscape(buyer.status || "active")}</span>
    </article>
  `).join("");

  $$("[data-copy-key]").forEach((button) => {
    button.addEventListener("click", () => copyText(button.dataset.copyKey, button, "Copied"));
  });
}

function renderDocs() {
  $("#endpoint-list").innerHTML = state.docs.endpoints.map((endpoint) => `
    <div class="endpoint-row">
      <span class="method">${htmlEscape(endpoint.method)}</span>
      <div>
        <code>${htmlEscape(endpoint.path)}</code>
        <p>${htmlEscape(endpoint.description)}</p>
      </div>
    </div>
  `).join("");

  const sdkSelect = $("#sdk-select");
  sdkSelect.innerHTML = Object.keys(state.docs.sdks).map((name) => `
    <option value="${htmlEscape(name)}">${htmlEscape(name)}</option>
  `).join("");
  const showSdk = () => {
    $("#sdk-code").textContent = state.docs.sdks[sdkSelect.value];
  };
  sdkSelect.addEventListener("change", showSdk);
  showSdk();
}

function renderPricing() {
  $("#pricing-grid").innerHTML = state.pricing.map((plan) => `
    <article class="price-card ${plan.id === "monthly-api" ? "featured-plan" : ""}">
      <p class="eyebrow">${htmlEscape(plan.name)}</p>
      <div class="price">${typeof plan.price === "number" ? `$${plan.price}` : htmlEscape(plan.price)} <span>${typeof plan.price === "number" ? "/month" : ""}</span></div>
      <p>${htmlEscape(formatNumber(plan.monthlyRequests))} API requests per month</p>
      <ul class="plan-list">
        <li>${htmlEscape(plan.rateLimit)}</li>
        <li>${htmlEscape(plan.keys.join(", "))} keys</li>
        <li>${htmlEscape(plan.support)} support</li>
      </ul>
      ${plan.id === "monthly-api"
        ? `<button class="small-button primary full-width" type="button" data-buy-plan="${htmlEscape(plan.id)}">Buy API for $20/month</button>`
        : `<a class="small-button full-width" href="#contact-form">Request this plan</a>`}
    </article>
  `).join("");

  $$("[data-buy-plan]").forEach((button) => {
    button.addEventListener("click", () => showCheckout(button.dataset.buyPlan));
  });
}

function showCheckout(planId = "monthly-api") {
  const checkoutPlan = $("#checkout-plan");
  if (checkoutPlan) checkoutPlan.value = planId;
  $("#buy-api").scrollIntoView({ behavior: "smooth", block: "center" });
  setTimeout(() => $("#quick-buyer-email").focus(), 400);
}

function openGame(gameId) {
  const game = state.games.find((item) => item.id === gameId);
  if (!game || !game.demo) return;
  $("#modal-title").textContent = game.name;
  $("#game-frame").src = game.demo;
  $("#game-modal").setAttribute("aria-hidden", "false");
}

function closeGame() {
  $("#game-modal").setAttribute("aria-hidden", "true");
  $("#game-frame").src = "about:blank";
}

async function copyEmbed(gameId, button) {
  const game = state.games.find((item) => item.id === gameId);
  if (!game?.embed?.iframe) return;
  await copyText(game.embed.iframe, button, "Copied");
}

async function copyText(text, button, doneText) {
  const original = button.textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = doneText;
  } catch (error) {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
    button.textContent = doneText;
  }
  setTimeout(() => {
    button.textContent = original;
  }, 1400);
}

async function regenerateKeys() {
  const response = await fetch("/api/keys/regenerate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}"
  });
  const data = await response.json();
  state.keys = data.keys;
  $("#api-key-input").value = data.keys.publicKey;
  renderDashboard();
}

async function refreshBuyersAndAnalytics() {
  const [buyers, analytics] = await Promise.all([
    getJson("/api/admin/buyers"),
    getJson("/api/analytics")
  ]);
  state.buyers = buyers.buyers || [];
  state.buyerSummary = buyers;
  state.analytics = analytics;
  renderDashboard();
}

function syncPurchasedKey(data) {
  state.keys = {
    ...state.keys,
    publicKey: data.apiKeys.publicKey,
    secretKey: data.apiKeys.secretKey,
    productionKey: data.apiKeys.publicKey,
    rateLimit: "120 requests/minute"
  };
  $("#api-key-input").value = data.apiKeys.publicKey;
}

function renderQuickApiOutput(data) {
  const key = data.apiKeys.publicKey;
  const baseUrl = window.location.origin;
  $("#quick-api-key").textContent = key;
  $("#agent-prompt").value = [
    `Use this EduGames API key: ${key}`,
    `Fetch the playable game catalog from ${baseUrl}/api/games.`,
    "Embed any game by using its demo URL in an iframe, or call each game's apiEndpoint for metadata.",
    "Show Math and English categories, and keep the Play buttons mobile-friendly."
  ].join("\n");
  $("#quick-api-output").hidden = false;
}

async function buyApiKey(payload, statusNode) {
  const response = await fetch("/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Purchase failed");
  syncPurchasedKey(data);
  renderQuickApiOutput(data);
  if (statusNode) statusNode.textContent = `API key generated for ${data.buyer.name}. Copy it below.`;
  await refreshBuyersAndAnalytics();
  return data;
}

async function submitQuickCheckout(event) {
  event.preventDefault();
  const status = $("#quick-purchase-status");
  status.textContent = "Generating your API key...";
  const payload = {
    name: $("#quick-buyer-name").value.trim() || "API Customer",
    email: $("#quick-buyer-email").value.trim(),
    domain: $("#quick-buyer-domain").value.trim(),
    planId: "monthly-api"
  };
  try {
    await buyApiKey(payload, status);
  } catch (error) {
    status.textContent = error.message;
  }
}

async function submitCheckout(event) {
  event.preventDefault();
  const status = $("#purchase-status");
  status.textContent = "Creating subscription and API key...";

  const payload = {
    name: $("#buyer-name").value.trim() || "New API Customer",
    email: $("#buyer-email").value.trim(),
    domain: $("#buyer-domain").value.trim(),
    planId: $("#checkout-plan").value || "monthly-api"
  };

  try {
    await buyApiKey(payload, status);
  } catch (error) {
    status.textContent = error.message;
  }
}

function bindStaticEvents() {
  $("#close-modal").addEventListener("click", closeGame);
  $("#game-modal").addEventListener("click", (event) => {
    if (event.target.id === "game-modal") closeGame();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeGame();
  });
  $("#regenerate-key").addEventListener("click", regenerateKeys);
  $("#quick-checkout-form").addEventListener("submit", submitQuickCheckout);
  $("#copy-quick-api-key").addEventListener("click", () => copyText($("#quick-api-key").textContent, $("#copy-quick-api-key"), "Copied"));
  $("#copy-agent-prompt").addEventListener("click", () => copyText($("#agent-prompt").value, $("#copy-agent-prompt"), "Copied"));
  $("#checkout-form").addEventListener("submit", submitCheckout);
  $("#contact-form").addEventListener("submit", (event) => {
    event.preventDefault();
    $("#contact-status").textContent = "Request saved locally for the demo.";
  });
}

bindStaticEvents();
loadPlatform().catch((error) => {
  $("#api-response").textContent = JSON.stringify({ error: error.message }, null, 2);
});
