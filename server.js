const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const {
  categories,
  baseGames,
  questionBank,
  pricingPlans,
  endpointDocs,
  sdkExamples
} = require("./data/platform");

const ROOT_DIR = __dirname;
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const PLAYABLE_MANIFEST = path.join(ROOT_DIR, "data", "playable-games.json");
const PORT = Number(process.env.PORT || 5173);

const scores = [];
const progressEvents = [];
const customAnalytics = [];
const certificates = [];
const revokedKeys = new Set();
let keyVersion = 1;
const buyers = [
  {
    id: "cus_brightpath",
    name: "BrightPath School",
    email: "admin@brightpath.example",
    planId: "monthly-api",
    planName: "Monthly API",
    price: 20,
    currency: "USD",
    interval: "month",
    status: "active",
    apiKey: "pk_live_edugames_brightpath_001",
    secretKey: "sk_live_edugames_brightpath_001_keep_server_side",
    purchasedAt: "2026-07-16T00:00:00.000Z",
    nextBillingAt: "2026-08-16T00:00:00.000Z",
    allowedDomains: ["brightpath.example"]
  },
  {
    id: "cus_learnloop",
    name: "LearnLoop LMS",
    email: "ops@learnloop.example",
    planId: "monthly-api",
    planName: "Monthly API",
    price: 20,
    currency: "USD",
    interval: "month",
    status: "active",
    apiKey: "pk_live_edugames_learnloop_001",
    secretKey: "sk_live_edugames_learnloop_001_keep_server_side",
    purchasedAt: "2026-07-16T00:00:00.000Z",
    nextBillingAt: "2026-08-16T00:00:00.000Z",
    allowedDomains: ["learnloop.example"]
  }
];

function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/\.[^.]+$/, "")
    .replace(/\((\d+)\)/g, "-$1")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "game";
}

function encodePathForUrl(relativePath) {
  return relativePath
    .split(path.sep)
    .map((part) => encodeURIComponent(part))
    .join("/");
}

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`;
}

function getCategoryById(id) {
  const normalized = String(id || "").toLowerCase();
  if (normalized === "eng") return categories.find((category) => category.id === "english");
  return categories.find((category) => category.id === normalized || category.folder === normalized);
}

function scanSourcePackages() {
  const packages = [];
  for (const category of categories) {
    const folderPath = path.join(ROOT_DIR, category.folder);
    if (!fs.existsSync(folderPath)) continue;
    for (const entry of fs.readdirSync(folderPath, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".zip")) continue;
      const fullPath = path.join(folderPath, entry.name);
      const stat = fs.statSync(fullPath);
      const relativePath = path.relative(ROOT_DIR, fullPath);
      const cleanName = entry.name.replace(/\.zip$/i, "");
      packages.push({
        id: `${category.id}-${slugify(cleanName)}`,
        name: cleanName,
        subject: category.id,
        categoryName: category.name,
        fileName: entry.name,
        size: stat.size,
        sizeLabel: formatBytes(stat.size),
        updatedAt: stat.mtime.toISOString(),
        downloadUrl: `/source/${encodePathForUrl(relativePath)}`,
        localRelativePath: relativePath
      });
    }
  }
  return packages.sort((a, b) => a.subject.localeCompare(b.subject) || a.name.localeCompare(b.name));
}

function titleCaseSlug(value) {
  return String(value || "game")
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function loadPlayableGames() {
  if (!fs.existsSync(PLAYABLE_MANIFEST)) return [];
  try {
    const manifest = JSON.parse(fs.readFileSync(PLAYABLE_MANIFEST, "utf8").replace(/^\uFEFF/, ""));
    if (!Array.isArray(manifest)) return [];
      return manifest.map((entry) => {
        const category = getCategoryById(entry.subject);
        const topic = entry.topic || titleCaseSlug(entry.artifactSlug);
        const thumbnail = Object.prototype.hasOwnProperty.call(entry, "thumbnail")
          ? entry.thumbnail
          : (category ? category.thumbnail : null);
        const isThreeD = /3d|three|webgl/i.test(`${entry.id} ${entry.packageName || ""}`);
        return {
          id: entry.id,
          name: entry.name || topic,
          description: entry.description || `Premium ${category ? category.name : entry.subject} game ready to play, embed, and load through the EduGames API.`,
          subject: entry.subject,
          grade: entry.grade || "All ages",
          difficulty: entry.difficulty || "API ready",
          topic,
          engine: entry.engine || (isThreeD ? "React, Vite, WebGL/Three.js" : "React, Vite, HTML5"),
          version: entry.version || "1.0.0",
        status: entry.status || "playable",
        buildStatus: entry.buildStatus || "ok",
        installStatus: entry.installStatus || "ok",
        thumbnail,
        banner: thumbnail,
        screenshots: thumbnail ? [thumbnail] : [],
        demo: entry.demo,
        apiEndpoint: `/api/game/${entry.id}`,
        documentation: `/api/docs#${entry.id}`,
          playSlug: slugify(entry.name || topic),
          playUrl: `/play/${slugify(entry.name || topic)}`,
          sourceFolder: null,
          sourceArchive: null,
          packageName: entry.packageName,
        sdkExamples: ["JavaScript", "React", "iframe", "Web Component"],
        embed: {
          iframe: `<iframe src="${entry.demo}" width="960" height="540" allowfullscreen></iframe>`,
          javascript: `<div id="game"></div><script src="/sdk/edugames.js" data-game="${entry.id}"></script>`,
          react: `<EduGame gameId="${entry.id}" apiKey="YOUR_PUBLIC_KEY" />`
        }
      };
    });
  } catch (error) {
    console.warn("Could not load playable game manifest:", error.message);
    return [];
  }
}

