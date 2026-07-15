const categories = [
  {
    id: "math",
    folder: "math",
    name: "Mathematics",
    shortName: "Math",
    accent: "#0f8b8d",
    apiPath: "/api/games/math",
    description: "Counting, operations, fractions, geometry, time, money, measurement, statistics, probability, patterns, and logic games.",
    topics: [
      "Addition",
      "Subtraction",
      "Multiplication",
      "Division",
      "Fractions",
      "Decimals",
      "Algebra",
      "Geometry",
      "Time",
      "Money",
      "Measurements",
      "Statistics",
      "Probability",
      "Patterns",
      "Logic puzzles"
    ],
    thumbnail: "/source/math/Hello-Friend/Hello-Friend/attached_assets/image_1784058678823.png"
  },
  {
    id: "english",
    folder: "eng",
    name: "English",
    shortName: "English",
    accent: "#e4572e",
    apiPath: "/api/games/english",
    description: "Alphabet, phonics, reading, grammar, vocabulary, spelling, sentence building, comprehension, pronunciation, and story games.",
    topics: [
      "Alphabet",
      "Phonics",
      "Reading",
      "Grammar",
      "Vocabulary",
      "Sentence Building",
      "Spelling",
      "Synonyms",
      "Antonyms",
      "Idioms",
      "Comprehension",
      "Story Builder",
      "Listening",
      "Pronunciation"
    ],
    thumbnail: "/source/eng/Hello-Bot/Hello-Bot/v/frames/frame_060.jpg"
  }
];

const baseGames = [
  {
    id: "math-snowballs-100",
    name: "100 Snowballs",
    description: "A playful counting and number-sense game based on the local Math source project.",
    subject: "math",
    grade: "K-2",
    difficulty: "Beginner",
    topic: "Counting",
    engine: "React Three Fiber, WebGL, HTML5",
    version: "1.0.0",
    status: "playable",
    thumbnail: "/source/math/Hello-Friend/Hello-Friend/attached_assets/image_1784058678823.png",
    banner: "/source/math/Hello-Friend/Hello-Friend/attached_assets/image_1784058678823.png",
    screenshots: [
      "/source/math/Hello-Friend/Hello-Friend/attached_assets/image_1784058678823.png",
      "/source/math/Hello-Friend/Hello-Friend/attached_assets/image_1784058292891.png"
    ],
    demo: "/embed/math-snowballs-100",
    apiEndpoint: "/api/game/math-snowballs-100",
    documentation: "/api/docs#math-snowballs-100",
    sourceFolder: "/source/math/Hello-Friend/Hello-Friend/artifacts/snowballs-3d/",
    sourceArchive: "/source/math/Hello-Friend.zip",
    sdkExamples: ["JavaScript", "React", "iframe", "Web Component"],
    embed: {
      iframe: "<iframe src=\"https://your-domain.com/embed/math-snowballs-100\" width=\"960\" height=\"540\" allowfullscreen></iframe>",
      javascript: "<div id=\"game\"></div><script src=\"https://your-domain.com/sdk/edugames.js\" data-game=\"math-snowballs-100\"></script>",
      react: "<EduGame gameId=\"math-snowballs-100\" apiKey=\"YOUR_PUBLIC_KEY\" />"
    }
  },
  {
    id: "english-syllable-bats",
    name: "Syllable Bats",
    description: "An English phonics game based on the local syllable matching source project.",
    subject: "english",
    grade: "Reception-2",
    difficulty: "Beginner",
    topic: "Phonics",
    engine: "React, Framer Motion, HTML5",
    version: "1.0.0",
    status: "playable",
    thumbnail: "/source/eng/Hello-Bot/Hello-Bot/v/frames/frame_060.jpg",
    banner: "/source/eng/Hello-Bot/Hello-Bot/v/frames/frame_060.jpg",
    screenshots: [
      "/source/eng/Hello-Bot/Hello-Bot/v/frames/frame_060.jpg",
      "/source/eng/Hello-Bot/Hello-Bot/v/frames/frame_090.jpg"
    ],
    demo: "/embed/english-syllable-bats",
    apiEndpoint: "/api/game/english-syllable-bats",
    documentation: "/api/docs#english-syllable-bats",
    sourceFolder: "/source/eng/Hello-Bot/Hello-Bot/artifacts/syllable-bats/",
    sourceArchive: "/source/eng/Hello-Bot.zip",
    sdkExamples: ["JavaScript", "React", "iframe", "Web Component"],
    embed: {
      iframe: "<iframe src=\"https://your-domain.com/embed/english-syllable-bats\" width=\"960\" height=\"540\" allowfullscreen></iframe>",
      javascript: "<div id=\"game\"></div><script src=\"https://your-domain.com/sdk/edugames.js\" data-game=\"english-syllable-bats\"></script>",
      react: "<EduGame gameId=\"english-syllable-bats\" apiKey=\"YOUR_PUBLIC_KEY\" />"
    }
  }
];

