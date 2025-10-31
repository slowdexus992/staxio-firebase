# Supabase Migration Status

**Last Updated:** 2025-10-31
**Status:** Foundation Complete + 2 Services Migrated ✅
**Completion:** ~30%

---

## ✅ Completed

### Infrastructure (100%)
- [x] Supabase client setup (`services/supabase.ts`)
- [x] Complete PostgreSQL schema (`supabase-schema.sql`)
- [x] TypeScript database types (`types/database.ts`)
- [x] Environment configuration
- [x] Package dependencies updated
- [x] Documentation complete

### Services Migrated (2/11)
- [x] **productService.ts** - Fully migrated ✅
  - Real-time product subscriptions
  - CRUD operations
  - Batch create
  - UPC linking

- [x] **inventoryService.ts** - Fully migrated ✅
  - Get inventory by product
  - Location queries
  - All inventory items

### What Works Now
- ✅ Supabase connection
- ✅ Product catalog management
- ✅ Inventory queries
- ✅ Real-time product updates
- ✅ Image upload to Supabase Storage

---

## 🚧 In Progress / Remaining

### Critical Services (Must Migrate)

#### 1. **shipmentService.ts** (331 lines) - HIGH PRIORITY
**Status:** Not started
**Complexity:** High (uses Firebase transactions heavily)
**Functions to migrate:**
- `onShipmentsUpdate` - Real-time shipments
- `saveNewShipment` - Create shipments with transactions
- `confirmMultiExit` - Exit items from inventory
- `adjustInventoryQuantity` - Quantity adjustments
- `moveInventoryItem` - Location transfers
- `logActivityEntry` - Activity logging

**Migration approach:**
```typescript
// Replace Firebase transactions with Supabase RPC functions
// Or use sequential operations with error handling
```

#### 2. **workspaceService.ts** (133 lines) - HIGH PRIORITY
**Status:** Not started
**Complexity:** Medium
**Functions to migrate:**
- `onWorkspaceSummaryUpdate`
- `onProductSummariesUpdate`
- `getShelf Content`
- `refreshWorkspaceSummary`

#### 3. **contexts/AuthContext.tsx** - CRITICAL
**Status:** Not started
**Complexity:** High
**Required changes:**
```typescript
// Replace Firebase Auth with Supabase Auth
import { supabase } from '../services/supabase';

// Sign in
const { data, error } = await supabase.auth.signInWithPassword({
  email, password
});

// Sign up
const { data, error } = await supabase.auth.signUp({
  email, password
});

// Sign out
await supabase.auth.signOut();

// Session listener
supabase.auth.onAuthStateChange((event, session) => {
  // Handle auth state
});
```

### Medium Priority Services

#### 4. **chatService.ts** (176 lines)
**Status:** Not started
**Functions:**
- Chat room management
- Message send/receive
- Real-time subscriptions

#### 5. **invoiceService.ts** (168 lines)
**Status:** Not started
**Functions:**
- Invoice CRUD
- Reconciliation operations

#### 6. **userService.ts** (79 lines)
**Status:** Not started
**Functions:**
- User profile management
- Online status tracking

### Low Priority Services

#### 7. **recordingService.ts** (44 lines)
**Status:** Not started
**Note:** Session recording storage

#### 8. **csvService.ts** (42 lines)
**Status:** May not need changes
**Note:** Utility functions, likely Firebase-independent

#### 9. **databaseService.ts** (0 lines)
**Status:** Empty file, can be deleted

---

## 📋 Step-by-Step Migration Plan

### Phase 1: Core Functionality (Next Steps)

1. **Migrate AuthContext** (2-3 hours)
   - This is CRITICAL - nothing works without auth
   - Replace Firebase Auth with Supabase Auth
   - Update login/signup/logout flows
   - Test authentication thoroughly

2. **Migrate shipmentService** (4-5 hours)
   - This is the largest service
   - Replace Firebase transactions
   - Use Supabase RPC functions for complex operations
   - Test shipment creation and inventory updates

3. **Migrate workspaceService** (1-2 hours)
   - Update summary queries
   - Replace real-time listeners

### Phase 2: Secondary Features

4. **Migrate chatService** (2 hours)
   - Real-time messaging
   - Chat room management

5. **Migrate invoiceService** (2 hours)
   - Invoice operations

6. **Migrate userService** (1 hour)
   - User profiles

### Phase 3: Polish & Testing

7. **Update WorkspaceContext** (2-3 hours)
   - This ties everything together
   - Update all service calls

8. **End-to-end testing** (3-4 hours)
   - Test all workflows
   - Fix any bugs

9. **Performance optimization** (1-2 hours)
   - Add indexes if needed
   - Optimize queries

**Total Estimated Time:** 20-25 hours

---

## 🎯 Quick Start for Completing Migration

### Option 1: AI-Assisted (Recommended)