function buildCatalog() {
  const sourcePackages = scanSourcePackages();
  const playableGames = loadPlayableGames();
  const games = (playableGames.length ? playableGames : baseGames).map((game) => {
    const category = getCategoryById(game.subject);
    return {
      ...game,
      categoryName: category ? category.name : game.subject,
      categoryAccent: category ? category.accent : "#0f8b8d"
    };
  });

  return { sourcePackages, games };
}

function json(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders
  });
  res.end(body);
}

function text(res, status, payload, contentType = "text/plain; charset=utf-8") {
  res.writeHead(status, {
    "Content-Type": contentType,
    "Cache-Control": "no-store"
  });
  res.end(payload);
}

function notFound(res, message = "Not found") {
  json(res, 404, { error: message, status: 404 });
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error("Request body is too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function makeDemoKeys() {
  const suffix = String(keyVersion).padStart(3, "0");
  return {
    publicKey: `pk_sandbox_edugames_${suffix}`,
    secretKey: `sk_test_edugames_${suffix}_keep_server_side`,
    sandboxKey: `sandbox_edugames_${suffix}`,
    productionKey: `prod_edugames_${suffix}`,
    expiresAt: "2027-07-16T00:00:00.000Z",
    rateLimit: "600 requests/minute",
    allowedDomains: ["localhost", "127.0.0.1", "school.example.com"],
    allowedIps: ["127.0.0.1"]
  };
}

function makeBuyerId(email) {
  const digest = crypto.createHash("sha1").update(String(email || Date.now())).digest("hex").slice(0, 10);
  return `cus_${digest}`;
}

function makeLiveKeys(email) {
  const seed = `${email}:${Date.now()}:${crypto.randomBytes(8).toString("hex")}`;
  const suffix = crypto.createHash("sha256").update(seed).digest("hex").slice(0, 16);
  return {
    apiKey: `pk_live_edugames_${suffix}`,
    secretKey: `sk_live_edugames_${suffix}_keep_server_side`
  };
}

function maskSecretKey(value) {
  if (!value) return "";
  return `${String(value).slice(0, 24)}...`;
}

function publicBuyer(buyer) {
  return {
    ...buyer,
    secretKey: maskSecretKey(buyer.secretKey)
  };
}

function nextMonthDate(from = new Date()) {
  const date = new Date(from.getTime());
  date.setMonth(date.getMonth() + 1);
  return date.toISOString();
}

function makeToken(email) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({
    sub: email || "demo@school.example",
    role: "customer",
    iat: Math.floor(Date.now() / 1000),
    scope: ["games:read", "scores:write", "analytics:read"]
  })).toString("base64url");
  const signature = crypto.createHash("sha256").update(`${header}.${payload}.demo-secret`).digest("base64url");
  return `${header}.${payload}.${signature}`;
}

