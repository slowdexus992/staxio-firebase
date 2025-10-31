#!/usr/bin/env node

/**
 * Supabase Setup Script
 * This script helps set up your Supabase database using the MCP server
 */

import { readFileSync } from 'fs';
import { resolve } from 'path';

const SUPABASE_ACCESS_TOKEN = 'sbp_fe37593300e11323bb0c599d37707fad47c4d78d';

console.log('🚀 Staxio Supabase Setup Script\n');

// Instructions for manual setup
console.log('📋 Setup Instructions:\n');
console.log('1. Visit https://supabase.com/dashboard');
console.log('2. Find your project');
console.log('3. Go to Project Settings > API');
console.log('4. Copy the following values:\n');
console.log('   - Project URL (e.g., https://xxxxx.supabase.co)');
console.log('   - anon public key (starts with "eyJ...")\n');

console.log('5. Create/update .env.local with:');
console.log('   SUPABASE_URL=<your-project-url>');
console.log('   SUPABASE_ANON_KEY=<your-anon-key>\n');

console.log('6. Run the database schema:');
console.log('   - Open Supabase Dashboard > SQL Editor');
console.log('   - Copy contents of supabase-schema.sql');
console.log('   - Paste and run in SQL Editor\n');

console.log('7. Create storage bucket:');
console.log('   - Go to Storage in dashboard');
console.log('   - Create new bucket named "images"');
console.log('   - Enable public access\n');

console.log('✅ After completing these steps, run: npm run dev\n');

// Read the schema file
const schemaPath = resolve(process.cwd(), 'supabase-schema.sql');
try {
  const schema = readFileSync(schemaPath, 'utf8');
  console.log(`📄 Database schema ready (${schema.split('\n').length} lines)`);
  console.log('   Location: supabase-schema.sql\n');
} catch (error) {
  console.error('❌ Could not find supabase-schema.sql');
  console.error('   Make sure you are in the project root directory\n');
}

console.log('💡 Tip: Use the Supabase CLI for automated setup:');
console.log('   npm install -g supabase');
console.log('   supabase init');
console.log('   supabase db push\n');
