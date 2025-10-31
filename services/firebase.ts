import { initializeApp, getApps, getApp, type FirebaseApp } from '@firebase/app';
import { getAuth, type Auth } from '@firebase/auth';
import { initializeFirestore, getFirestore, persistentLocalCache, type Firestore, Timestamp, type QuerySnapshot, type DocumentSnapshot } from '@firebase/firestore';
import { getStorage, type FirebaseStorage, ref, uploadString, getDownloadURL } from '@firebase/storage';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;
let firebaseInitializationError: string | null = null;

try {
    if (!process.env.FIREBASE_CONFIG) {
        throw new Error("Firebase configuration is missing. Please set the FIREBASE_CONFIG environment variable.");
    }
    const firebaseConfig = JSON.parse(process.env.FIREBASE_CONFIG);
    
    if (!getApps().length) {
        app = initializeApp(firebaseConfig);
        initializeFirestore(app, {
            localCache: persistentLocalCache({}),
        });
    } else {
        app = getApp();
    }
    
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);

} catch (e) {
    console.error("Firebase initialization failed:", e);
    app = null;
    auth = null;
    db = null;
    storage = null;
    firebaseInitializationError = (e instanceof Error)
        ? `Firebase initialization failed: ${e.message}. Check the FIREBASE_CONFIG environment variable.`
        : "An unknown error occurred during Firebase initialization.";
}


export { auth, db, storage, firebaseInitializationError };

// --- Helper Functions ---
export const _assertFirebaseReady = (): void => {
    if (firebaseInitializationError) throw new Error(firebaseInitializationError);
    if (!db || !auth || !storage) throw new Error("Firebase services are not available.");
}

export function sanitizeForFirestore(obj: object): { [key: string]: any } {
    const sanitizedObj: { [key: string]: any } = { ...obj };
    Object.keys(sanitizedObj).forEach(key => {
        if (sanitizedObj[key] === undefined) {
            delete sanitizedObj[key];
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

export function processDoc(doc: DocumentSnapshot): any {
    const data = doc.data();
    if (!data) return null;

    // Convert all Timestamps to ISO strings
    for (const key in data) {
        if (data[key] instanceof Timestamp) {
            data[key] = data[key].toDate().toISOString();
        }
    }
    return { id: doc.id, ...data };
}

// --- Image Storage ---
export async function uploadImage(dataUrl: string): Promise<string> {
    try {
        _assertFirebaseReady();

        if (!dataUrl || typeof dataUrl !== 'string') {
            throw new Error('Invalid image data provided.');
        }

        const compressedDataUrl = await compressImage(dataUrl);
        const timestamp = Date.now();
        const randomId = Math.random().toString(36).substring(2, 15);
        const imageId = `${timestamp}_${randomId}`;
        const storagePath = `images/${imageId}.webp`;
        const storageRef = ref(storage!, storagePath);

        await uploadString(storageRef, compressedDataUrl, 'data_url');
        const downloadURL = await getDownloadURL(storageRef);

        return downloadURL;
    } catch (error) {
        console.error('Image upload failed:', error);
        throw new Error(`Failed to upload image: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}