function getAuth(req) {
  const header = req.headers.authorization || "";
  const bearer = header.toLowerCase().startsWith("bearer ") ? header.slice(7) : null;
  const apiKey = req.headers["x-api-key"] || req.headers["x-edugames-key"] || null;
  return { bearer, apiKey };
}

function verifyKeyOrToken(req, provided) {
  const keys = makeDemoKeys();
  const value = provided || getAuth(req).apiKey || getAuth(req).bearer;
  if (!value) return { valid: false, reason: "Missing API key or bearer token" };
  if (revokedKeys.has(value)) return { valid: false, reason: "Key has been revoked" };
  const buyerKeys = buyers.flatMap((buyer) => [buyer.apiKey, buyer.secretKey]);
  const known = Object.values(keys).includes(value) || buyerKeys.includes(value);
  const tokenLike = String(value).split(".").length === 3;
  return {
    valid: known || tokenLike,
    mode: known ? "api-key" : "bearer-token",
    rateLimit: keys.rateLimit,
    domainRestricted: true,
    ipRestricted: true
  };
}

function analyticsSnapshot() {
  const { games, sourcePackages } = buildCatalog();
  const playable = games.filter((game) => game.status === "playable");
  const totalRequests = 48210 + scores.length + progressEvents.length + customAnalytics.length;
  const popular = playable.map((game, index) => ({
    gameId: game.id,
    name: game.name,
    requests: 12840 - index * 2100 + scores.filter((score) => score.gameId === game.id).length
  }));
  return {
    activeApis: games.length,
    sourcePackages: sourcePackages.length,
    totalRequests,
    successRate: 99.2,
    errorRate: 0.8,
    dailyUsers: 1842,
    monthlyUsers: 31240,
    revenue: 18490 + buyers.length * 20,
    mostPopularGames: popular,
    topCustomers: [
      { name: "BrightPath School", requests: 12400 },
      { name: "LearnLoop LMS", requests: 9300 },
      { name: "SkillBridge Coaching", requests: 7100 }
    ],
    geographicUsage: [
      { region: "India", percent: 42 },
      { region: "United States", percent: 25 },
      { region: "United Kingdom", percent: 14 },
      { region: "Other", percent: 19 }
    ],
    recentEvents: customAnalytics.slice(-8).reverse()
  };
}

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".mp4": "video/mp4",
    ".zip": "application/zip",
    ".txt": "text/plain; charset=utf-8",
    ".tsx": "text/plain; charset=utf-8",
    ".ts": "text/plain; charset=utf-8"
  }[ext] || "application/octet-stream";
}

function serveFile(res, filePath, downloadName) {
  if (!fs.existsSync(filePath)) {
    notFound(res);
    return;
  }
  const stat = fs.statSync(filePath);
  if (stat.isDirectory()) {
    const files = fs.readdirSync(filePath, { withFileTypes: true }).slice(0, 200).map((entry) => ({
      name: entry.name,
      type: entry.isDirectory() ? "directory" : "file"
    }));
    json(res, 200, {
      directory: path.relative(ROOT_DIR, filePath),
      files
    });
    return;
  }
  const headers = {
    "Content-Type": getMimeType(filePath),
    "Content-Length": stat.size,
    "Cache-Control": "no-store"
  };
  if (downloadName) {
    headers["Content-Disposition"] = `attachment; filename="${downloadName.replace(/"/g, "")}"`;
  }
  res.writeHead(200, headers);
  fs.createReadStream(filePath).pipe(res);
}

function resolveInside(root, requestPath) {
  const decoded = decodeURIComponent(requestPath);
  const normalized = path.normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, "");
  const fullPath = path.join(root, normalized);
  if (!fullPath.startsWith(root)) return null;
  return fullPath;
}

function serveSource(req, res, pathname) {
  const requestPath = pathname.replace(/^\/source\/?/, "");
  const fullPath = resolveInside(ROOT_DIR, requestPath);
  if (!fullPath) {
    json(res, 403, { error: "Source path is outside the project." });
    return;
  }
  const downloadName = fullPath.toLowerCase().endsWith(".zip") ? path.basename(fullPath) : null;
  serveFile(res, fullPath, downloadName);
}

