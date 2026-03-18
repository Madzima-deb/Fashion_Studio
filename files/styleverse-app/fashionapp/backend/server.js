/**
 * StyleVerse Backend — Node.js / Express (Mock AI)
 * -------------------------------------------------
 * Fixed version:
 * - Mock AI Stylist that actually returns useful responses
 * - Proper CORS + JSON headers
 * - WebSocket trend broadcasts
 * - Auth, uploads, looks
 */

require("dotenv").config();
const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || "styleverse_secret_change_in_prod";

// ── In-memory stores ────────────────────────────────
const users = [];
const looks = [];

// ── Middleware ──────────────────────────────────────
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json());
app.use(express.static(path.join(__dirname, "../frontend")));

// ── File upload config ──────────────────────────────
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = "./uploads";
      if (!fs.existsSync(dir)) fs.mkdirSync(dir);
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      cb(
        null,
        `${Date.now()}-${file.originalname.replace(/[^a-z0-9.]/gi, "_")}`,
      );
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    cb(null, allowed.includes(file.mimetype));
  },
});
app.use("/uploads", express.static("./uploads"));

// ── Auth Middleware ──────────────────────────────────
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Unauthorized" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

// ── AUTH ROUTES ─────────────────────────────────────

app.post("/api/auth/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ error: "All fields required" });
  if (password.length < 8)
    return res
      .status(400)
      .json({ error: "Password must be at least 8 characters" });
  if (users.find((u) => u.email === email))
    return res.status(409).json({ error: "Email already registered" });

  const passwordHash = await bcrypt.hash(password, 12);
  const user = {
    id: Date.now().toString(),
    name,
    email,
    passwordHash,
    createdAt: new Date(),
  };
  users.push(user);

  const token = jwt.sign({ id: user.id, name, email }, JWT_SECRET, {
    expiresIn: "7d",
  });
  res.json({ token, user: { id: user.id, name, email } });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const user = users.find((u) => u.email === email);
  if (!user) return res.status(401).json({ error: "Invalid credentials" });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: "Invalid credentials" });

  const token = jwt.sign({ id: user.id, name: user.name, email }, JWT_SECRET, {
    expiresIn: "7d",
  });
  res.json({ token, user: { id: user.id, name: user.name, email } });
});

// ── FASHION / LOOKS ROUTES ──────────────────────────

app.post("/api/looks", authMiddleware, (req, res) => {
  const { clothing, color, gender } = req.body;
  const look = {
    id: Date.now().toString(),
    userId: req.user.id,
    clothing,
    color,
    gender,
    createdAt: new Date(),
  };
  looks.push(look);
  res.json({ look });
});

app.get("/api/looks", authMiddleware, (req, res) => {
  const userLooks = looks.filter((l) => l.userId === req.user.id);
  res.json({ looks: userLooks });
});

app.delete("/api/looks/:id", authMiddleware, (req, res) => {
  const idx = looks.findIndex(
    (l) => l.id === req.params.id && l.userId === req.user.id,
  );
  if (idx === -1) return res.status(404).json({ error: "Look not found" });
  looks.splice(idx, 1);
  res.json({ success: true });
});

// ── PHOTO UPLOAD ───────────────────────────────────

app.post("/api/upload", authMiddleware, upload.single("photo"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  res.json({ url: `/uploads/${req.file.filename}` });
});

// ── MOCK AI STYLIST ────────────────────────────────
// Returns a rich, context-aware mock suggestion based on keywords in the prompt

const AI_SUGGESTIONS = {
  casual: {
    outfit: "Relaxed-fit jeans + white oversized top + clean white sneakers",
    colors: ["#f0f0e8", "#5b8fc4", "#c8a96e"],
    tips: "Keep accessories minimal — a simple gold chain or stud earrings work best. Tuck in the front of your top for an effortless half-tuck look.",
    occasion: "Weekend errands, brunch with friends, casual shopping trips",
  },
  formal: {
    outfit: "Tailored trousers + fitted jacket + classic loafers",
    colors: ["#3d4f5c", "#c8a96e", "#f0f0e8"],
    tips: "Opt for monochrome tones in navy or charcoal for maximum authority. A pocket square or subtle lapel pin elevates the look instantly.",
    occasion: "Business meetings, formal dinners, presentations",
  },
  summer: {
    outfit: "Flowy skirt + light linen top + strappy sandals",
    colors: ["#d4768a", "#e8d5a3", "#7a9e8e"],
    tips: "Choose breathable fabrics like linen or cotton. A wide-brim hat adds both style and sun protection. Layer a lightweight kimono for evenings.",
    occasion: "Beach outings, summer festivals, outdoor dining",
  },
  wedding: {
    outfit: "Elegant midi dress + block heels + statement earrings",
    colors: ["#d4768a", "#c8a96e", "#7b5ea7"],
    tips: "Avoid white, cream, or ivory as a guest. Rich jewel tones or soft pastels photograph beautifully. Bring a clutch — pockets are rare at weddings!",
    occasion: "Wedding guest, engagement parties, formal celebrations",
  },
  sporty: {
    outfit: "Slim-fit shorts + hoodie + clean trainers",
    colors: ["#5b8fc4", "#3d4f5c", "#7a9e8e"],
    tips: "Go for moisture-wicking fabrics in darker tones to stay practical and stylish. Matching your hoodie and shorts creates a sleek athletic set look.",
    occasion: "Gym sessions, morning runs, casual sporty outings",
  },
  streetwear: {
    outfit: "Cargo trousers + graphic hoodie + chunky sneakers",
    colors: ["#2c2c2c", "#c8a96e", "#b5404f"],
    tips: "Oversized fits are key — size up on the hoodie. Layer a longline tee underneath for depth. Bold colourway on the sneakers ties it all together.",
    occasion: "Street style shoots, concerts, urban exploring",
  },
  default: {
    outfit: "High-waist jeans + tucked-in top + ankle boots",
    colors: ["#c8a96e", "#3d4f5c", "#d4768a"],
    tips: "This classic combination works for almost any occasion. The key is in fit — ensure the jeans sit at your natural waist for the most flattering silhouette.",
    occasion: "Versatile — day to evening, casual to smart-casual",
  },
};

