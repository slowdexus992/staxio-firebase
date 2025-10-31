

import { db, storage } from './firebase';
import { collection, query, doc, getDoc, setDoc, updateDoc, onSnapshot, orderBy, limit, addDoc, deleteDoc, where, writeBatch, arrayUnion, type QuerySnapshot } from '@firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from '@firebase/storage';
import { v4 as uuidv4 } from 'uuid';
import { processDoc, sanitizeForFirestore } from './firebase';
import { type ChatRoom, type ChatMessage, type OnlineUser, type StaxioUser, type FileAttachment, type ActionResponse } from '../types';

const COLLECTIONS = {
    CHAT_ROOMS: 'chatRooms',
    MESSAGES: 'messages',
};

export function onUserChatRoomsUpdate(user: StaxioUser, callback: (rooms: ChatRoom[]) => void): () => void {
    const roomsRef = collection(db!, COLLECTIONS.CHAT_ROOMS);
    const allRooms = new Map<string, ChatRoom>();

    const updateAndCallback = () => {
        const sortedRooms = Array.from(allRooms.values()).sort((a,b) => 
            (b.lastMessageTimestamp || b.createdAt).localeCompare(a.lastMessageTimestamp || a.createdAt)
        );
        callback(sortedRooms);
    };

    const processSnapshotChanges = (snapshot: QuerySnapshot) => {
        snapshot.docChanges().forEach((change) => {
            if (change.type === "removed") {
                allRooms.delete(change.doc.id);
            } else {
                allRooms.set(change.doc.id, processDoc(change.doc));
            }
        });
        updateAndCallback();
    };

    const dmsQuery = query(roomsRef, where('type', '==', 'dm'), where('participantUids', 'array-contains', user.uid));
    const publicQuery = query(roomsRef, where('type', '==', 'group'), where('allowedRoles', '==', []));
    
    const listeners: (()=>void)[] = [
        onSnapshot(dmsQuery, {
            next: processSnapshotChanges,
            error: (err) => console.error(err)
        }),
        onSnapshot(publicQuery, {
            next: processSnapshotChanges,
            error: (err) => console.error(err)
        })
    ];

    if (user.roles && user.roles.length > 0) {
        const privateQuery = query(roomsRef, where('type', '==', 'group'), where('allowedRoles', 'array-contains-any', user.roles));
        listeners.push(onSnapshot(privateQuery, {
            next: processSnapshotChanges,
            error: (err) => console.error(err)
        }));
    }
    
    return () => listeners.forEach(unsub => unsub());
}

export async function createChatRoom(roomData: Omit<ChatRoom, 'id' | 'createdAt'>): Promise<void> {
    const roomsRef = collection(db!, COLLECTIONS.CHAT_ROOMS);
    await addDoc(roomsRef, {
        ...roomData,
        createdAt: new Date().toISOString(),
    });
}

export async function getOrCreateDirectChat(currentUser: StaxioUser, otherUser: OnlineUser): Promise<ChatRoom> {
    const participantIds = [currentUser.uid, otherUser.uid].sort();
    const dmRoomId = participantIds.join('_');
    const roomRef = doc(db!, COLLECTIONS.CHAT_ROOMS, dmRoomId);
    const roomSnap = await getDoc(roomRef);

    if (roomSnap.exists()) {
        return processDoc(roomSnap) as ChatRoom;
    } else {
        const newRoomData: Omit<ChatRoom, 'id' | 'createdAt'> = {
            name: `${currentUser.name} & ${otherUser.name}`,
            description: `Direct message between ${currentUser.name} and ${otherUser.name}`,
            type: 'dm',
            allowedRoles: [],
            createdBy: currentUser.uid,
            participantUids: participantIds,
            participantDetails: {
                [currentUser.uid]: { name: currentUser.name, picture: currentUser.picture || '' },
                [otherUser.uid]: { name: otherUser.name, picture: otherUser.picture || '' }
            }
        };
        await setDoc(roomRef, { ...newRoomData, createdAt: new Date().toISOString() });
        const newSnap = await getDoc(roomRef);
        return processDoc(newSnap) as ChatRoom;
    }
}

export async function updateChatRoom(roomId: string, data: Partial<Pick<ChatRoom, 'name' | 'description' | 'allowedRoles'>>): Promise<void> {
    await updateDoc(doc(db!, COLLECTIONS.CHAT_ROOMS, roomId), data);
}

export async function deleteChatRoom(roomId: string): Promise<void> {
    await deleteDoc(doc(db!, COLLECTIONS.CHAT_ROOMS, roomId));
}

export function onMessagesUpdate(roomId: string, callback: (messages: ChatMessage[]) => void, onError?: (error: Error) => void): () => void {
    const messagesRef = collection(db!, COLLECTIONS.CHAT_ROOMS, roomId, COLLECTIONS.MESSAGES);
    const q = query(messagesRef, orderBy('timestamp', 'asc'), limit(100));
    return onSnapshot(q, (snapshot) => {
        const messages = snapshot.docs.map(processDoc) as ChatMessage[];
        callback(messages);
    }, onError);
}

export async function sendMessage(roomId: string, messageData: Omit<ChatMessage, 'id' | 'timestamp'>): Promise<void> {
    const messagesRef = collection(db!, COLLECTIONS.CHAT_ROOMS, roomId, COLLECTIONS.MESSAGES);
    const roomRef = doc(db!, COLLECTIONS.CHAT_ROOMS, roomId);
    const batch = writeBatch(db!);
    const newMessageRef = doc(messagesRef);
    
    let lastMessageText = messageData.text;
    if (messageData.type === 'action_request') {
        lastMessageText = `[Request] ${messageData.requestDetails?.title || messageData.text}`;
    } else if (messageData.type === 'file' && messageData.attachment) {
        lastMessageText = `📎 ${messageData.attachment.name}`;
    }

    batch.set(newMessageRef, { ...messageData, timestamp: new Date().toISOString() });
    batch.update(roomRef, {
        lastMessageText,
        lastMessageTimestamp: new Date().toISOString(),
        lastMessageSenderId: messageData.userId
    });
    await batch.commit();
}

export async function updateActionRequestStatus(roomId: string, messageId: string, user: StaxioUser): Promise<void> {
    const messageRef = doc(db!, COLLECTIONS.CHAT_ROOMS, roomId, COLLECTIONS.MESSAGES, messageId);
    await updateDoc(messageRef, {
        'requestDetails.status': 'complete',
        'requestDetails.completedBy': { uid: user.uid, name: user.name },
        'requestDetails.completedAt': new Date().toISOString(),
    });
}

export async function addResponseToActionRequest(
    roomId: string, 
    messageId: string, 
    responseData: { text?: string; attachment?: FileAttachment; userId: string; userName: string; }
): Promise<void> {
    const messageRef = doc(db!, COLLECTIONS.CHAT_ROOMS, roomId, COLLECTIONS.MESSAGES, messageId);
    
    const newResponse: ActionResponse = {
        id: uuidv4(),
        timestamp: new Date().toISOString(),
        ...responseData
    };
    
    await updateDoc(messageRef, {
        'requestDetails.responses': arrayUnion(newResponse)
    });
}

export async function uploadFileForChat(file: File, roomId: string): Promise<FileAttachment> {
    const filePath = `chat_attachments/${roomId}/${Date.now()}_${file.name}`;
    const storageRef = ref(storage!, filePath);
    
    await uploadBytes(storageRef, file);
    const url = await getDownloadURL(storageRef);

    return {
        url,
        name: file.name,
        mimeType: file.type,
        size: file.size,
    };
}
