# FocusForge OS - MVP Phase 1

> Local-first productivity SaaS for freelancers and deep workers
> Write → Focus → Track → Improve

## 🚀 What's Built (Phase 1)

### Core Engine Implementations

✅ **Smart Writing Engine**
- TF-IDF keyword extraction with entity detection
- Technical & soft skills matching (300+ skills database)
- Competitive analysis hints
- Rule-based tone transformation (6 tones)
- Flesch-Kincaid readability scoring
- Multi-format export (PDF, DOCX, MD, TXT)

✅ **Streak Tracking System**
- Timezone-aware daily tracking
- Grace period logic (36 hours)
- Burnout detection
- Weekly pattern analysis
- Consistency scoring

✅ **AI Integration Layer**
- Groq API proxy (Vercel Edge Function)
- Rate limiting (3/day free, unlimited Pro)
- Response caching
- Streaming support
- Fallback handling

✅ **Data Storage (Offline-First)**
- IndexedDB with Dexie.js
- Proposals, templates, sessions, analytics
- Import/export functionality
- Auto-backup system

✅ **Analytics Engine**
- Productivity statistics
- Win rate tracking
- Focus session metrics
- Trend analysis
- Personalized insights

## 📁 Project Structure

```
focusforge-os/
├── app/                          # Next.js App Router
│   ├── layout.tsx               # [TODO] Root layout
│   ├── page.tsx                 # [TODO] Home page
│   └── components/              # [TODO] Lovable UI integration
│       ├── WritingEngine/       # Proposal editor components
│       ├── FocusWorkspace/      # Focus mode components
│       └── Analytics/           # Analytics dashboard
│
├── lib/                         # Core business logic
│   ├── extractors/
│   │   ├── keywordExtractor.ts  # ✅ TF-IDF + entity detection
│   │   └── constants.ts         # ✅ Stopwords, skills database
│   ├── tone/
│   │   └── transformer.ts       # ✅ 6 tone transformations
│   ├── readability/
│   │   └── scorer.ts           # ✅ Flesch-Kincaid implementation
│   ├── streak/
│   │   └── calculator.ts       # ✅ Streak logic + timezone
│   ├── storage/
│   │   └── database.ts         # ✅ Dexie IndexedDB schema
│   ├── analytics/
│   │   └── calculator.ts       # ✅ Stats aggregation
│   └── utils/
│       └── export.ts           # ✅ PDF/DOCX/MD export
│
├── api/                        # API routes
│   └── groq-proxy/
│       └── route.ts           # ✅ Edge function for AI
│
├── types/                     # [TODO] TypeScript interfaces
├── public/                    # Static assets
└── [Config files]            # Next.js, Tailwind, etc.
```

## 🔌 Lovable UI Integration Points

### 1. Writing Engine UI (`/app/components/WritingEngine/`)

**Generate with Lovable:**
```
"Create a clean proposal editor with:
- Two-column layout: Job description paste area (left) + editor (right)
- Keyword tags display (colored badges)
- Tone selector dropdown
- Readability score gauge (0-100)
- Export buttons (PDF, Word, Markdown)
- Auto-save indicator
Use Tailwind, shadcn/ui components, make it feel premium"
```

**Integration Code:**
```typescript
// ProposalEditor.tsx (Lovable output)
import { extractKeywords } from '@/lib/extractors/keywordExtractor';
import { transformTone } from '@/lib/tone/transformer';
import { calculateReadability } from '@/lib/readability/scorer';
import { exportDocument } from '@/lib/utils/export';

export function ProposalEditor() {
  const [jobDesc, setJobDesc] = useState('');
  const [content, setContent] = useState('');
  const [keywords, setKeywords] = useState([]);
  const [readability, setReadability] = useState(null);

  // Hook extraction on job desc paste
  const handleJobDescChange = debounce((text) => {
    const result = extractKeywords(text, { maxKeywords: 15 });
    setKeywords(result.keywords);
  }, 500);

  // Hook readability on content change
  const handleContentChange = debounce((text) => {
    const score = calculateReadability(text);
    setReadability(score);
  }, 500);

  // Tone transformation
  const applyTone = (tone) => {
    const transformed = transformTone(content, tone);
    setContent(transformed);
  };

  // Export
  const handleExport = async (format) => {
    await exportDocument(content, 'My Proposal', format, {
      metadata: { author: 'Your Name' }
    });
  };

  return (
    // ... Lovable-generated UI with above handlers
  );
}
```

### 2. Focus Workspace UI (`/app/components/FocusWorkspace/`)

**Generate with Lovable:**
```
"Create a focus mode interface with:
- Pomodoro timer (circular progress)
- Tab snapshot cards (grid view)
- Session log sidebar
- Distraction counter
- Start/pause/end buttons
Minimalist design, dark mode friendly"
```

**Integration Code:**
```typescript
// FocusTimer.tsx
import { createFocusSession, updateFocusSession } from '@/lib/storage/database';
import { recordActivity } from '@/lib/streak/calculator';

export function FocusTimer() {
  const [sessionId, setSessionId] = useState(null);
  const [duration, setDuration] = useState(0);

  const startSession = async () => {
    const id = await createFocusSession({
      title: 'Deep Work',
      startTime: new Date(),
      duration: 0,
      tabsSnapshot: [], // Capture from chrome.tabs API
      distractionsArchived: 0,
      pomodoroCount: 0,
      interruptions: [],
      tags: ['writing'],
    });
    setSessionId(id);
    
    // Record activity for streak
    recordActivity();
  };

  const endSession = async () => {
    await updateFocusSession(sessionId, {
      endTime: new Date(),
      duration: duration,
    });
  };

  return (
    // ... Lovable timer UI
  );
}
```