Use Claude or another AI to migrate each service:

```prompt
Migrate this Firebase service to Supabase. Replace:
- Firebase imports with Supabase client
- Firestore queries with Supabase queries
- runTransaction with sequential operations or RPC
- onSnapshot with Supabase realtime subscriptions
- serverTimestamp() with new Date().toISOString()

[Paste service code]
```

### Option 2: Manual Migration

For each service file:

1. **Replace imports:**
```typescript
// Old
import { db } from './firebase';
import { collection, query, ... } from '@firebase/firestore';

// New
import { supabase, _assertSupabaseReady } from './supabase';
```

2. **Replace queries:**
```typescript
// Old (Firebase)
const { docs } = await getDocs(query(collection(db!, 'products')));

// New (Supabase)
const { data } = await supabase.from('products').select('*');
```

3. **Replace transactions:**
```typescript
// Old (Firebase)
await runTransaction(db!, async (transaction) => {
  // operations
});

// New (Supabase) - Sequential operations
try {
  const { data: item1 } = await supabase.from('table1').insert(...);
  const { data: item2 } = await supabase.from('table2').update(...);
} catch (error) {
  // handle rollback if needed
}
```

4. **Replace real-time:**
```typescript
// Old (Firebase)
onSnapshot(query(...), (snapshot) => {
  callback(snapshot.docs.map(processDoc));
});

// New (Supabase)
const subscription = supabase
  .channel('table_changes')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'tablename' },
    () => {
      supabase.from('tablename').select('*').then(({ data }) => callback(data));
    })
  .subscribe();
```

---

## 🔧 Common Patterns

### Pattern 1: Simple Query
```typescript
// Firebase
const snapshot = await getDocs(query(collection(db!, 'products'), where('upc', '==', upc)));
const products = snapshot.docs.map(processDoc);

// Supabase
const { data: products } = await supabase
  .from('products')
  .select('*')
  .eq('upc', upc);
```

### Pattern 2: Real-time Subscription
```typescript
// Firebase
const unsubscribe = onSnapshot(query(...), (snapshot) => {
  callback(snapshot.docs.map(processDoc));
});

// Supabase
const client = _assertSupabaseReady();
client.from('table').select('*').then(({ data }) => callback(data));

const subscription = client
  .channel('changes')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'table' },
    () => {
      client.from('table').select('*').then(({ data }) => callback(data));
    })
  .subscribe();

return () => subscription.unsubscribe();
```

### Pattern 3: Complex Transaction
```typescript
// Firebase
await runTransaction(db!, async (transaction) => {
  const doc1 = await transaction.get(ref1);
  transaction.update(ref1, { ... });
  transaction.set(ref2, { ... });
});

// Supabase - Option A: Sequential
const { data: doc1 } = await supabase.from('table1').select('*').eq('id', id).single();
await supabase.from('table1').update({ ... }).eq('id', id);
await supabase.from('table2').insert({ ... });

// Supabase - Option B: RPC Function (for atomicity)
await supabase.rpc('complex_operation', { params });
```

---

## ⚠️ Known Issues & Solutions

### Issue 1: Column name mismatches
**Problem:** Firebase uses camelCase, Supabase schema uses snake_case
**Solution:** Map fields when querying:
```typescript
const product = {
  ...data,
  lowStockThreshold: data.low_stock_threshold,
  productLowercase: data.product_lowercase
};
```

### Issue 2: Timestamps
**Problem:** Firebase uses `serverTimestamp()`, Supabase uses SQL timestamps
**Solution:**
```typescript
// Instead of serverTimestamp()
created_at: new Date().toISOString()
```

### Issue 3: Document IDs
**Problem:** Firebase uses document IDs as primary keys
**Solution:** Already handled in schema - `upc` is primary key for products, UUID for others

---

## 📊 Migration Checklist

- [x] Database schema created
- [x] Types generated
- [x] Supabase client configured
- [x] productService migrated
- [x] inventoryService migrated
- [ ] shipmentService migrated
- [ ] workspaceService migrated
- [ ] AuthContext migrated
- [ ] chatService migrated
- [ ] invoiceService migrated
- [ ] userService migrated
- [ ] recordingService migrated
- [ ] WorkspaceContext updated
- [ ] Delete firebase.ts
- [ ] End-to-end testing
- [ ] Production deployment

---

## 🆘 Need Help?

1. **Supabase Docs:** https://supabase.com/docs
2. **Migration Guide:** See `SUPABASE_MIGRATION_GUIDE.md`
3. **Quick Start:** See `QUICK_START.md`
4. **GitHub Issues:** https://github.com/slowdexus992/staxio-firebase/issues

---

**Next Action:** Migrate `contexts/AuthContext.tsx` - this is the most critical piece!

Without authentication working, nothing else will function.

---

*This file is auto-updated as migration progresses*
