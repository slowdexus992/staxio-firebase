import { record } from 'rrweb';

// Define a local type to match rrweb's event structure, as the export might be problematic in some environments.
type eventWithTime = {
    type: number;
    data: object;
    timestamp: number;
    delay?: number;
};

let events: eventWithTime[] = [];
let stopFn: (() => void) | null = null;

export function startRecording() {
    // Prevent starting a new recording if one is already active
    if (stopFn) {
        return;
    }
    
    // Reset events array for the new session
    events = [];

    stopFn = record({
        emit(event) {
            events.push(event as eventWithTime);
        },
        // We can add more configuration here if needed,
        // for example, to ignore certain inputs or record canvas elements.
        // recordCanvas: true,
    });
    console.log("Session recording started.");
}

export function stopRecording() {
    if (stopFn) {
        stopFn();
        stopFn = null;
        console.log("Session recording stopped.");
    }
}

export function getEvents(): eventWithTime[] {
    return events;
}