### 3. Analytics Dashboard (`/app/components/Analytics/`)

**Generate with Lovable:**
```
"Create analytics dashboard with:
- Stat cards (proposals, words, focus hours, streak)
- Line chart for daily words (Chart.js or Recharts)
- Donut chart for proposal status
- Insight cards with icons
- Time period selector
Modern, data-viz heavy, lots of whitespace"
```

**Integration Code:**
```typescript
// AnalyticsDashboard.tsx
import { getProductivityStats, generateInsights, getChartData } from '@/lib/analytics/calculator';

export function AnalyticsDashboard() {
  const [stats, setStats] = useState(null);
  const [insights, setInsights] = useState([]);
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      const statsData = await getProductivityStats('month');
      const insightsData = await generateInsights();
      const dailyWords = await getChartData('daily_words', 30);
      
      setStats(statsData);
      setInsights(insightsData);
      setChartData(dailyWords);
    };
    loadData();
  }, []);

  return (
    // ... Lovable dashboard UI
    // Map stats to cards, chartData to Chart.js
  );
}
```

## ⚙️ Setup Instructions

### 1. Install Dependencies
```bash
cd focusforge-os
npm install
```

### 2. Environment Variables
Create `.env.local`:
```env
GROQ_API_KEY=your_groq_api_key_here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Get Groq API key: https://console.groq.com/keys

### 3. Run Development Server
```bash
npm run dev
```
Open http://localhost:3000

### 4. Seed Default Templates (First Run)
```typescript
// Run in browser console or add to app initialization
import { seedDefaultTemplates } from '@/lib/storage/database';
await seedDefaultTemplates();
```

## 📦 Deployment

### Vercel (Recommended)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard
# - GROQ_API_KEY
```

### Environment Variables for Production
```env
GROQ_API_KEY=gsk_...
NEXT_PUBLIC_APP_URL=https://focusforge.vercel.app
```

## 🎨 Standout Features Added

### 1. **Competitive Analysis Hints**
- Analyzes job description complexity
- Suggests positioning strategies
- Highlights key themes

### 2. **Smart Tone Preview**
- See transformations before applying
- Multiple tone combinations
- Context-aware suggestions

### 3. **Burnout Detection**
- Monitors consecutive work days
- Suggests recovery mode
- Healthy productivity patterns

### 4. **Weekly Pattern Analysis**
- Identifies weak days
- Suggests routine improvements
- Consistency scoring

### 5. **Caching & Performance**
- AI response caching (1 hour)
- Debounced inputs
- Lazy loading

### 6. **Export Flexibility**
- 4 formats (PDF, DOCX, MD, TXT)
- Professional styling
- Metadata embedding

## 🔒 Privacy & Offline-First

- **Default Local-Only**: All data in IndexedDB
- **AI Optional**: Users toggle AI features
- **No Tracking**: Zero analytics in free tier
- **Export/Import**: Full data portability

## 💰 Monetization (Ready to Implement)

### Free Tier
- 5 templates
- 3 AI requests/day
- Basic local tracking
- Single-format export

### Pro Tier ($7-9/mo)
```typescript
// Check in API route:
if (!isPro && rateLimit.count >= 3) {
  return { error: 'Upgrade to Pro for unlimited AI' };
}
```

## 🧪 Testing Key Functions

```javascript
// Browser console tests
import { extractKeywords } from '@/lib/extractors/keywordExtractor';
import { transformTone } from '@/lib/tone/transformer';
import { calculateReadability } from '@/lib/readability/scorer';

// Test keyword extraction
const result = extractKeywords(`
Looking for a Senior React Developer with 5+ years experience in Next.js,
TypeScript, and Tailwind CSS. Must have excellent communication skills.
`);
console.log(result.keywords); // Should show React, Next.js, TypeScript, etc.

// Test tone transformation
const text = "I think I can help you with this project.";
console.log(transformTone(text, 'confident')); // "I will help you with this project."

// Test readability
console.log(calculateReadability("This is easy to read.")); // High score
```

## 📊 Next Steps (Week 2-3)

### Week 2: Focus Workspace
- [ ] Chrome extension manifest
- [ ] Tab save/restore logic
- [ ] Session persistence
- [ ] Distraction archiver

### Week 3: Polish & Launch
- [ ] PWA manifest
- [ ] Service worker for offline
- [ ] Stripe integration
- [ ] Onboarding flow
- [ ] Landing page

## 🐛 Known Limitations (MVP)

- No cloud sync (IndexedDB only)
- Rate limiting uses in-memory cache (use Vercel KV in prod)
- No user authentication yet
- Chrome extension mode not built (Next.js page for now)

## 📝 License

Private - Not for redistribution

---

**Ready to Build?**
1. Generate UI components with Lovable using prompts above
2. Drop them into `/app/components/` folders
3. Hook them to the lib functions as shown
4. Test locally, deploy to Vercel
5. Get your first paying customer! 🚀
