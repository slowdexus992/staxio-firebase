// Supabase Database Types
// Generated types for TypeScript support

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      products: {
        Row: {
          upc: string
          supplier_code: string | null
          sku: string | null
          product: string
          brand: string
          color: string
          size: string
          price: number | null
          low_stock_threshold: number | null
          units_per_box: number | null
          product_lowercase: string
          image_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          upc: string
          supplier_code?: string | null
          sku?: string | null
          product: string
          brand: string
          color: string
          size: string
          price?: number | null
          low_stock_threshold?: number | null
          units_per_box?: number | null
          product_lowercase?: string
          image_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          upc?: string
          supplier_code?: string | null
          sku?: string | null
          product?: string
          brand?: string
          color?: string
          size?: string
          price?: number | null
          low_stock_threshold?: number | null
          units_per_box?: number | null
          product_lowercase?: string
          image_url?: string | null
          updated_at?: string
        }
      }
      inventory_items: {
        Row: {
          id: string
          upc: string
          quantity: number
          warehouse_id: string | null
          shelf_id: string | null
          level: number | null
          location_key: string | null
          status: 'in_stock' | 'unlocated'
          created_at: string
          shipment_id: string
          price_at_receival: number | null
        }
        Insert: {
          id?: string
          upc: string
          quantity: number
          warehouse_id?: string | null
          shelf_id?: string | null
          level?: number | null
          location_key?: string | null
          status?: 'in_stock' | 'unlocated'
          created_at?: string
          shipment_id: string
          price_at_receival?: number | null
        }
        Update: {
          id?: string
          upc?: string
          quantity?: number
          warehouse_id?: string | null
          shelf_id?: string | null
          level?: number | null
          location_key?: string | null
          status?: 'in_stock' | 'unlocated'
          shipment_id?: string
          price_at_receival?: number | null
        }
      }
      shipments: {
        Row: {
          id: string
          name: string
          created_at: string
          type: 'standard' | 'return'
          items_received: Json
          warehouse_id: string | null
          shelf_id: string | null
          level: number | null
          total_quantity: number
          item_count: number
        }
        Insert: {
          id?: string
          name: string
          created_at?: string
          type?: 'standard' | 'return'
          items_received: Json
          warehouse_id?: string | null
          shelf_id?: string | null
          level?: number | null
          total_quantity: number
          item_count: number
        }
        Update: {
          name?: string
          type?: 'standard' | 'return'
          items_received?: Json
          warehouse_id?: string | null
          shelf_id?: string | null
          level?: number | null
          total_quantity?: number
          item_count?: number
        }
      }
      activity_log: {
        Row: {
          id: string
          timestamp: string
          type: 'entry' | 'exit' | 'adjustment' | 'info'
          description: string
          product_name: string
          upc: string | null
          quantity_change: number
          image_url: string
          user_id: string
          user_name: string
        }
        Insert: {
          id?: string
          timestamp?: string
          type: 'entry' | 'exit' | 'adjustment' | 'info'
          description: string
          product_name: string
          upc?: string | null
          quantity_change: number
          image_url: string
          user_id: string
          user_name: string
        }
        Update: {
          type?: 'entry' | 'exit' | 'adjustment' | 'info'
          description?: string
          product_name?: string
          upc?: string | null
          quantity_change?: number
          image_url?: string
          user_id?: string
          user_name?: string
        }
      }
      user_profiles: {
        Row: {
          uid: string
          first_name: string
          last_name: string
          email: string
          picture: string
          roles: string[]
          last_read_timestamps: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          uid: string
          first_name: string
          last_name: string
          email: string
          picture: string
          roles?: string[]
          last_read_timestamps?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          first_name?: string
          last_name?: string
          email?: string
          picture?: string
          roles?: string[]
          last_read_timestamps?: Json
          updated_at?: string
        }
      }
      online_users: {
        Row: {
          uid: string
          name: string
          email: string
          picture: string
          status: 'online' | 'offline'
          last_seen: string
        }
        Insert: {
          uid: string
          name: string
          email: string
          picture: string
          status?: 'online' | 'offline'
          last_seen?: string
        }
        Update: {
          name?: string
          email?: string
          picture?: string
          status?: 'online' | 'offline'
          last_seen?: string
        }
      }
      chat_rooms: {
        Row: {
          id: string
          name: string
          description: string
          created_at: string
          created_by: string
          last_message_timestamp: string | null
          last_message_text: string | null
          last_message_sender_id: string | null
          type: 'group' | 'dm'
          allowed_roles: string[]
          participant_uids: string[]
          participant_details: Json
        }
        Insert: {
          id?: string
          name: string
          description: string
          created_at?: string
          created_by: string
          last_message_timestamp?: string | null
          last_message_text?: string | null
          last_message_sender_id?: string | null
          type?: 'group' | 'dm'
          allowed_roles?: string[]
          participant_uids?: string[]
          participant_details?: Json
        }
        Update: {
          name?: string
          description?: string
          last_message_timestamp?: string | null
          last_message_text?: string | null
          last_message_sender_id?: string | null
          type?: 'group' | 'dm'
          allowed_roles?: string[]
          participant_uids?: string[]
          participant_details?: Json
        }
      }
      chat_messages: {
        Row: {
          id: string
          room_id: string
          text: string
          timestamp: string
          user_id: string
          user_name: string
          user_picture: string
          type: 'text' | 'action_request' | 'file'
          request_details: Json | null
          attachment: Json | null
          status: 'sending' | 'failed' | null
        }
        Insert: {
          id?: string
          room_id: string
          text: string
          timestamp?: string
          user_id: string
          user_name: string
          user_picture: string
          type?: 'text' | 'action_request' | 'file'
          request_details?: Json | null
          attachment?: Json | null
          status?: 'sending' | 'failed' | null
        }
        Update: {
          text?: string
          type?: 'text' | 'action_request' | 'file'
          request_details?: Json | null
          attachment?: Json | null
          status?: 'sending' | 'failed' | null
        }
      }
      invoices: {
        Row: {
          id: string
          file_name: string
          status: 'pending' | 'in_progress' | 'completed'
          created_at: string
          reconciled_at: string | null
          created_by_uid: string
          created_by_name: string
          reconciled_by_uid: string | null
          reconciled_by_name: string | null
          items: Json
          result: Json | null
        }
        Insert: {
          id?: string
          file_name: string
          status?: 'pending' | 'in_progress' | 'completed'
          created_at?: string
          reconciled_at?: string | null
          created_by_uid: string
          created_by_name: string
          reconciled_by_uid?: string | null
          reconciled_by_name?: string | null
          items: Json
          result?: Json | null
        }
        Update: {
          file_name?: string
          status?: 'pending' | 'in_progress' | 'completed'
          reconciled_at?: string | null
          reconciled_by_uid?: string | null
          reconciled_by_name?: string | null
          items?: Json
          result?: Json | null
        }
      }
      product_summaries: {
        Row: {
          id: string
          total_quantity: number
          updated_at: string
        }
        Insert: {
          id: string
          total_quantity?: number
          updated_at?: string
        }
        Update: {
          total_quantity?: number
          updated_at?: string
        }
      }
      workspace_summaries: {
        Row: {
          id: string
          total_inventory_value: number
          total_item_count: number
          product_variety_count: number
          updated_at: string
        }
        Insert: {
          id: string
          total_inventory_value?: number
          total_item_count?: number
          product_variety_count?: number
          updated_at?: string
        }
        Update: {
          total_inventory_value?: number
          total_item_count?: number
          product_variety_count?: number
          updated_at?: string
        }
      }
      location_summaries: {
        Row: {
          id: string
          item_count: number
          product_upcs: string[]
          updated_at: string
        }
        Insert: {
          id: string
          item_count?: number
          product_upcs?: string[]
          updated_at?: string
        }
        Update: {
          item_count?: number
          product_upcs?: string[]
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}
