import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

let supabase: SupabaseClient<Database> | null = null;
let supabaseInitializationError: string | null = null;

try {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error("Supabase configuration is missing. Please set SUPABASE_URL and SUPABASE_ANON_KEY environment variables.");
    }

    supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
        auth: {
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true
        },
        db: {
            schema: 'public'
        },
        global: {
            headers: {
                'x-application-name': 'staxio'
            }
        }
    });

} catch (e) {
    console.error("Supabase initialization failed:", e);
    supabase = null;
    supabaseInitializationError = (e instanceof Error)
        ? `Supabase initialization failed: ${e.message}. Check the SUPABASE_URL and SUPABASE_ANON_KEY environment variables.`
        : "An unknown error occurred during Supabase initialization.";
}

export { supabase, supabaseInitializationError };

// --- Helper Functions ---
export const _assertSupabaseReady = (): SupabaseClient<Database> => {
    if (supabaseInitializationError) throw new Error(supabaseInitializationError);
    if (!supabase) throw new Error("Supabase client is not available.");
    return supabase;
}

export function sanitizeForDatabase<T extends Record<string, any>>(obj: T): Partial<T> {
    const sanitizedObj: Partial<T> = { ...obj };
    Object.keys(sanitizedObj).forEach(key => {
        if (sanitizedObj[key as keyof T] === undefined) {
            delete sanitizedObj[key as keyof T];
        }
    });
    return sanitizedObj;
}

async function compressImage(dataUrl: string, maxWidth = 800, quality = 0.8): Promise<string> {
    return new Promise((resolve, reject) => {
        if (!dataUrl || typeof dataUrl !== 'string') {
            return reject(new Error('Invalid data URL provided for image compression.'));
        }

        const img = new Image();
        img.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                if (!ctx) return reject(new Error('Canvas context not available.'));

                let { width, height } = img;
                if (width > height) {
                    if (width > maxWidth) {
                        height *= (maxWidth / width);
                        width = maxWidth;
                    }
                } else if (height > maxWidth) {
                    width *= (maxWidth / height);
                    height = maxWidth;
                }

                canvas.width = Math.round(width);
                canvas.height = Math.round(height);
                ctx.drawImage(img, 0, 0, width, height);

                const compressedDataUrl = canvas.toDataURL('image/webp', quality);
                resolve(compressedDataUrl);
            } catch (error) {
                reject(new Error(`Image compression failed: ${error instanceof Error ? error.message : 'Unknown error'}`));
            }
        };
        img.onerror = () => reject(new Error('Failed to load image for compression.'));
        img.src = dataUrl;
    });
}

// --- Image Storage ---
export async function uploadImage(dataUrl: string, bucket: string = 'images'): Promise<string> {
    try {
        const client = _assertSupabaseReady();

        if (!dataUrl || typeof dataUrl !== 'string') {
            throw new Error('Invalid image data provided.');
        }

        const compressedDataUrl = await compressImage(dataUrl);

        // Convert data URL to blob
        const response = await fetch(compressedDataUrl);
        const blob = await response.blob();

        const timestamp = Date.now();
        const randomId = Math.random().toString(36).substring(2, 15);
        const fileName = `${timestamp}_${randomId}.webp`;
        const filePath = `${fileName}`;

        const { data, error } = await client.storage
            .from(bucket)
            .upload(filePath, blob, {
                contentType: 'image/webp',
                cacheControl: '3600',
                upsert: false
            });

        if (error) {
            throw new Error(`Storage upload failed: ${error.message}`);
        }

        // Get public URL
        const { data: { publicUrl } } = client.storage
            .from(bucket)
            .getPublicUrl(filePath);

        return publicUrl;
    } catch (error) {
        console.error('Image upload failed:', error);
        throw new Error(`Failed to upload image: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

// --- Helper to convert Firestore-style queries to Supabase ---
export function processTimestamp(timestamp: string | Date): string {
    if (typeof timestamp === 'string') return timestamp;
    return timestamp.toISOString();
}

// --- Real-time subscription helper ---
export function subscribeToTable<T>(
    tableName: string,
    callback: (data: T[]) => void,
    onError: (error: Error) => void,
    filter?: { column: string; value: any }
) {
    const client = _assertSupabaseReady();

    let query = client
        .from(tableName)
        .select('*');

    if (filter) {
        query = query.eq(filter.column, filter.value);
    }

    const subscription = query.on('*', (payload) => {
        // Fetch all data when any change occurs
        client
            .from(tableName)
            .select('*')
            .then(({ data, error }) => {
                if (error) {
                    onError(new Error(`Subscription error: ${error.message}`));
                } else {
                    callback(data as T[]);
                }
            });
    }).subscribe();

    return () => {
        subscription.unsubscribe();
    };
}