const questionBank = {
  "math-snowballs-100": [
    {
      id: "math-snowballs-100-q1",
      prompt: "Build a group of 10 snowballs.",
      answer: 10,
      type: "counting"
    },
    {
      id: "math-snowballs-100-q2",
      prompt: "Add 4 snowballs and 6 snowballs.",
      answer: 10,
      type: "addition"
    },
    {
      id: "math-snowballs-100-q3",
      prompt: "Move snowballs until the counter reaches 20.",
      answer: 20,
      type: "counting"
    }
  ],
  "english-syllable-bats": [
    {
      id: "english-syllable-bats-q1",
      prompt: "Which word has 2 syllables?",
      choices: ["swim", "hello", "reporter"],
      answer: "hello",
      type: "phonics"
    },
    {
      id: "english-syllable-bats-q2",
      prompt: "Which word has 3 syllables?",
      choices: ["fish", "monkey", "butterfly"],
      answer: "butterfly",
      type: "phonics"
    },
    {
      id: "english-syllable-bats-q3",
      prompt: "Which word has 1 syllable?",
      choices: ["bird", "rabbit", "dinosaur"],
      answer: "bird",
      type: "phonics"
    }
  ]
};

const pricingPlans = [
  {
    id: "monthly-api",
    name: "Monthly API",
    monthlyRequests: 20000,
    price: 20,
    rateLimit: "120 requests/minute",
    keys: ["Public", "Sandbox", "Production"],
    support: "Email"
  },
  {
    id: "professional",
    name: "Professional",
    monthlyRequests: 100000,
    price: 79,
    rateLimit: "600 requests/minute",
    keys: ["Public", "Secret", "Sandbox", "Production"],
    support: "Priority"
  },
  {
    id: "business",
    name: "Business",
    monthlyRequests: 1000000,
    price: 249,
    rateLimit: "3,000 requests/minute",
    keys: ["Public", "Secret", "Sandbox", "Production"],
    support: "Dedicated"
  },
  {
    id: "enterprise",
    name: "Enterprise",
    monthlyRequests: "Unlimited",
    price: "Custom",
    rateLimit: "Custom",
    keys: ["Public", "Secret", "Sandbox", "Production", "White-label"],
    support: "SLA"
  }
];

const endpointDocs = [
  { method: "GET", path: "/api/games", description: "Return all playable games with API metadata and embed URLs." },
  { method: "GET", path: "/api/games/math", description: "Return the playable Math game catalog." },
  { method: "GET", path: "/api/games/english", description: "Return the playable English game catalog." },
  { method: "GET", path: "/api/game/{id}", description: "Return full metadata, embed snippets, and documentation for one game." },
  { method: "GET", path: "/api/questions?gameId={id}", description: "Return game questions for runtime use." },
  { method: "POST", path: "/api/score", description: "Save a score event." },
  { method: "POST", path: "/api/progress", description: "Save student progress." },
  { method: "GET", path: "/api/leaderboard?gameId={id}", description: "Return ranked scores." },
  { method: "POST", path: "/api/leaderboard", description: "Submit a leaderboard score." },
  { method: "POST", path: "/api/login", description: "Return a demo JWT-style token." },
  { method: "POST", path: "/api/verify", description: "Verify API key or bearer token." },
  { method: "POST", path: "/api/checkout", description: "Create a $20/month API subscription and issue API keys." },
  { method: "GET", path: "/api/admin/buyers", description: "Return buyers, billing status, and issued API keys for the admin panel." },
  { method: "POST", path: "/api/certificate", description: "Create a certificate record for a completed game." },
  { method: "GET", path: "/api/analytics", description: "Return usage, revenue, requests, success rate, and popular games." },
  { method: "POST", path: "/api/analytics", description: "Record a custom analytics event." }
];

const sdkExamples = {
  javascript: "const game = new EduGames({ apiKey: 'YOUR_PUBLIC_KEY' });\ngame.load({ gameId: 'math-hello-friend-snowballs-3d', container: '#game' });",
  react: "import { EduGame } from '@edugames/react';\n<EduGame apiKey=\"YOUR_PUBLIC_KEY\" gameId=\"english-hello-bot-syllable-bats\" />;",
  node: "const client = new EduGamesClient({ secretKey: process.env.EDUGAMES_SECRET_KEY });\nawait client.scores.create({ gameId, playerId, score });",
  python: "client = EduGames(secret_key=os.environ['EDUGAMES_SECRET_KEY'])\nclient.progress.create(game_id=game_id, player_id=student_id, percent=100)"
};

module.exports = {
  categories,
  baseGames,
  questionBank,
  pricingPlans,
  endpointDocs,
  sdkExamples
};