function getMockSuggestion(prompt) {
  const p = prompt.toLowerCase();
  let key = "default";
  if (p.includes("casual") || p.includes("relaxed") || p.includes("easy"))
    key = "casual";
  else if (
    p.includes("formal") ||
    p.includes("business") ||
    p.includes("office") ||
    p.includes("suit")
  )
    key = "formal";
  else if (
    p.includes("summer") ||
    p.includes("beach") ||
    p.includes("hot") ||
    p.includes("floral")
  )
    key = "summer";
  else if (
    p.includes("wedding") ||
    p.includes("party") ||
    p.includes("event") ||
    p.includes("gala")
  )
    key = "wedding";
  else if (
    p.includes("sport") ||
    p.includes("gym") ||
    p.includes("workout") ||
    p.includes("run")
  )
    key = "sporty";
  else if (
    p.includes("street") ||
    p.includes("hype") ||
    p.includes("urban") ||
    p.includes("cargo")
  )
    key = "streetwear";

  const s = AI_SUGGESTIONS[key];
  const hexDisplay = s.colors
    .map(
      (h) =>
        `<span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${h};border:1px solid rgba(255,255,255,0.3);margin-right:3px"></span>${h}`,
    )
    .join("  ");

  return `✦ Recommended Outfit\n${s.outfit}\n\n🎨 Colour Palette\n${s.colors.join("  •  ")}\n\n💡 Style Tips\n${s.tips}\n\n📅 Best For\n${s.occasion}`;
}

app.post("/api/style", authMiddleware, (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ error: "Prompt required" });

  // Simulate a small delay so it feels like it's "thinking"
  setTimeout(() => {
    res.json({ suggestion: getMockSuggestion(prompt) });
  }, 800);
});

// ── TRENDS ─────────────────────────────────────────

const TRENDS = [
  {
    id: "1",
    tag: "Streetwear",
    title: "Oversized Silhouettes",
    desc: "Boxy jackets and wide-leg trousers dominate this season's street scene.",
    emoji: "🧣",
    hot: true,
  },
  {
    id: "2",
    tag: "Minimalist",
    title: "Quiet Luxury Palette",
    desc: "Neutral tones, fine fabrics, and understated elegance define the aesthetic.",
    emoji: "🤍",
    hot: false,
  },
  {
    id: "3",
    tag: "Colour",
    title: "Electric Coral & Sage",
    desc: "Bold coral paired with muted sage is the colour duo of the moment.",
    emoji: "🌿",
    hot: true,
  },
  {
    id: "4",
    tag: "Footwear",
    title: "Chunky Platform Boots",
    desc: "Platform soles are back — ankle boots with exaggerated soles lead the way.",
    emoji: "👢",
    hot: false,
  },
  {
    id: "5",
    tag: "Accessories",
    title: "Statement Belts",
    desc: "Wide leather belts with bold hardware are cinching every silhouette this season.",
    emoji: "👜",
    hot: true,
  },
  {
    id: "6",
    tag: "Sustainable",
    title: "Upcycled Denim",
    desc: "Patchwork and upcycled denim pieces are gaining major traction in eco-fashion circles.",
    emoji: "♻️",
    hot: false,
  },
  {
    id: "7",
    tag: "Headwear",
    title: "Bucket Hats Return",
    desc: "The 90s bucket hat is back in full force — expect bold prints and bucket styles everywhere.",
    emoji: "🧢",
    hot: true,
  },
  {
    id: "8",
    tag: "Layering",
    title: "Sheer Over Solid",
    desc: "Translucent layers over solid-colour bodysuits create effortless depth and intrigue.",
    emoji: "✨",
    hot: false,
  },
];

app.get("/api/trends", (req, res) =>
  res.json({ trends: TRENDS, updatedAt: new Date() }),
);

// ── WEBSOCKET LIVE TREND BROADCAST ───────────────────

wss.on("connection", (ws) => {
  console.log("[WS] Client connected");
  ws.send(JSON.stringify({ type: "trends", data: TRENDS }));
  ws.on("close", () => console.log("[WS] Client disconnected"));
});

setInterval(() => {
  const randomTrend = TRENDS[Math.floor(Math.random() * TRENDS.length)];
  randomTrend.hot = !randomTrend.hot;
  randomTrend.updatedAt = new Date();
  const message = JSON.stringify({
    type: "trend_update",
    data: randomTrend,
    timestamp: new Date(),
  });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) client.send(message);
  });
  console.log(`[WS] Broadcast: trend update for "${randomTrend.title}"`);
}, 15000);

// ── HEALTH CHECK ───────────────────────────────────

app.get("/api/health", (req, res) =>
  res.json({ status: "ok", timestamp: new Date() }),
);

// ── SPA FALLBACK ───────────────────────────────────
// Must be last — catches all non-API routes
app.get("*", (req, res) =>
  res.sendFile(path.join(__dirname, "../frontend/index.html")),
);

// ── START SERVER ───────────────────────────────────

server.listen(PORT, () =>
  console.log(`
╔══════════════════════════════════════╗
║   StyleVerse Server running          ║
║   http://localhost:${PORT}               ║
║   WebSocket: ws://localhost:${PORT}      ║
╚══════════════════════════════════════╝
`),
);
