-- Staxio Supabase Database Schema
-- Run this script in your Supabase SQL Editor to create all tables

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================
-- PRODUCTS TABLE
-- ==============================================
CREATE TABLE IF NOT EXISTS products (
    upc TEXT PRIMARY KEY,
    supplier_code TEXT,
    sku TEXT,
    product TEXT NOT NULL,
    brand TEXT NOT NULL,
    color TEXT NOT NULL,
    size TEXT NOT NULL,
    price DECIMAL(10, 2),
    low_stock_threshold INTEGER,
    units_per_box INTEGER DEFAULT 1,
    product_lowercase TEXT NOT NULL,
    image_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for case-insensitive search
CREATE INDEX IF NOT EXISTS idx_products_product_lowercase ON products(product_lowercase);
CREATE INDEX IF NOT EXISTS idx_products_supplier_code ON products(supplier_code);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);

-- ==============================================
-- INVENTORY ITEMS TABLE
-- ==============================================
CREATE TABLE IF NOT EXISTS inventory_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    upc TEXT NOT NULL REFERENCES products(upc) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 0,
    warehouse_id TEXT,
    shelf_id TEXT,
    level INTEGER,
    location_key TEXT,
    status TEXT NOT NULL DEFAULT 'unlocated' CHECK (status IN ('in_stock', 'unlocated')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    shipment_id UUID NOT NULL,
    price_at_receival DECIMAL(10, 2)
);

CREATE INDEX IF NOT EXISTS idx_inventory_items_upc ON inventory_items(upc);
CREATE INDEX IF NOT EXISTS idx_inventory_items_location_key ON inventory_items(location_key);
CREATE INDEX IF NOT EXISTS idx_inventory_items_status ON inventory_items(status);
CREATE INDEX IF NOT EXISTS idx_inventory_items_shipment ON inventory_items(shipment_id);

-- ==============================================
-- SHIPMENTS TABLE
-- ==============================================
CREATE TABLE IF NOT EXISTS shipments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    type TEXT DEFAULT 'standard' CHECK (type IN ('standard', 'return')),
    items_received JSONB NOT NULL,
    warehouse_id TEXT,
    shelf_id TEXT,
    level INTEGER,
    total_quantity INTEGER NOT NULL DEFAULT 0,
    item_count INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_shipments_created_at ON shipments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_shipments_type ON shipments(type);

