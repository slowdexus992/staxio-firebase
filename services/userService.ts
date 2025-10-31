
import { db } from './firebase';
import { collection, query, doc, getDoc, setDoc, updateDoc, onSnapshot, getDocs, orderBy } from '@firebase/firestore';
import { processDoc } from './firebase';
import { type UserProfile, type OnlineUser } from '../types';

const COLLECTIONS = {
    USERS: 'users',
    PRESENCE: 'presence'
};

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
    const docRef = doc(db!, COLLECTIONS.USERS, uid);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? processDoc(docSnap) as UserProfile : null;
}

export async function createUserProfile(profile: Omit<UserProfile, 'roles' | 'lastReadTimestamps'>): Promise<void> {
    const userRef = doc(db!, COLLECTIONS.USERS, profile.uid);
    await setDoc(userRef, { ...profile, roles: ['associate'], lastReadTimestamps: {} });
}

export async function getAllUserProfiles(): Promise<UserProfile[]> {
    const usersRef = collection(db!, COLLECTIONS.USERS);
    const snapshot = await getDocs(usersRef);
    return snapshot.docs.map(processDoc) as UserProfile[];
}

export async function updateUserRoles(uid: string, roles: string[]): Promise<void> {
    const userRef = doc(db!, COLLECTIONS.USERS, uid);
    await updateDoc(userRef, { roles });
}

export async function setUserOnline(uid: string, name: string, email: string, picture: string): Promise<void> {
    const presenceRef = doc(db!, COLLECTIONS.PRESENCE, uid);
    await setDoc(presenceRef, {
        uid, name, email, picture,
        status: 'online',
        lastSeen: new Date()
    }, { merge: true });
}

export async function setUserOffline(uid: string): Promise<void> {
    const presenceRef = doc(db!, COLLECTIONS.PRESENCE, uid);
    await updateDoc(presenceRef, {
        status: 'offline',
        lastSeen: new Date()
    }).catch(() => {});
}

export function onPresenceUpdate(callback: (users: OnlineUser[]) => void): () => void {
    const q = query(collection(db!, COLLECTIONS.PRESENCE), orderBy("lastSeen", "desc"));
    return onSnapshot(q, (snapshot) => {
        const now = Date.now();
        const PRESENCE_TIMEOUT = 2 * 60 * 1000; // 2 minutes

        const allUsers = snapshot.docs.map(doc => {
            const user = processDoc(doc) as OnlineUser;
            const lastSeenTimestamp = user.lastSeen ? new Date(user.lastSeen).getTime() : 0;
            const finalStatus: 'online' | 'offline' = (user.status === 'online' && (now - lastSeenTimestamp < PRESENCE_TIMEOUT)) ? 'online' : 'offline';
            return { ...user, status: finalStatus };
        });

        const sortedUsers = allUsers.sort((a, b) => {
            if (a.status === 'online' && b.status !== 'online') return -1;
            if (a.status !== 'online' && b.status === 'online') return 1;
            return a.name.localeCompare(b.name);
        });

        callback(sortedUsers);
    });
}

export async function updateUserLastReadTimestamp(uid: string, roomId: string): Promise<void> {
    const userRef = doc(db!, COLLECTIONS.USERS, uid);
    await updateDoc(userRef, {
        [`lastReadTimestamps.${roomId}`]: new Date().toISOString()
    });
}
