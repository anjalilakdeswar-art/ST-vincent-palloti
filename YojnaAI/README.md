# YojnaAI 🇮🇳

**AI-powered Indian Government Scheme Discovery Assistant**

> Built for Pallotti National Hackfest — *Generative AI for Public Good*

YojnaAI does what no existing platform (MyScheme, UMANG) does:
1. **Identifies** which government schemes a citizen qualifies for — with confidence scores
2. **Guides** them step-by-step through the actual application process in their own language

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL database (local or cloud)
- OpenAI API Key

### 1. Configure Environment Variables

Edit `server/.env` (already created — copy from `.env`):

```env
OPENAI_API_KEY=sk-your-key-here
JWT_SECRET=yojnaai_hackathon_secret_2025
DATABASE_URL=postgresql://user:password@localhost:5432/yojnaai
PORT=3001
SETU_CLIENT_ID=your-setu-id         # Optional: for DigiLocker
SETU_CLIENT_SECRET=your-setu-secret # Optional: for DigiLocker
SETU_BASE_URL=https://dg-sandbox.setu.co
```

### 2. Install & Run Backend

```bash
cd server
npm install
npm run dev
```

The server auto-creates all database tables and seeds 20 government schemes on first run.

### 3. Install & Run Frontend

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:3000`

---

## 🏗️ Architecture

```
YojnaAI/
├── server/                   # Node.js + Express Backend
│   ├── index.js              # Main server + DB auto-init + scheme seeding
│   ├── middleware/
│   │   └── authenticate.js   # JWT auth middleware
│   ├── routes/
│   │   ├── auth.js           # Register / Login
│   │   ├── profile.js        # User profile CRUD
│   │   ├── schemes.js        # Scheme listing + eligibility matching
│   │   ├── chat.js           # GPT-4o chat with eligibility scoring
│   │   ├── digilocker.js     # Setu.co DigiLocker integration
│   │   ├── tracker.js        # Application tracker CRUD
│   │   └── bookmarks.js      # Saved schemes
│   └── utils/
│       └── scoreScheme.js    # Weighted eligibility scoring algorithm
│
└── client/                   # React + Vite Frontend
    └── src/
        ├── pages/
        │   ├── Landing.jsx   # Animated landing with impact counters
        │   ├── Login.jsx     # Email/password auth
        │   ├── Onboarding.jsx # Profile + DigiLocker auto-fill
        │   ├── Dashboard.jsx  # Matched schemes + life events
        │   ├── Chat.jsx       # WhatsApp-style AI chat + voice input
        │   ├── SchemeDetail.jsx # Full detail + eligibility + steps
        │   ├── Schemes.jsx    # Explorer with search + filters
        │   ├── Bookmarks.jsx  # Saved schemes
        │   └── Tracker.jsx    # Application pipeline tracker
        ├── components/
        │   ├── ConfidenceRing.jsx # SVG eligibility % ring
        │   ├── VoiceInput.jsx     # Web Speech API mic button
        │   ├── SchemeCard.jsx     # Reusable scheme card
        │   └── Navbar.jsx         # Desktop top + mobile bottom nav
        └── context/
            ├── AuthContext.jsx    # JWT-based auth state
            └── LanguageContext.jsx # 8 Indian languages
```

## 🤖 How the AI Chat Works

1. **User sends a message** (text or voice in Hindi/Marathi/English)
2. **Backend scores all schemes** against user profile using weighted rules:
   - Occupation (25%), Income (25%), Age (20%), Gender (15%), Caste (15%), BPL (10%)
3. **Top 6 matched schemes** (≥40% confidence) are passed as structured context
4. **GPT-4o generates** a grounded, conversational response in the user's language
5. **Response parsed** into: reply text + referenced scheme IDs + suggestion chips
6. **UI renders** scheme cards inline in the chat with confidence rings

The AI never hallucinate scheme data — it only references schemes from the database.

## 📊 Eligibility Confidence Score

```
Score = Σ(weighted criteria met) / Σ(max possible score) × 100

🟢 ≥80% = High match (green ring)
🟡 50-79% = Medium match (amber ring)  
🔴 <50% = Low match (red ring)
```

## 🌐 Languages Supported

| Code | Language | Script |
|------|----------|--------|
| en | English | Latin |
| hi | हिंदी | Devanagari |
| mr | मराठी | Devanagari |
| ta | தமிழ் | Tamil |
| te | తెలుగు | Telugu |
| bn | বাংলা | Bengali |
| gu | ગુજરાતી | Gujarati |
| kn | ಕನ್ನಡ | Kannada |

Voice input uses Web Speech API with BCP-47 language tags (`hi-IN`, `mr-IN`, etc.)

## 🗂️ Schemes Included (20 Real Schemes)

| Scheme | Category | Benefit |
|--------|----------|---------|
| PM Kisan Samman Nidhi | Agriculture | ₹6000/year |
| Kisan Credit Card | Agriculture | 4% loan up to ₹3L |
| PM Fasal Bima Yojana | Agriculture | Crop insurance |
| Ayushman Bharat PM-JAY | Health | ₹5L health cover |
| PM Awas Yojana Gramin | Housing | ₹1.2L home |
| MGNREGA Job Card | Employment | 100 days work |
| PM SVANidhi | Business | Street vendor loans |
| PM Mudra Yojana Shishu | Business | ₹50K loan |
| PMEGP | Employment | 15-35% subsidy |
| Stand Up India | Business | ₹10L–1Cr loan |
| PM Vishwakarma Yojana | Employment | Artisan support |
| National Scholarship Portal | Education | ₹1K–50K/year |
| PM Scholarship CAPF | Education | ₹3-3.5K/month |
| Sukanya Samriddhi Yojana | Women | 8.2% savings |
| PM Ujjwala Yojana 2.0 | Social | Free LPG |
| PM Matru Vandana Yojana | Women | ₹5000 maternity |
| Beti Bachao Beti Padhao | Women | Girl child support |
| Atal Pension Yojana | Finance | ₹1K–5K pension |
| PM Jeevan Jyoti Bima | Finance | ₹2L life cover |
| PM SVANidhi (all tiers) | Business | ₹10K/20K/50K |

## 🔒 Security

- JWT-based auth with 7-day expiry
- Rate limiting: 30 chat requests/user/hour
- Row-level security via PostgreSQL foreign key constraints
- Passwords hashed with bcryptjs (10 rounds)
- No sensitive data stored client-side except JWT token

## 📱 Mobile Support

Fully responsive with mobile-first design:
- Bottom navigation bar on mobile
- Touch-friendly 44px tap targets
- Voice input works in Chrome mobile
- `safe-area-inset` for iOS notch support

---

*Made with ❤️ for Digital India 🇮🇳 | Pallotti National Hackfest 2025*
