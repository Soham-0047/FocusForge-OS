# FocusForge OS - Deployment Guide

## 🚀 Quick Deploy to Vercel (5 minutes)

### Option 1: Vercel CLI (Recommended)

```bash
# 1. Install Vercel CLI
npm install -g vercel

# 2. Login to Vercel
vercel login

# 3. Deploy
cd focusforge-os
vercel

# 4. Follow prompts:
# - Link to existing project? No
# - What's your project's name? focusforge-os
# - In which directory? ./
# - Want to override settings? No

# 5. Set environment variables in Vercel dashboard
# Go to: https://vercel.com/your-project/settings/environment-variables
# Add: GROQ_API_KEY=your_key_here

# 6. Redeploy with env vars
vercel --prod
```

### Option 2: Vercel Dashboard

1. Push code to GitHub
2. Go to https://vercel.com/new
3. Import your repository
4. Set environment variables:
   - `GROQ_API_KEY` = your Groq API key
5. Deploy

## 🔑 Getting API Keys

### Groq API (Required for AI features)
1. Go to https://console.groq.com
2. Sign up (free)
3. Navigate to API Keys
4. Create new key
5. Copy and save securely

Free tier: 30 requests/minute, good for 100+ users

### Optional: Supabase (For future cloud sync)
1. Go to https://supabase.com
2. Create new project
3. Get API keys from Settings > API
4. Add to .env.local:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key
   ```

### Optional: Stripe (For payments)
1. Go to https://dashboard.stripe.com
2. Get API keys from Developers > API keys
3. Add to .env.local:
   ```
   STRIPE_SECRET_KEY=sk_test_...
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
   ```

## 📦 Production Checklist

- [ ] Environment variables set in Vercel
- [ ] GROQ_API_KEY added
- [ ] Custom domain connected (optional)
- [ ] Analytics added (Vercel Analytics or PostHog)
- [ ] Error tracking enabled (Sentry)
- [ ] PWA manifest configured
- [ ] Service worker for offline mode
- [ ] SEO metadata optimized
- [ ] Open Graph images added

## 🔧 Performance Optimizations

### Edge Runtime
API routes already use Edge Runtime for <100ms responses globally.

### Image Optimization
Next.js automatically optimizes images. Use:
```tsx
import Image from 'next/image';
<Image src="/hero.png" width={1200} height={600} alt="Hero" />
```

### Caching Strategy
- AI responses: 1 hour cache
- Static assets: CDN caching via Vercel
- Database: IndexedDB (local, instant)

### Bundle Size
Current bundle: ~150KB gzipped (excellent for MVP)

## 🐛 Troubleshooting

### "Module not found" errors
```bash
rm -rf node_modules package-lock.json
npm install
```

### IndexedDB not working
- Check browser support: https://caniuse.com/indexeddb
- Clear browser data and retry
- Use incognito mode for testing

### Groq API errors
- Verify API key is set correctly
- Check rate limits
- Test with: `curl -H "Authorization: Bearer $GROQ_API_KEY" https://api.groq.com/openai/v1/models`

### Build fails on Vercel
- Check Node version (use 18.x)
- Verify all imports are correct
- Check for TypeScript errors locally first

## 📊 Monitoring

### Vercel Analytics
Free analytics included:
- Page views
- User analytics
- Web Vitals

Enable in: Project Settings > Analytics

### Custom Analytics
Add to `app/layout.tsx`:
```tsx
import { Analytics } from '@vercel/analytics/react';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
```

## 🔐 Security Best Practices

1. **Never commit .env files**
   - Already in .gitignore
   - Use Vercel environment variables

2. **API Key Rotation**
   - Rotate Groq API key every 90 days
   - Keep backup key for zero-downtime rotation

3. **Rate Limiting**
   - Implemented in API route
   - Consider Vercel Edge Config for production

4. **CORS Headers**
   - Already configured in next.config.js
   - Only allow your domain in production

## 🎯 Post-Launch Tasks

### Week 1
- [ ] Monitor error rates
- [ ] Check API usage
- [ ] Gather user feedback
- [ ] Fix critical bugs

### Week 2
- [ ] Add more templates
- [ ] Implement user onboarding
- [ ] Set up customer support (Intercom/Crisp)
- [ ] Launch social media campaign

### Week 3
- [ ] Add Stripe integration
- [ ] Create pricing page
- [ ] Set up email marketing (ConvertKit)
- [ ] Launch on Product Hunt

## 💰 Cost Breakdown (First 100 Users)

| Service | Free Tier | Cost for 100 Users |
|---------|-----------|-------------------|
| Vercel | 100GB bandwidth | $0 |
| Groq | 30 req/min | $0 |
| Supabase | 500MB DB | $0 |
| Total | - | **$0/month** |

### Paid Tier Revenue (Assuming 20% conversion)
- 20 Pro users × $8/mo = **$160/month**
- Costs: Still $0 (within free tiers)
- **Net: $160/month**

## 🚨 Scaling Triggers

When to upgrade:

1. **Vercel**: >100GB bandwidth/month → $20/month Pro
2. **Groq**: >1M tokens/day → Consider OpenAI/Anthropic
3. **Supabase**: >500MB data → $25/month Pro
4. **Users**: >1000 users → Implement Vercel KV for rate limiting

## 📞 Support

- GitHub Issues: [Your repo]
- Email: support@focusforge.dev
- Discord: [Your Discord]

---

**Ready to launch?** Run `vercel` and get your first customer! 🎉
