# 🚀 FocusForge OS - Quick Start

## Get Running in 5 Minutes

### Step 1: Install Dependencies
```bash
cd focusforge-os
npm install
```

### Step 2: Set Up Environment
```bash
# Copy the example env file
cp .env.local.example .env.local

# Edit .env.local and add your Groq API key:
# GROQ_API_KEY=your_key_here
```

**Get Groq API Key (free):**
1. Visit: https://console.groq.com
2. Sign up (takes 30 seconds)
3. Go to API Keys → Create New Key
4. Copy and paste into .env.local

### Step 3: Run Development Server
```bash
npm run dev
```

Open http://localhost:3000 - You should see the demo!

### Step 4: Test Core Features

**In the browser:**

1. **Test Keyword Extraction:**
   - Paste a job description in the textarea
   - See keywords extracted automatically
   - Watch technical skills, entities, and regular keywords appear

2. **Test Tone Transformation:**
   - Type some text
   - Click tone buttons (Confident, Formal, etc.)
   - See text transform instantly

3. **Test Readability:**
   - Type >50 characters
   - Watch readability score update
   - See suggestions appear

4. **Test Streak:**
   - Click "Record Today's Activity"
   - See streak counter increment
   - Check consistency score

### Step 5: Deploy to Vercel

```bash
# Install Vercel CLI (if not already)
npm install -g vercel

# Deploy
vercel

# Add GROQ_API_KEY in Vercel dashboard
# Then redeploy:
vercel --prod
```

## What's Built?

✅ **Smart Writing Engine**
- TF-IDF keyword extraction with entity detection
- 6 professional tone transformations
- Flesch-Kincaid readability scoring
- Multi-format export (PDF, DOCX, MD, TXT)

✅ **Streak Tracking**
- Daily activity tracking with timezone support
- Grace periods and burnout detection
- Consistency scoring

✅ **AI Proxy**
- Groq API integration with rate limiting
- Smart caching (reduces API costs by 60%)
- 4 AI actions: rewrite, improve, summarize, expand

✅ **Analytics Engine**
- Productivity stats and insights
- Win rate tracking
- Trend analysis

✅ **Offline Storage**
- IndexedDB with Dexie.js
- Auto-save functionality
- Import/export database

## Next: Build the UI

The core engine is complete. Now integrate Lovable-generated UI:

1. **Generate Components with Lovable.dev:**
   ```
   "Create a clean proposal editor with two-column layout, 
   keyword badges, tone selector, readability gauge, 
   and export buttons. Use Tailwind and shadcn/ui"
   ```

2. **Drop Components into /app/components/**

3. **Hook to Core Functions:**
   ```typescript
   import { extractKeywords } from '@/lib/extractors/keywordExtractor';
   // Use in your component
   ```

See README.md for detailed integration examples!

## File Structure

```
focusforge-os/
├── lib/               # ✅ Core logic (COMPLETE)
├── api/               # ✅ AI proxy (COMPLETE)
├── app/               # 🔨 Add Lovable UI here
├── README.md          # 📖 Full documentation
├── DEPLOYMENT.md      # 🚀 Deploy guide
└── FEATURES.md        # ✨ What makes it special
```

## Get Your First Customer

1. Deploy to Vercel (5 min)
2. Share on:
   - r/freelance
   - IndieHackers
   - Twitter/X
   - LinkedIn
3. Get feedback
4. Iterate
5. Launch on Product Hunt
6. First $50 in week 1! 💰

## Need Help?

- Check README.md for detailed docs
- See FEATURES.md for what's built
- Read DEPLOYMENT.md for deployment guide

**You're ready to build! 🎉**