function serveStatic(res, pathname) {
  const cleanPath = pathname === "/" ? "index.html" : pathname.replace(/^\//, "");
  const fullPath = resolveInside(PUBLIC_DIR, cleanPath);
  if (!fullPath || !fullPath.startsWith(PUBLIC_DIR)) {
    notFound(res);
    return;
  }
  serveFile(res, fullPath);
}

function serveGameRoute(res, pathname) {
  const parts = pathname.split("/").filter(Boolean);
  const gameId = parts[1];
  if (!gameId) {
    notFound(res);
    return;
  }

  const cleanPath = pathname.replace(/^\//, "");
  const fullPath = resolveInside(PUBLIC_DIR, cleanPath);
  if (fullPath && fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
    serveFile(res, fullPath);
    return;
  }

  const indexPath = path.join(PUBLIC_DIR, "games", gameId, "index.html");
  serveFile(res, indexPath);
}

async function handleApi(req, res, url) {
  const method = req.method || "GET";
  const apiPath = url.pathname.replace(/^\/api/, "") || "/";
  const { games, sourcePackages } = buildCatalog();
  const findGame = (id) => games.find((game) => game.id === id || game.playSlug === id);

  try {
    if (method === "GET" && apiPath === "/healthz") {
      json(res, 200, { status: "ok", service: "Educational Games API", time: new Date().toISOString() });
      return;
    }

    if (method === "GET" && apiPath === "/categories") {
      json(res, 200, { categories });
      return;
    }

    if (method === "GET" && apiPath === "/pricing") {
      json(res, 200, { plans: pricingPlans });
      return;
    }

    if (method === "GET" && apiPath === "/admin/buyers") {
      json(res, 200, {
        total: buyers.length,
        active: buyers.filter((buyer) => buyer.status === "active").length,
        monthlyRevenue: buyers.reduce((sum, buyer) => sum + (buyer.status === "active" ? Number(buyer.price || 0) : 0), 0),
        buyers: buyers.map(publicBuyer)
      });
      return;
    }

    if (method === "GET" && apiPath === "/source-packages") {
      json(res, 200, { sourcePackages });
      return;
    }

    if (method === "GET" && apiPath === "/games") {
      json(res, 200, { total: games.length, games });
      return;
    }

    const categoryMatch = apiPath.match(/^\/games\/([^/]+)$/);
    if (method === "GET" && categoryMatch) {
      const category = getCategoryById(categoryMatch[1]);
      if (!category) {
        notFound(res, "Category not found");
        return;
      }
      const filtered = games.filter((game) => game.subject === category.id);
      json(res, 200, { category, total: filtered.length, games: filtered });
      return;
    }

    const gameMatch = apiPath.match(/^\/game\/([^/]+)$/);
    if (method === "GET" && gameMatch) {
      const game = findGame(gameMatch[1]);
      if (!game) {
        const sourcePackage = sourcePackages.find((item) => item.id === gameMatch[1]);
        if (!sourcePackage) {
          notFound(res, "Game not found");
          return;
        }
        const category = getCategoryById(sourcePackage.subject);
        json(res, 200, {
          id: sourcePackage.id,
          name: `${sourcePackage.name} Source Package`,
          description: `Complete ${sourcePackage.categoryName} source archive from the local ${category.folder} folder.`,
          subject: sourcePackage.subject,
          status: "source-package",
          sourceArchive: sourcePackage.downloadUrl,
          sourceSize: sourcePackage.sizeLabel,
          categoryName: sourcePackage.categoryName,
          apiEndpoint: `/api/game/${sourcePackage.id}`
        });
        return;
      }
      json(res, 200, {
        ...game,
        questionsEndpoint: `/api/questions?gameId=${game.id}`,
        leaderboardEndpoint: `/api/leaderboard?gameId=${game.id}`,
        scoreEndpoint: "/api/score",
        progressEndpoint: "/api/progress",
        analyticsEndpoint: "/api/analytics"
      });
      return;
    }

    if (method === "GET" && apiPath === "/questions") {
      const gameId = url.searchParams.get("gameId") || "math-snowballs-100";
      const bankId = gameId.includes("syllable-bats")
        ? "english-syllable-bats"
        : gameId.includes("snowballs")
          ? "math-snowballs-100"
          : gameId;
      const questions = questionBank[bankId] || [];
      json(res, 200, { gameId, questions });
      return;
    }

    if (method === "POST" && apiPath === "/score") {
      const body = await readRequestBody(req);
      const game = findGame(body.gameId);
      if (!game) {
        json(res, 400, { error: "gameId is required and must match an existing game." });
        return;
      }
      const score = {
        id: crypto.randomUUID(),
        gameId: body.gameId,
        playerId: body.playerId || "demo-student",
        playerName: body.playerName || "Demo Student",
        score: Number(body.score || 0),
        maxScore: Number(body.maxScore || 100),
        createdAt: new Date().toISOString()
      };
      scores.push(score);
      const rank = scores
        .filter((item) => item.gameId === score.gameId)
        .sort((a, b) => b.score - a.score)
        .findIndex((item) => item.id === score.id) + 1;
      json(res, 201, { saved: true, rank, score });
      return;
    }

    if (method === "POST" && apiPath === "/progress") {
      const body = await readRequestBody(req);
      const event = {
        id: crypto.randomUUID(),
        gameId: body.gameId || "math-hello-friend-snowballs-3d",
        playerId: body.playerId || "demo-student",
        percent: Math.max(0, Math.min(100, Number(body.percent || 0))),
        completed: Boolean(body.completed),
        metadata: body.metadata || {},
        createdAt: new Date().toISOString()
      };
      progressEvents.push(event);
      json(res, 201, { saved: true, progress: event });
      return;
    }

    if (method === "GET" && apiPath === "/leaderboard") {
      const gameId = url.searchParams.get("gameId");
      const ranked = scores
        .filter((score) => !gameId || score.gameId === gameId)
        .sort((a, b) => b.score - a.score)
        .slice(0, 20)
        .map((score, index) => ({ rank: index + 1, ...score }));
      json(res, 200, { gameId: gameId || "all", leaderboard: ranked });
      return;
    }

    if (method === "POST" && apiPath === "/leaderboard") {
      req.url = "/api/score";
      await handleApi(req, res, new URL(req.url, `http://${req.headers.host}`));
      return;
    }

    if (method === "POST" && apiPath === "/login") {
      const body = await readRequestBody(req);
      const email = body.email || "demo@school.example";
      json(res, 200, {
        token: makeToken(email),
        tokenType: "Bearer",
        customer: {
          id: "cus_demo_school",
          name: "Demo School",
          email,
          plan: "professional"
        }
      });
      return;
    }

    if (method === "POST" && apiPath === "/verify") {
      const body = await readRequestBody(req);
      json(res, 200, verifyKeyOrToken(req, body.apiKey || body.token));
      return;
    }

    if (method === "POST" && apiPath === "/checkout") {
      const body = await readRequestBody(req);
      const monthlyPlan = pricingPlans.find((plan) => plan.id === "monthly-api") || pricingPlans[0];
      const plan = pricingPlans.find((item) => item.id === body.planId) || monthlyPlan;
      const email = String(body.email || "").trim().toLowerCase();
      const name = String(body.name || "").trim() || "New API Customer";
      if (!email || !email.includes("@")) {
        json(res, 400, { error: "A valid buyer email is required." });
        return;
      }
      if (typeof plan.price !== "number") {
        json(res, 400, { error: "This plan needs a custom quote before checkout." });
        return;
      }

      let buyer = buyers.find((item) => item.email.toLowerCase() === email);
      let created = false;
      if (!buyer) {
        const keys = makeLiveKeys(email);
        const purchasedAt = new Date();
        buyer = {
          id: makeBuyerId(email),
          name,
          email,
          planId: plan.id,
          planName: plan.name,
          price: plan.price,
          currency: "USD",
          interval: "month",
          status: "active",
          apiKey: keys.apiKey,
          secretKey: keys.secretKey,
          purchasedAt: purchasedAt.toISOString(),
          nextBillingAt: nextMonthDate(purchasedAt),
          allowedDomains: body.domain ? [String(body.domain).trim()] : ["localhost"]
        };
        buyers.unshift(buyer);
        created = true;
      } else {
        buyer.name = name;
        buyer.planId = plan.id;
        buyer.planName = plan.name;
        buyer.price = plan.price;
        buyer.status = "active";
      }

      json(res, created ? 201 : 200, {
        purchased: true,
        checkoutMode: "demo",
        message: "$20/month API subscription is active in this local demo.",
        buyer: publicBuyer(buyer),
        apiKeys: {
          publicKey: buyer.apiKey,
          secretKey: buyer.secretKey
        }
      });
      return;
    }

    if (method === "GET" && apiPath === "/keys") {
      json(res, 200, { keys: makeDemoKeys(), revoked: [...revokedKeys] });
      return;
    }

    if (method === "POST" && apiPath === "/keys/regenerate") {
      keyVersion += 1;
      json(res, 201, { regenerated: true, keys: makeDemoKeys() });
      return;
    }

    if (method === "POST" && apiPath === "/keys/revoke") {
      const body = await readRequestBody(req);
      if (!body.key) {
        json(res, 400, { error: "key is required." });
        return;
      }
      revokedKeys.add(body.key);
      json(res, 200, { revoked: true, key: body.key });
      return;
    }

    if (method === "POST" && apiPath === "/certificate") {
      const body = await readRequestBody(req);
      const certificate = {
        id: `cert_${crypto.randomBytes(6).toString("hex")}`,
        gameId: body.gameId || "math-hello-friend-snowballs-3d",
        studentName: body.studentName || "Demo Student",
        score: Number(body.score || 100),
        issuedAt: new Date().toISOString(),
        verifyUrl: "/api/verify"
      };
      certificates.push(certificate);
      json(res, 201, { created: true, certificate });
      return;
    }

    if (method === "GET" && apiPath === "/analytics") {
      json(res, 200, analyticsSnapshot());
      return;
    }

    if (method === "POST" && apiPath === "/analytics") {
      const body = await readRequestBody(req);
      const event = {
        id: crypto.randomUUID(),
        event: body.event || "custom",
        gameId: body.gameId || null,
        customerId: body.customerId || "cus_demo_school",
        metadata: body.metadata || {},
        createdAt: new Date().toISOString()
      };
      customAnalytics.push(event);
      json(res, 201, { recorded: true, event });
      return;
    }

    if (method === "GET" && apiPath === "/docs") {
      json(res, 200, {
        title: "Educational Games API",
        version: "v1",
        baseUrl: "/api",
        authentication: ["API Key", "Bearer Token", "JWT", "OAuth-ready"],
        rateLimits: pricingPlans.map((plan) => ({ plan: plan.name, limit: plan.rateLimit })),
        endpoints: endpointDocs,
        sdks: sdkExamples,
        errors: [
          { code: 400, message: "Validation error" },
          { code: 401, message: "Missing or invalid API key" },
          { code: 404, message: "Resource not found" },
          { code: 429, message: "Rate limit exceeded" }
        ],
        changelog: [
          { version: "v1.0.0", date: "2026-07-16", notes: "Initial Math and English API marketplace build." }
        ]
      });
      return;
    }

    notFound(res, "API route not found");
  } catch (error) {
    json(res, 500, { error: error.message || "Server error" });
  }
}

function requestHandler(req, res) {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;

  if (pathname.startsWith("/api")) {
    handleApi(req, res, url);
    return;
  }

  if (pathname.startsWith("/source/")) {
    serveSource(req, res, pathname);
    return;
  }

  if (pathname.startsWith("/embed/") && !path.extname(pathname)) {
    serveStatic(res, `${pathname}.html`);
    return;
  }

  if (pathname.startsWith("/play/") && !path.extname(pathname)) {
    serveStatic(res, "/play.html");
    return;
  }

  if (pathname.startsWith("/games/")) {
    serveGameRoute(res, pathname);
    return;
  }

  serveStatic(res, pathname);
}

// Vercel serverless export
module.exports = requestHandler;

// Local dev: start the server when run directly
if (require.main === module) {
  const server = http.createServer(requestHandler);
  server.listen(PORT, () => {
    console.log(`Educational Games API Platform running at http://localhost:${PORT}`);
  });
}
