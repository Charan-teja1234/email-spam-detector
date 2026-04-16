<div align="center">

# 🛡️ SpamShield AI

### AI-Powered Email Spam Detector — 100% Local & Private

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com/)
[![Ollama](https://img.shields.io/badge/Ollama-Mistral_7B-orange?style=for-the-badge)](https://ollama.com/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

**Paste any email. Mistral AI detects spam locally and traces the sender's IP origin in real time.**  
No cloud APIs. No data leaves your machine. Completely free.

</div>

---

## 📸 Screenshots

<div align="center">

### Main Interface
![SpamShield AI Main Interface](./images/Screenshot%202026-04-16%20072344.png)

### Analysis in Action
![SpamShield AI Analysis Result](./images/Screenshot%202026-04-15%20230646.png)

</div>

---

## 🧠 About the Project

**SpamShield AI** is a full-stack web application that uses a locally-running **Mistral 7B** language model (via [Ollama](https://ollama.com/)) to intelligently analyze emails and determine whether they are spam or legitimate.

Unlike traditional spam filters that rely on cloud APIs or pre-trained rule engines, SpamShield AI:

- 🔒 **Runs 100% locally** — your emails never leave your machine
- 🧠 **Uses a real LLM** (Mistral 7B) for nuanced understanding of email content
- 🌍 **Traces the sender's IP** origin using DNS resolution and geolocation
- 📎 **Supports `.eml` / `.txt` file uploads** as well as plain paste
- 📊 **Provides confidence scores**, risk levels, spam indicators, and analysis reasons
- 🗺️ **Shows a live map** of the sender's geographic location

### Key Features

| Feature | Description |
|---|---|
| 🔍 **AI Spam Detection** | Mistral 7B analyzes email content, subject, and context |
| 📍 **Sender IP Trace** | Resolves sender domain/IP via DNS + geolocation (ipapi.co) |
| 📎 **File Upload** | Upload raw `.eml`, `.txt`, or `.msg` email files |
| 📊 **Confidence Ring** | Visual confidence % indicator for each verdict |
| 🏷️ **Risk Levels** | CRITICAL / HIGH / MEDIUM / LOW — color-coded risk badges |
| 💡 **Manual IP Lookup** | Enter any IP manually to trace its geographic origin |
| ⚡ **Ollama Status** | Live indicator showing whether the local AI is running |

---

## 🧰 Prerequisites

Make sure you have the following installed **before** running the project:

### 1. Node.js (v18 or higher)
Download from [https://nodejs.org/](https://nodejs.org/)

```bash
# Verify installation
node --version   # Should be v18+
npm --version
```

### 2. Git
Download from [https://git-scm.com/](https://git-scm.com/)

```bash
git --version
```

### 3. Ollama (Local AI Runtime)
This is the most important prerequisite — it runs the Mistral 7B model locally.

1. **Download Ollama** → [https://ollama.com/download](https://ollama.com/download)
2. **Install and launch** it (on Windows it auto-starts in the system tray)
3. **Pull the Mistral model**:

```bash
ollama pull mistral
```

> ⚠️ The `mistral` model is ~4.1GB. Make sure you have enough disk space and a stable internet connection.

To verify Ollama is working:
```bash
ollama list
# Should show: mistral  latest  ...
```

---

## 🚀 Getting Started

### Step 1 — Clone the Repository

```bash
git clone https://github.com/your-username/spamshield-ai.git
cd spamshield-ai/emailspam
```

> Replace `your-username` with the actual GitHub username.

### Step 2 — Install Dependencies

```bash
npm install
```

### Step 3 — Configure Environment Variables

Copy the example env file and adjust if needed:

```bash
# The default .env.local already works out of the box
# Only change these if Ollama is running on a non-default port
```

Create or edit `.env.local` in the `emailspam/` directory:

```env
# Ollama runs locally — no API key needed!
OLLAMA_URL=http://localhost:11434

# Default model (must be pulled with: ollama pull mistral)
OLLAMA_MODEL=mistral
```

> 💡 Other good models for spam detection: `llama3.1`, `qwen2.5`, `phi4`

### Step 4 — Start Ollama

Make sure Ollama is running before starting the app:

- **Windows**: Look for the Ollama icon in the system tray — it auto-starts on boot
- **macOS/Linux**: Run `ollama serve` in a separate terminal

### Step 5 — Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

You should see the **SpamShield AI** interface with a green **"AI Online"** status badge if Ollama is running correctly.

---

## 📁 Project Structure

```
emailspam/
├── app/
│   ├── api/
│   │   ├── analyze/          # POST /api/analyze — sends email to Ollama for analysis
│   │   ├── ollama-status/    # GET  /api/ollama-status — checks if Ollama is running
│   │   └── sender-location/  # POST /api/sender-location — resolves sender IP/domain
│   ├── globals.css           # Global styles (Tailwind CSS)
│   ├── layout.tsx            # Root layout
│   └── page.tsx              # Main application UI
├── images/                   # Project screenshots
├── public/                   # Static assets
├── .env.local                # Environment variables (Ollama URL & model)
├── next.config.ts            # Next.js config
├── package.json
└── tsconfig.json
```

---

## 🛠️ Available Scripts

```bash
npm run dev     # Start development server at http://localhost:3000
npm run build   # Build production bundle
npm run start   # Run production server
npm run lint    # Run ESLint checks
```

---

## ⚙️ How It Works

```
User pastes email
       │
       ▼
  Next.js Frontend (page.tsx)
       │
       ├──► POST /api/analyze
       │         │
       │         └──► Ollama (Mistral 7B) ──► Structured JSON verdict
       │                  • verdict: SPAM / NOT_SPAM
       │                  • confidence: 0–100
       │                  • riskLevel: CRITICAL / HIGH / MEDIUM / LOW
       │                  • reasons[], spamIndicators[]
       │
       └──► POST /api/sender-location
                 │
                 ├──► Parse email headers for X-Originating-IP
                 ├──► DNS resolve sender domain → IP
                 └──► ipapi.co geolocation → city, country, ISP, coords
```

---

## 🐛 Troubleshooting

### "AI Offline" badge shown
- Make sure Ollama is running (check system tray on Windows)
- Run `ollama list` to confirm `mistral` is installed
- Try `ollama serve` in a terminal manually

### Analysis takes too long
- First inference is slower (model cold-start). Subsequent ones are faster.
- Mistral 7B requires at least **8GB RAM** for smooth operation.

### Sender IP trace fails
- Many email providers (Gmail, Outlook) strip original IP headers — this is expected behavior.
- Use the **Manual IP Lookup** box if you know the sender's IP from raw email headers.
  - In Gmail: open email → ⋮ → "Show original" → look for `X-Originating-IP`

### Port conflict
If port 3000 is already in use:
```bash
npm run dev -- -p 3001
```

---

## 🔒 Privacy

SpamShield AI is designed with privacy first:

- ✅ **No data is sent to any external AI APIs**
- ✅ **Ollama runs the model entirely on your local machine**
- ✅ **Geolocation calls go to `ipapi.co` for IP-to-location lookups only** (no email content)
- ✅ **No database, no accounts, no telemetry**

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "feat: add your feature"`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License** — feel free to use, modify, and distribute it.

---

<div align="center">

Built with ❤️ using **Next.js**, **Ollama**, and **Mistral 7B**

</div>
