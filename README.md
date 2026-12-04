# DigiCloset

**Your AI stylist, built around the clothes you already own.**

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-24.12%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5-black?logo=express)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Firebase Auth](https://img.shields.io/badge/Auth-Firebase-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Groq](https://img.shields.io/badge/AI-Groq-F55036)](https://console.groq.com/)
[![License: ISC](https://img.shields.io/badge/License-ISC-yellow.svg)](https://opensource.org/licenses/ISC)

**Deployment links** · [Web app](https://digi-closet-iota.vercel.app) · [API health](https://digi-closet-1.onrender.com/api/health)

DigiCloset turns your wardrobe into a digital closet. Add photos of your clothes to plan outfits, get feedback on your looks, try on new pieces virtually and shop for gaps in your wardrobe. Explore fashion trends by language edition, compare style across places and browse tips for your local weather.

---

## Contents

- [The problem](#the-problem)
- [Features](#features)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Deployment](#deployment)
- [Project layout](#project-layout)
- [Troubleshooting](#troubleshooting)
- [Security and privacy](#security-and-privacy)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## The problem

Many people have a full wardrobe and still feel they have nothing to wear. Clothes get forgotten at the back of the closet, colours that don't suit them get bought, and online orders get returned because they looked different in person.

Most fashion apps don't help: they ignore what you already own and push new purchases. DigiCloset starts from **your real wardrobe**, your style profile, your colouring and the weather where you are.

---

## Features

### Your wardrobe
- **My Wardrobe**: upload a photo and AI fills in the category, colour, pattern and style for you.
- **Wardrobe Insights**: what you wear most, what you never wear and where the gaps are.
- **Saved Looks**: outfits, try-ons and products you liked, all in one place.
- **Overview dashboard**: today's weather, quick outfit ideas and style shortcuts.

### AI Studio
- **Outfit Generator**: complete outfits picked from your own clothes for any occasion.
- **Virtual Try-On**: see yourself in clothes from your wardrobe, or upload up to 5 photos of new clothes. Each look gets a rating for look, colour and matching, with a tip.
- **Style Makeover**: get a new style suggestion and see it on you, with matching products to buy.
- **Fashion Critic**: upload an outfit photo for a score, markers on the photo showing what works and what to fix, a head-to-toe check (skin tone, colour, fit, footwear, accessories, grooming, pose, setting) and "try instead" alternatives.
- **Colour Palette** — Analyse a face photo and an optional wrist photo for skin tone, undertone, colour recommendations, metals and colour combinations. If the AI response is incomplete, the app retries once and explains when it still cannot generate a complete palette. Edit the results or create a palette manually, then save it to your profile.
- **AI Stylist chat**: ask anything about fashion. It knows your wardrobe, profile, saved outfits and the weather.

### Discover and plan
- **Weather Looks**: outfit ideas for today's forecast.
- **Budget Planner**: a shopping list that fills real wardrobe gaps within your budget.
- **Outfit Calendar**: plan outfits by date and track what you've worn.

### Finds
- **Location Finds** — Find clothing stores and boutiques within 5 km, filter by speciality, shortlist shops and get walking or driving directions. With Google Places configured, listings can include ratings, photos and open-now status. OpenStreetMap provides fallback listings.
- **Clothes Finder**: describe what you want in plain words and get real products from **Myntra, AJIO, Amazon, Flipkart and Nykaa Fashion**.
- **Reverse Fashion Search**: upload a photo or paste an image link. Each clothing piece and accessory in it is detected, and similar products are found in shops across the web (Google Shopping through SerpApi, so it needs `PRODUCT_SEARCH_API_KEY`). Every find shows a match score, its price and a link to the shop's own product page, and **Build Your Look** puts the outfit together within a budget.

### Trends & Tips

- **Fashion Trends** — Explore monthly Wikipedia pageviews for tracked fashion trends from 2016 onward. Compare years and language editions, see which trends are rising or cooling, and read related coverage from publisher feeds. Pageviews measure reader attention by Wikipedia language edition.
- **Fashion Standards** — Explore city and country style profiles on an interactive 3D globe. Compare two to four places side by side using fashion profiles and monthly temperature and rainfall charts.
- **Tips** — Browse skincare, grooming, fitness and other care guides, with weather-aware suggestions and local meal ideas for the selected location.

### Account
- Sign in with **email and password**, **Google** or **phone number (OTP)**.
- Guided onboarding to set up your style profile.
- Export your data or delete your account at any time from Settings.

---

## How it works

```mermaid
flowchart LR
  U[Browser<br/>React + Vite] -->|Firebase ID token| A[Express API]
  U -->|sign in| F[Firebase Auth]
  A --> DB[(MongoDB Atlas)]
  A --> C[Cloudinary or Firebase Storage<br/>image storage]
  A --> G[Groq or Gemini<br/>text and vision]
  A --> I[Image generation<br/>Gemini → Hugging Face → OpenRouter]
  A --> S[SerpApi<br/>product search]
  U --> W[Open-Meteo<br/>forecasts and historical weather]
  A --> W2[Open-Meteo<br/>forecasts]
  A --> O[Google Places or OpenStreetMap<br/>nearby stores]
  A --> T[Publisher feeds and Wikimedia<br/>trend data and images]
```

- **Text and photo reading** (chat, wardrobe tagging, Fashion Critic, Colour Palette, outfits, budget plans) runs on **Groq**. Text uses `openai/gpt-oss-120b` with `openai/gpt-oss-20b` as backup; anything with a photo uses the vision model `qwen/qwen3.8-27b`. Set `AI_PROVIDER=gemini` to use Google Gemini instead.
- **Image generation** for Virtual Try-On and Style Makeover follows the order in `IMAGE_GENERATION_PROVIDERS`. It skips unconfigured providers and falls back when a provider is unavailable, times out or runs out of quota. The default order is:
  1. **Gemini** image models (needs billing on the Google Cloud project)
  2. **Hugging Face Spaces** (free, daily GPU limit): IDM-VTON for single-garment try-on, FLUX.1 Kontext for everything else
  3. **OpenRouter** (paid credits) as the last fallback
- Models and Spaces that report zero quota are skipped for one hour by default. Set `AI_QUOTA_COOLDOWN_MS` to change the interval.
- **Trends & Tips** stores publisher articles, image cache entries and monthly Wikipedia pageview series in MongoDB. The API refreshes publisher feeds every six hours and checks fallback Wikimedia Commons photos and pageview series daily. A fresh database may show trend charts as loading while historical series are fetched.

---

## Tech stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React 19, Vite 8, React Router 7, Axios, Lucide React, custom CSS |
| **Maps and 3D** | Leaflet, React Leaflet, MapLibre GL JS, Three.js |
| **Backend** | Node.js, Express 5, Mongoose 9, Multer, fast-xml-parser |
| **Database** | MongoDB (Atlas in production) |
| **Authentication** | Firebase Web SDK 13, Firebase Admin SDK 14, Firebase Auth Emulator for local development |
| **AI (text and vision)** | Groq (default) or Google Gemini |
| **AI (images)** | Gemini, Hugging Face Spaces, OpenRouter |
| **Storage** | Cloudinary or Firebase Storage, with a local `backend/uploads/` fallback |
| **Shopping and location** | SerpApi Google Shopping, Open-Meteo, Google Places, OpenStreetMap (Overpass and Nominatim), Photon, OSRM |
| **Trends data** | Wikimedia Pageviews, Wikimedia Commons, publisher RSS and Atom feeds |
| **Hosting** | Vercel (frontend), Render (backend) |
| **Tooling** | Nodemon, Oxlint, Node test runner |

---

## Getting started

### Prerequisites

- **Node.js** 24.12 or newer for the full project. The backend alone requires Node.js 22.12 or newer.
- **MongoDB** running locally, or a MongoDB Atlas connection string
- **Java**, needed by the Firebase Auth Emulator
- **Firebase CLI**: `npm install -g firebase-tools`
- For AI text and vision, set a [Groq API key](https://console.groq.com/keys) or configure Gemini.

### 1. Clone and install

```bash
git clone https://github.com/iam-Jam24/Digi_Closet.git
cd Digi_Closet

(cd backend && npm ci)
(cd frontend && npm ci)
```

### 2. Set up environment files

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

The defaults use local MongoDB, the Firebase Auth Emulator and local image storage. Set `GROQ_API_KEY` in `backend/.env` to enable AI text and vision, or set `AI_PROVIDER=gemini` and provide `GEMINI_API_KEY`. Add the optional integration keys below for live shopping results or Google Places listings.

> **Never commit your `.env` files.** They are already in `.gitignore`.

### 3. Run the app

Open four terminal tabs:

```bash
# 1. Database (skip if MongoDB is already running or you use Atlas)
cd backend && npm run db:start

# 2. Local sign-in emulator
cd backend && npm run auth:start

# 3. API server (http://localhost:5001)
cd backend && npm run dev

# 4. Web app (http://localhost:5173)
cd frontend && npm run dev
```

Open **http://localhost:5173** and create an account. The Auth Emulator UI runs at **http://localhost:4000**. Check **http://localhost:5001/api/health** for the database connection and configuration reported for AI, image generation, product search and Location Finds.

---

## Environment variables

Every setting is explained in [`backend/.env.example`](backend/.env.example) and [`frontend/.env.example`](frontend/.env.example). The main ones:

| Variable | Needed for | Required? |
|----------|-----------|-----------|
| `MONGODB_URI` | Database | Yes |
| `GROQ_API_KEY` | All AI text and photo features | Yes (with `AI_PROVIDER=groq`) |
| `AI_PROVIDER` | `groq` (default) or `gemini` | No |
| `GEMINI_API_KEY` | Gemini text (if chosen) and Gemini image generation | Optional |
| `HF_TOKEN` | Higher Hugging Face ZeroGPU quota for try-on and makeover | Optional |
| `OPENROUTER_API_KEY` | Paid fallback for try-on and makeover images | Optional |
| `IMAGE_GENERATION_PROVIDERS` | Order of image providers, e.g. `gemini,huggingface,openrouter` | No |
| `PRODUCT_SEARCH_API_KEY` | Live Google Shopping listings via SerpApi, including Reverse Fashion Search | Optional |
| `GOOGLE_PLACES_API_KEY` | Google Places results in Location Finds | Optional |
| `TRENDS_REFRESH` | Set to `off` to disable scheduled trend refreshes | Optional |
| `TRENDS_USER_AGENT` | Identify your deployment when requesting publisher feeds and Wikimedia data | Optional |
| `CLOUDINARY_URL` or `FIREBASE_STORAGE_BUCKET` | Persistent image storage. Cloudinary takes precedence when both are set. | Production |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Firebase Admin in production | Production only |
| `CLIENT_URL` | Allowed frontend URL(s) for CORS | Production only |

For production, set `VITE_API_BASE_URL` to the backend URL ending in `/api`, fill in `VITE_FIREBASE_*`, and set `VITE_USE_FIREBASE_EMULATOR=false`. Leave the API base URL blank locally to use the Vite proxy. See [`frontend/.env.example`](frontend/.env.example) for optional map tile settings.

---

## Scripts

### Backend (`backend/`)

| Command | What it does |
|---------|--------------|
| `npm run dev` | Start the API with auto-reload |
| `npm start` | Start the API in production mode |
| `npm test` | Run the backend tests |
| `npm run db:start` / `db:stop` | Start or stop a local MongoDB |
| `npm run auth:start` | Start the Firebase Auth Emulator (accounts are kept between restarts) |
| `npm run auth:save` | Save the emulator's accounts right away |

### Frontend (`frontend/`)

| Command | What it does |
|---------|--------------|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview the production build |
| `npm run lint` | Lint the code with Oxlint |
| `node --test test/*.test.js` | Run the frontend tests |

---

## Deployment

| Part | Host | Notes |
|------|------|-------|
| Frontend | **Vercel** | Root directory `frontend`, Node.js 24.12 or newer, build `npm run build`, output `dist`. Set the production `VITE_*` variables. |
| Backend | **Render** | Root directory `backend`, Node.js 22.12 or newer, start `npm start`. Set `NODE_ENV=production` and the production variables above. Leave `FIREBASE_AUTH_EMULATOR_HOST` unset. |
| Database | **MongoDB Atlas** | Allow the backend host to connect in Atlas Network Access. |
| Auth | **Firebase** | Add the Vercel domain under Authentication → Settings → Authorized domains. |
| Images | **Cloudinary or Firebase Storage** | Configure cloud storage to retain uploads across deploys. |

After changing variables on Render, redeploy so the server picks them up.

---

## Project layout

```
Digi_Closet/
├── backend/
│   ├── src/
│   │   ├── config/        # env, database, Firebase Admin
│   │   ├── controllers/   # request handlers per feature
│   │   ├── middleware/    # auth, uploads, validation, rate limits, errors
│   │   ├── models/        # Mongoose models (User, ClothingItem, Look, ...)
│   │   ├── routes/        # API routes, mounted under /api
│   │   └── services/      # AI, image providers, shopping, location, weather and trends
│   └── test/              # Node test runner tests
├── frontend/
│   └── src/
│       ├── features/trends/ # Trends & Tips pages, charts, data and 3D globe
│       └── pages/          # Wardrobe, AI Studio, Finds, planning and account
├── docs/                  # setup guide, API reference, project structure
└── firebase.json          # local emulator config
```

More detail: [`docs/api-reference.md`](docs/api-reference.md), [`docs/project-structure.md`](docs/project-structure.md), [`backend/README.md`](backend/README.md), [`frontend/README.md`](frontend/README.md).

Trends & Tips uses authenticated `/api/trends` endpoints for attention, news, images and refresh status. Photo attributions are in [`frontend/public/images/trends/CREDITS.md`](frontend/public/images/trends/CREDITS.md).

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Database connection refused | MongoDB isn't running. Run `npm run db:start` in `backend/`. |
| Sign-in fails with a network error | The Auth Emulator isn't running. Run `npm run auth:start` in `backend/`. |
| Pages don't load data | The API isn't running. Run `npm run dev` in `backend/`. |
| AI features say they aren't available | Check the key for the selected `AI_PROVIDER` in `backend/.env`, restart the API and check `/api/health`. |
| AI says "busy, try again in a minute" | The provider may be rate-limited or temporarily overloaded. Wait a moment and retry. |
| Try-On or Makeover says image generation isn't available | Check the API log for provider, quota or configuration errors. Review `IMAGE_GENERATION_PROVIDERS` and the keys for the providers you use. |
| Clothes Finder shows only store links | Live products need `PRODUCT_SEARCH_API_KEY` (a SerpApi key). |
| Trend charts show that data is loading | Historical pageviews are fetched in the background on a fresh database. Give the API time to populate the cache. |
| Phone sign-in code doesn't arrive locally | No real SMS is sent locally. The code is shown on the sign-in screen and in the emulator terminal. |

---

## Security and privacy

- Secrets live only in `.env` files and on the hosting dashboards, never in the repo.
- Every private request is checked with a Firebase ID token, and each user can reach only their own data.
- AI routes are rate-limited, and all inputs and uploads are validated.
- Fashion Critic and Colour Palette photos are analysed and not stored.
- Users can export or permanently delete their data at any time.

If you find a security issue, please report it privately to the maintainer instead of opening a public issue.

---

## Roadmap

- Mobile app with a daily outfit notification
- Price-drop alerts for saved products
- Cost-per-wear and sustainability insights
- Share looks with friends and let them vote

---

## Contributing

1. Fork the repo and create a branch, for example `feature/your-feature` or `fix/your-fix`.
2. Keep changes consistent with the existing code style.
3. Run `npm test` in `backend/` and `npm run lint` in `frontend/` before committing.
4. Use clear commit messages, for example `feat(wardrobe): add tag filter`.
5. Open a pull request against `main`.

---

## License

Released under the [ISC License](https://opensource.org/licenses/ISC).
