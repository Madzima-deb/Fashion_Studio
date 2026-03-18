# StyleVerse — AI Fashion Studio 👗✨

A full-stack 2D web application for virtual fashion try-on, wedding decor exploration, resort discovery, and live trend updates.

---

## 🗂 Project Structure

```
fashionapp/
├── frontend/
│   └── index.html          # Complete single-page app (HTML + CSS + JS)
├── backend/
│   ├── server.js           # Node.js/Express API + WebSocket server
│   ├── package.json
│   ├── .env.example        # Copy to .env and fill in values
│   └── uploads/            # Auto-created for user photo uploads
└── README.md
```

---

## ✨ Features

| Feature | Description |
|---|---|
| **Auth** | Email/password register + login with JWT |
| **Fashion Studio** | 2D SVG dummy model (male/female), 9 clothing types, colour picker |
| **AI Stylist** | Powered by Claude (Anthropic API) — describe outfits, get AI advice |
| **Photo Upload** | Upload your own photo for personalised context |
| **Live Trends** | WebSocket-powered real-time trending fashion ticker |
| **Wedding Decors** | 6 curated wedding themes with venue locations |
| **Resort Explorer** | 6 South African resort previews with amenity tags |
| **Responsive UI** | Works on desktop, tablet, and mobile |

---

## 🚀 Quick Start (Local)

### Option A — Frontend Only (zero install)
Simply open `frontend/index.html` in any modern browser. The AI Stylist uses the Anthropic API directly from the browser.

### Option B — Full Stack

```bash
# 1. Clone / unzip the project
cd fashionapp/backend

# 2. Install dependencies
npm install

# 3. Set up environment
cp .env.example .env
# Edit .env with your JWT_SECRET and ANTHROPIC_API_KEY

# 4. Start server
npm start
# → Open http://localhost:3001
```

---

## ☁️ Cloud Deployment (No Heavy Local Setup)

### 🟢 Render.com (Recommended — Free Tier)

1. Push your code to GitHub
2. Go to [render.com](https://render.com) → New → Web Service
3. Connect your repo, set:
   - **Build Command:** `cd backend && npm install`
   - **Start Command:** `cd backend && node server.js`
4. Add Environment Variables in Render dashboard:
   - `JWT_SECRET` → a long random string
   - `ANTHROPIC_API_KEY` → your key from console.anthropic.com
5. Deploy → your app is live at `https://your-app.onrender.com`

### 🔵 Railway.app

```bash
npm install -g @railway/cli
railway login
railway init
railway add
railway up
# Set env vars in the Railway dashboard
```

### 🟣 Fly.io

```bash
npm install -g flyctl
flyctl launch
flyctl secrets set JWT_SECRET=yourkey ANTHROPIC_API_KEY=yourkey
flyctl deploy
```

### 🟡 Vercel (Frontend) + Render (Backend)

1. Deploy `frontend/` to Vercel (drag & drop or CLI)
2. Deploy `backend/` to Render as a Web Service
3. Update `BACKEND_URL` in frontend JS to point to your Render URL

---

## 🔌 API Reference

### Auth
| Method | Endpoint | Body | Response |
|---|---|---|---|
| POST | `/api/auth/register` | `{name, email, password}` | `{token, user}` |
| POST | `/api/auth/login` | `{email, password}` | `{token, user}` |

### Fashion
| Method | Endpoint | Auth | Body | Response |
|---|---|---|---|---|
| POST | `/api/upload` | ✅ | `multipart/form-data photo` | `{url}` |
| POST | `/api/style` | ✅ | `{prompt}` | `{suggestion}` |
| POST | `/api/looks` | ✅ | `{clothing, color, gender}` | `{look}` |
| GET | `/api/looks` | ✅ | — | `{looks[]}` |
| DELETE | `/api/looks/:id` | ✅ | — | `{success}` |

### Trends
| Method | Endpoint | Response |
|---|---|---|
| GET | `/api/trends` | `{trends[], updatedAt}` |

### WebSocket
Connect to `ws://your-domain.com` to receive:
- `{type:"trends", data:[...]}` — on connect
- `{type:"trend_update", data:{...}}` — every 15 seconds

---

## 🔧 Upgrading for Production

### Database — MongoDB Atlas (Free)
```js
// Replace in-memory arrays in server.js with:
const mongoose = require('mongoose');
mongoose.connect(process.env.MONGODB_URI);
```

### File Storage — Cloudinary (Free Tier)
```js
const cloudinary = require('cloudinary').v2;
// Upload to Cloudinary instead of local disk
```

### WebSocket — Socket.io (more robust)
```bash
npm install socket.io
```

---

## 🎨 Customisation

### Adding Clothing Items
In `frontend/index.html`, add to `CLOTHING_ITEMS`:
```js
{ id:'coat', label:'Coat', emoji:'🧥' }
```
Then add a case in `buildClothingPath()` with your SVG paths.

### Adding Resorts / Weddings
Extend the `RESORTS` and `WEDDINGS` arrays in the frontend JS with your own data.

### Custom Colour Palettes
Edit the `COLORS` array:
```js
const COLORS = ['#your-brand-color', ...];
```

---

## 📦 Dependencies

### Backend
- `express` — HTTP server
- `ws` — WebSocket server
- `bcryptjs` — password hashing
- `jsonwebtoken` — JWT auth
- `multer` — file uploads
- `cors` — cross-origin requests
- `dotenv` — environment variables

### Frontend
- Pure HTML/CSS/JS — **zero framework dependencies**
- Google Fonts (Playfair Display + DM Sans)
- Anthropic API (direct browser calls or via backend proxy)

---

## 🔐 Security Notes

- In production, set `ANTHROPIC_API_KEY` only in backend `.env` — never expose it in frontend code
- Use the `/api/style` backend proxy instead of direct browser API calls
- Use HTTPS (all cloud platforms provide this automatically)
- Rotate `JWT_SECRET` periodically

---

## 📄 Licence
MIT — free to use, modify and deploy.
