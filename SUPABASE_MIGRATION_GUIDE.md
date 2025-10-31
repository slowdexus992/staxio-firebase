# Firebase to Supabase Migration Guide

This guide will help you migrate the Staxio application from Firebase to Supabase.

## Table of Contents

- [Why Supabase?](#why-supabase)
- [Prerequisites](#prerequisites)
- [Migration Steps](#migration-steps)
- [Database Setup](#database-setup)
- [Authentication Setup](#authentication-setup)
- [Storage Setup](#storage-setup)
- [Configuration](#configuration)
- [Code Migration Status](#code-migration-status)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)

## Why Supabase?

Supabase offers several advantages over Firebase:

- **Open Source** - Full control over your infrastructure
- **PostgreSQL** - Powerful relational database with advanced features
- **Cost-Effective** - More predictable pricing model
- **No Vendor Lock-in** - Can self-host if needed
- **Better Performance** - For complex queries and joins
- **SQL Support** - Full SQL capabilities vs Firestore limitations
- **Real-time subscriptions** - Similar to Firebase but with PostgreSQL

## Prerequisites

Before starting the migration, ensure you have:

1. **Supabase Account** - Sign up at [supabase.com](https://supabase.com)
2. **New Supabase Project** - Create a new project in your Supabase dashboard
3. **Node.js** (v18 or higher)
4. **Backup of Firebase Data** (if migrating existing data)

## Migration Steps

### Step 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in
2. Click "New Project"
3. Choose your organization
4. Enter project details:
   - **Name**: staxio-warehouse
   - **Database Password**: (save this securely)
   - **Region**: Choose closest to your users
5. Wait for project to be created (2-3 minutes)

### Step 2: Get Supabase Credentials

1. In your Supabase dashboard, go to **Project Settings > API**
2. Copy the following values:
   - **Project URL** (`SUPABASE_URL`)
   - **anon public** key (`SUPABASE_ANON_KEY`)
3. Save these values - you'll need them for configuration

### Step 3: Install Dependencies

The package.json has already been updated. Install the new dependencies:

```bash
npm install
```

This will install:
- `@supabase/supabase-js` - Supabase client library
- Removes all Firebase dependencies

## Database Setup

### Create Database Schema

1. Open your Supabase dashboard
2. Go to **SQL Editor**
3. Open the `supabase-schema.sql` file from this project
4. Copy and paste the entire SQL content
5. Click **Run** to execute the schema

This will create:
- **11 tables** for all application data
- **Indexes** for query optimization
- **Row Level Security (RLS) policies** for data protection
- **Triggers** for automatic timestamp updates
- **Default data** (workspace summary)

### Verify Schema

After running the schema, verify in the **Table Editor**:

- ✅ products
- ✅ inventory_items
- ✅ shipments
- ✅ activity_log
- ✅ user_profiles
- ✅ online_users
- ✅ chat_rooms
- ✅ chat_messages
- ✅ invoices
- ✅ product_summaries
- ✅ workspace_summaries
- ✅ location_summaries

## Authentication Setup

Supabase Auth is already built-in. Configure providers:

### Enable Email/Password Auth

1. Go to **Authentication > Providers**
2. Enable **Email** provider
3. Configure email templates (optional)

### Enable OAuth Providers (Optional)

1. In **Authentication > Providers**, enable:
   - **Google** (if using OAuth)
   - Configure OAuth credentials from Google Cloud Console
2. Add authorized redirect URLs:
   - `https://your-project-ref.supabase.co/auth/v1/callback`

### Configure Email Templates

1. Go to **Authentication > Email Templates**
2. Customize templates for:
   - Confirmation email
   - Password reset
   - Magic link

## Storage Setup

### Create Storage Bucket

1. Go to **Storage** in Supabase dashboard
2. Click **New Bucket**
3. Enter details:
   - **Name**: `images`
   - **Public**: ✅ Enable (for product images)
4. Click **Create Bucket**

### Configure Storage Policies

In the **Storage > Policies** section for the `images` bucket:

```sql
-- Allow authenticated users to upload
CREATE POLICY "Allow authenticated uploads"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'images');

-- Allow public read access
CREATE POLICY "Public read access"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'images');

-- Allow authenticated users to delete their uploads
CREATE POLICY "Allow authenticated deletes"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'images');
```

## Configuration

### Environment Variables

1. Create or update `.env.local`:

```bash
# Supabase Configuration
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-anon-public-key-here

# Google Gemini API Key (unchanged)
GEMINI_API_KEY=your-gemini-api-key-here
API_KEY=your-gemini-api-key-here

# Optional services (unchanged)
SENTRY_DSN=
GA_MEASUREMENT_ID=
```

2. Replace the placeholders with your actual Supabase credentials

### Security Notes

- ⚠️ **Never commit `.env.local`** to version control
- ⚠️ Use the **anon/public key** (not the service_role key) in client code
- ⚠️ The service_role key bypasses RLS - only use server-side

## Code Migration Status

### ✅ Completed

- [x] Package dependencies updated
- [x] Supabase client initialization (`services/supabase.ts`)
- [x] Database schema created (`supabase-schema.sql`)
- [x] TypeScript types generated (`types/database.ts`)
- [x] Environment configuration updated
- [x] Image upload helper migrated
- [x] Real-time subscription helper created

### 🚧 In Progress (Requires Manual Updates)

The following services need to be updated to use Supabase instead of Firebase:

#### High Priority

1. **services/productService.ts**
   - Replace Firestore imports with Supabase client
   - Update `onProductsUpdate` to use Supabase realtime
   - Migrate all product CRUD operations

2. **services/inventoryService.ts**
   - Update all inventory queries
   - Migrate location-based queries

3. **services/shipmentService.ts**
   - Update shipment creation and retrieval

4. **contexts/AuthContext.tsx**
   - Replace Firebase Auth with Supabase Auth
   - Update sign-in/sign-up/sign-out methods
   - Update session management

#### Medium Priority

5. **services/userService.ts**
   - Migrate user profile operations

6. **services/chatService.ts**
   - Update chat room and message operations
   - Migrate real-time listeners

7. **services/workspaceService.ts**
   - Update warehouse and summary operations

8. **services/invoiceService.ts**
   - Migrate invoice storage and retrieval

#### Low Priority

9. **services/recordingService.ts**
   - Update session recording storage

10. **services/csvService.ts**
    - May not need changes (utility functions)

## Data Migration (If Applicable)

If you have existing Firebase data to migrate:

### Export Firebase Data

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Export Firestore data
firebase firestore:export ./firebase-export

# Export Storage files
# Use Firebase Console > Storage > Download
```

### Import to Supabase

#### Option 1: Manual Import (Recommended for Small Datasets)

1. Export Firebase data to JSON
2. Write a migration script to transform and insert into Supabase
3. Use Supabase client to batch insert data

#### Option 2: Use Supabase CLI

```bash
# Install Supabase CLI
npm install -g supabase

# Link to your project
supabase link --project-ref your-project-ref

# Import data using SQL
supabase db push --local false
```

#### Option 3: Custom Migration Script

Create a Node.js script:

```javascript
import { createClient } from '@supabase/supabase-js';
import admin from 'firebase-admin';

// Initialize both clients
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const firebase = admin.initializeApp(FIREBASE_CONFIG);

// Migrate data collection by collection
async function migrateProducts() {
  const snapshot = await firebase.firestore().collection('products').get();
  const products = snapshot.docs.map(doc => ({
    upc: doc.id,
    ...doc.data()
  }));

  const { error } = await supabase
    .from('products')
    .insert(products);

  if (error) console.error('Migration error:', error);
}
```

## Testing

### Test Database Connection

```javascript
import { supabase } from './services/supabase';

async function testConnection() {
  const { data, error } = await supabase
    .from('products')
    .select('count');

  console.log('Connection test:', data, error);
}
```

### Test Authentication

```javascript
async function testAuth() {
  const { data, error } = await supabase.auth.signUp({
    email: 'test@example.com',
    password: 'secure-password'
  });

  console.log('Auth test:', data, error);
}
```

### Test Storage

```javascript
async function testStorage() {
  const file = new File(['test'], 'test.txt');

  const { data, error } = await supabase.storage
    .from('images')
    .upload('test.txt', file);

  console.log('Storage test:', data, error);
}
```

## Troubleshooting

### Common Issues

#### Issue: "Invalid API key"

**Solution:** Double-check your `SUPABASE_ANON_KEY` in `.env.local`

#### Issue: "relation does not exist"

**Solution:** Run the database schema SQL script in your Supabase SQL Editor

#### Issue: "Row Level Security policy violated"

**Solution:** Check your RLS policies in Supabase dashboard or disable RLS temporarily for testing

#### Issue: "Storage bucket not found"

**Solution:** Create the `images` bucket in Supabase Storage dashboard

#### Issue: "CORS errors"

**Solution:** Supabase handles CORS automatically. If issues persist, check your project URL

### Database Queries

#### View all tables:

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public';
```

#### Check Row Level Security status:

```sql
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public';
```

#### View RLS policies:

```sql
SELECT * FROM pg_policies
WHERE schemaname = 'public';
```

## Next Steps

1. **Update Service Files** - Migrate each service file to use Supabase
2. **Update Context Files** - Update AuthContext and WorkspaceContext
3. **Test Each Feature** - Test thoroughly after migrating each service
4. **Monitor Performance** - Use Supabase dashboard to monitor query performance
5. **Optimize Queries** - Add indexes where needed for better performance

## Performance Optimization

### Indexes

The schema includes indexes on commonly queried fields. Add more as needed:

```sql
CREATE INDEX idx_custom ON table_name(column_name);
```

### Query Optimization

Use `.explain()` to analyze query performance:

```javascript
const { data, error } = await supabase
  .from('products')
  .select('*')
  .explain();
```

### Caching

Implement client-side caching for frequently accessed data:

```javascript
import { SWRConfig } from 'swr';

<SWRConfig value={{ refreshInterval: 3000 }}>
  <App />
</SWRConfig>
```

## Support

- **Supabase Docs**: https://supabase.com/docs
- **Supabase Discord**: https://discord.supabase.com
- **GitHub Issues**: https://github.com/slowdexus992/staxio-firebase/issues

---

**Migration Status:** Foundation Complete ✅
**Ready for Service Migration:** Yes ✅
**Estimated Time to Complete:** 8-12 hours

---

*Generated with Claude Code - Supabase Migration Assistant*
