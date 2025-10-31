#!/usr/bin/env node

/**
 * Supabase Migration Runner
 * Executes the database schema on your Supabase project
 *
 * Usage: node scripts/run-migrations.js
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { resolve } from 'path';

// ⚠️ IMPORTANT: Replace these with your actual values from Supabase Dashboard
const SUPABASE_URL = process.env.SUPABASE_URL || 'YOUR_PROJECT_URL_HERE';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'YOUR_SERVICE_ROLE_KEY_HERE';

if (SUPABASE_URL === 'YOUR_PROJECT_URL_HERE' || SUPABASE_SERVICE_ROLE_KEY === 'YOUR_SERVICE_ROLE_KEY_HERE') {
  console.error('❌ Error: Please set your Supabase credentials');
  console.error('\nYou can either:');
  console.error('1. Set environment variables:');
  console.error('   export SUPABASE_URL="https://your-project.supabase.co"');
  console.error('   export SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"');
  console.error('\n2. Or edit this file directly (not recommended for production)');
  console.error('\nGet your credentials from:');
  console.error('https://supabase.com/dashboard > Project Settings > API\n');
  process.exit(1);
}

console.log('🚀 Starting Supabase Migration...\n');

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function runMigration() {
  try {
    // Read the schema file
    const schemaPath = resolve(process.cwd(), 'supabase-schema.sql');
    console.log('📄 Reading schema file...');
    const schema = readFileSync(schemaPath, 'utf8');

    console.log(`   Found ${schema.split('\n').length} lines of SQL\n`);

    // Note: Supabase JS client doesn't directly support running arbitrary SQL
    // You need to use the Supabase Management API or CLI for this
    console.log('⚠️  Direct SQL execution requires using:');
    console.log('1. Supabase Dashboard SQL Editor (recommended)');
    console.log('2. Supabase CLI with: supabase db push');
    console.log('3. Management API\n');

    console.log('📋 Manual Steps:');
    console.log('1. Open: https://supabase.com/dashboard/project/YOUR_PROJECT/sql');
    console.log('2. Copy the contents of supabase-schema.sql');
    console.log('3. Paste into the SQL Editor');
    console.log('4. Click "Run"\n');

    // Test connection
    console.log('✅ Testing connection...');
    const { data, error } = await supabase
      .from('workspace_summaries')
      .select('*')
      .limit(1);

    if (error) {
      if (error.message.includes('does not exist')) {
        console.log('   ⚠️  Tables not yet created - please run the schema SQL\n');
      } else {
        console.error('   ❌ Connection error:', error.message, '\n');
      }
    } else {
      console.log('   ✅ Connection successful!');
      console.log('   ✅ Tables are accessible\n');
    }

    // Create storage bucket
    console.log('📦 Checking storage bucket...');
    const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();

    if (bucketsError) {
      console.error('   ❌ Could not check buckets:', bucketsError.message);
    } else {
      const imagesBucket = buckets.find(b => b.name === 'images');
      if (imagesBucket) {
        console.log('   ✅ Images bucket already exists\n');
      } else {
        console.log('   ⚠️  Images bucket not found');
        console.log('   Create it manually in Storage section\n');
      }
    }

    console.log('🎉 Migration check complete!\n');

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  }
}

runMigration();
