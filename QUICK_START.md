# Quick Start with Supabase MCP

You have the Supabase MCP server configured! Here's how to use it effectively.

## Your MCP Configuration

```json
{
  "mcpServers": {
    "supabase": {
      "command": "npx",
      "args": [
        "-y",
        "@supabase/mcp-server-supabase@latest",
        "--access-token",
        "sbp_fe37593300e11323bb0c599d37707fad47c4d78d"
      ]
    }
  }
}
```

## ⚡ Quick Setup (5 Minutes)

### Step 1: Get Your Project Credentials

1. Visit: https://supabase.com/dashboard
2. Select your project
3. Go to: **Settings** → **API**
4. Copy these values:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **anon public** key (starts with `eyJ...`)

### Step 2: Set Environment Variables

Create `.env.local` in the project root:

```bash
# Supabase Configuration
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=eyJhbGc...your-anon-key-here

# Gemini AI (keep existing)
GEMINI_API_KEY=your-gemini-api-key
API_KEY=your-gemini-api-key

# Optional
SENTRY_DSN=
GA_MEASUREMENT_ID=
```

### Step 3: Run Database Schema

**Option A: Supabase Dashboard (Recommended)**

1. Open: https://supabase.com/dashboard/project/YOUR_PROJECT/sql
2. Open `supabase-schema.sql` in your code editor
3. Copy ALL contents (456 lines)
4. Paste into Supabase SQL Editor
5. Click **RUN** button
6. Wait for "Success. No rows returned" message

**Option B: Supabase CLI**

```bash
# Install CLI
npm install -g supabase

# Login
supabase login

# Link project
supabase link --project-ref your-project-ref

# Run migration
supabase db push --local false
```

### Step 4: Create Storage Bucket

1. In Supabase Dashboard, go to **Storage**
2. Click **New Bucket**
3. Enter:
   - Name: `images`
   - Public: ✅ **Enable**
4. Click **Create Bucket**

### Step 5: Install Dependencies

```bash
npm install
```

### Step 6: Start Development Server

```bash
npm run dev
```

Visit: http://localhost:3000

---

## 🔍 Verification Checklist

Run these queries in Supabase SQL Editor to verify setup:

### Check All Tables Created

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
```

Expected tables (12):
- activity_log
- chat_messages
- chat_rooms
- inventory_items
- invoices
- location_summaries
- online_users
- product_summaries
- products
- shipments
- user_profiles
- workspace_summaries

### Check Default Data

```sql
SELECT * FROM workspace_summaries;
```

Should return 1 row with id = 'main'

### Check RLS Policies

```sql
SELECT tablename, policyname
FROM pg_policies
WHERE schemaname = 'public';
```

Should show policies for all tables

---

## 🚨 Troubleshooting

### Error: "relation does not exist"

**Solution:** Database schema not created yet. Run `supabase-schema.sql` in SQL Editor.

### Error: "Invalid API key"

**Solution:** Check that you're using the **anon public** key, not the service role key.

### Error: "Storage bucket not found"

**Solution:** Create the `images` bucket in Supabase Storage dashboard.

### Error: "CORS error"

**Solution:** Supabase handles CORS automatically. Clear browser cache and try again.

---

## 📊 Understanding Your Supabase Keys

You have **3 types of keys**:

1. **anon public** - ✅ Use in client code (.env.local)
   - Safe to expose in frontend
   - Respects Row Level Security

2. **service_role** - ⚠️ Server-side only (never in frontend!)
   - Bypasses all security rules
   - Your MCP token is this type

3. **access_token** - Your MCP token
   - Used for admin operations
   - Don't commit to git

---

## 🎯 Next Steps

### 1. Verify Database Setup

```bash
# Run verification script
node scripts/run-migrations.js
```

### 2. Test Basic Operations

Create a test file `test-supabase.js`:

```javascript
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Test connection
const { data, error } = await supabase
  .from('products')
  .select('count');

console.log('Connection test:', data, error);
```

Run: `node test-supabase.js`

### 3. Start Migrating Services

The foundation is ready. Now migrate the service files:

Priority order:
1. ✅ `services/supabase.ts` - Already created
2. 🔄 `services/productService.ts` - Migrate next
3. 🔄 `services/inventoryService.ts`
4. 🔄 `contexts/AuthContext.tsx`
5. 🔄 Other services

---

## 💡 Pro Tips

### Use Supabase Studio

Supabase has a built-in database GUI:
- View data in tables
- Run queries
- Check logs
- Monitor performance

### Enable Realtime

For real-time features, enable replication:

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE products;
ALTER PUBLICATION supabase_realtime ADD TABLE inventory_items;
ALTER PUBLICATION supabase_realtime ADD TABLE chat_messages;
```

### Set up Backups

In Supabase Dashboard → **Settings** → **Database**:
- Enable daily backups
- Configure point-in-time recovery

---

## 📚 Resources

- **Supabase Docs**: https://supabase.com/docs
- **Migration Guide**: See `SUPABASE_MIGRATION_GUIDE.md`
- **Database Schema**: See `supabase-schema.sql`
- **TypeScript Types**: See `types/database.ts`

---

## 🆘 Need Help?

1. Check `SUPABASE_MIGRATION_GUIDE.md` for detailed instructions
2. Visit Supabase Discord: https://discord.supabase.com
3. GitHub Issues: https://github.com/slowdexus992/staxio-firebase/issues

---

**Status:** Foundation Complete ✅
**Estimated Time to Full Migration:** 8-12 hours
**Next Action:** Run database schema in Supabase SQL Editor

---

*Last Updated: 2025-10-31*