-- ==============================================
-- ACTIVITY LOG TABLE
-- ==============================================
CREATE TABLE IF NOT EXISTS activity_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    type TEXT NOT NULL CHECK (type IN ('entry', 'exit', 'adjustment', 'info')),
    description TEXT NOT NULL,
    product_name TEXT NOT NULL,
    upc TEXT,
    quantity_change INTEGER NOT NULL,
    image_url TEXT NOT NULL,
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_activity_log_timestamp ON activity_log(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_activity_log_type ON activity_log(type);
CREATE INDEX IF NOT EXISTS idx_activity_log_upc ON activity_log(upc);

-- ==============================================
-- USER PROFILES TABLE
-- ==============================================
CREATE TABLE IF NOT EXISTS user_profiles (
    uid TEXT PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    picture TEXT NOT NULL,
    roles TEXT[] DEFAULT ARRAY['user']::TEXT[],
    last_read_timestamps JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON user_profiles(email);

-- ==============================================
-- ONLINE USERS TABLE (for presence tracking)
-- ==============================================
CREATE TABLE IF NOT EXISTS online_users (
    uid TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    picture TEXT NOT NULL,
    status TEXT DEFAULT 'offline' CHECK (status IN ('online', 'offline')),
    last_seen TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_online_users_status ON online_users(status);

-- ==============================================
-- CHAT ROOMS TABLE
-- ==============================================
CREATE TABLE IF NOT EXISTS chat_rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by TEXT NOT NULL,
    last_message_timestamp TIMESTAMPTZ,
    last_message_text TEXT,
    last_message_sender_id TEXT,
    type TEXT DEFAULT 'group' CHECK (type IN ('group', 'dm')),
    allowed_roles TEXT[] DEFAULT ARRAY[]::TEXT[],
    participant_uids TEXT[] DEFAULT ARRAY[]::TEXT[],
    participant_details JSONB DEFAULT '{}'::JSONB
);

CREATE INDEX IF NOT EXISTS idx_chat_rooms_type ON chat_rooms(type);
CREATE INDEX IF NOT EXISTS idx_chat_rooms_last_message ON chat_rooms(last_message_timestamp DESC);

-- ==============================================
-- CHAT MESSAGES TABLE
-- ==============================================
CREATE TABLE IF NOT EXISTS chat_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    user_picture TEXT NOT NULL,
    type TEXT DEFAULT 'text' CHECK (type IN ('text', 'action_request', 'file')),
    request_details JSONB,
    attachment JSONB,
    status TEXT CHECK (status IN ('sending', 'failed'))
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_room ON chat_messages(room_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user ON chat_messages(user_id);

-- ==============================================
-- INVOICES TABLE
-- ==============================================
CREATE TABLE IF NOT EXISTS invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    file_name TEXT NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    reconciled_at TIMESTAMPTZ,
    created_by_uid TEXT NOT NULL,
    created_by_name TEXT NOT NULL,
    reconciled_by_uid TEXT,
    reconciled_by_name TEXT,
    items JSONB NOT NULL,
    result JSONB
);

CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_created_at ON invoices(created_at DESC);

-- ==============================================
-- PRODUCT SUMMARIES TABLE (for aggregated data)
-- ==============================================
CREATE TABLE IF NOT EXISTS product_summaries (
    id TEXT PRIMARY KEY,
    total_quantity INTEGER DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================
-- WORKSPACE SUMMARIES TABLE
-- ==============================================
CREATE TABLE IF NOT EXISTS workspace_summaries (
    id TEXT PRIMARY KEY,
    total_inventory_value DECIMAL(15, 2) DEFAULT 0,
    total_item_count INTEGER DEFAULT 0,
    product_variety_count INTEGER DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default workspace summary
INSERT INTO workspace_summaries (id, total_inventory_value, total_item_count, product_variety_count)
VALUES ('main', 0, 0, 0)
ON CONFLICT (id) DO NOTHING;

-- ==============================================
-- LOCATION SUMMARIES TABLE
-- ==============================================
CREATE TABLE IF NOT EXISTS location_summaries (
    id TEXT PRIMARY KEY,
    item_count INTEGER DEFAULT 0,
    product_upcs TEXT[] DEFAULT ARRAY[]::TEXT[],
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================

-- Enable RLS on all tables
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE online_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_summaries ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read/write (customize these based on your needs)
CREATE POLICY "Allow authenticated users full access to products" ON products
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users full access to inventory_items" ON inventory_items
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users full access to shipments" ON shipments
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users full access to activity_log" ON activity_log
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow users to read and update their own profile" ON user_profiles
    FOR ALL USING (auth.uid()::text = uid);

CREATE POLICY "Allow authenticated users to read all profiles" ON user_profiles
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users full access to online_users" ON online_users
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users full access to chat_rooms" ON chat_rooms
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users full access to chat_messages" ON chat_messages
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users full access to invoices" ON invoices
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read summaries" ON product_summaries
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read workspace_summaries" ON workspace_summaries
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read location_summaries" ON location_summaries
    FOR SELECT USING (auth.role() = 'authenticated');

-- ==============================================
-- FUNCTIONS AND TRIGGERS
-- ==============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON user_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_product_summaries_updated_at BEFORE UPDATE ON product_summaries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_workspace_summaries_updated_at BEFORE UPDATE ON workspace_summaries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_location_summaries_updated_at BEFORE UPDATE ON location_summaries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ==============================================
-- STORAGE BUCKETS
-- ==============================================

-- Create storage bucket for images (run this in Supabase Dashboard or via API)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('images', 'images', true);

-- Storage policies for images bucket
-- CREATE POLICY "Allow authenticated users to upload images" ON storage.objects
--     FOR INSERT TO authenticated WITH CHECK (bucket_id = 'images');

-- CREATE POLICY "Allow public read access to images" ON storage.objects
--     FOR SELECT USING (bucket_id = 'images');
