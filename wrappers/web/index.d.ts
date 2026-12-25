export const EVENT_RAW: 0;
export const EVENT_OVERLAY: 1;
export const EVENT_PEER_CONNECTED: 2;
export const EVENT_PEER_DISCONNECTED: 3;
export const EVENT_NEIGHBORS: 4;
export const EVENT_AOI_ENTERED: 5;
export const EVENT_AOI_LEFT: 6;
export const EVENT_NODE_POSITION_UPDATED: 7;
export const EVENT_AOI_NODES: 8;
export const EVENT_ALL_CONNECTIONS_LOST: 9;
export const EVENT_ROOM_JOINED: 10;
export const EVENT_ROOM_JOIN_FAILED: 11;
export const EVENT_ROOM_LEFT: 12;
export const MEDIA_EVENT_TRACK_ADDED: 100;
export const MEDIA_EVENT_TRACK_REMOVED: 101;
export const DELIVERY_RELIABLE: 0;
export const DELIVERY_UNRELIABLE_ORDERED: 1;
export const DELIVERY_UNRELIABLE: 2;
/** Fully reliable, unordered; falls back to reliable ordered on unsupported peers. */
export const DELIVERY_RELIABLE_UNORDERED: 3;
export const DEFAULT_SIGNALING_URL: string;
export const DEFAULT_NOSTR_RELAY_URL: string;
export function defaultConfig(): Record<string, unknown>;
export function getVersion(): Promise<string>;
/** Returns the engine's build information as a JSON string. */
export function getBuildInfo(): Promise<string>;
/** Configure logging before the first node initialization. */
export function setLogLevel(level: string): Promise<boolean>;

export function storage_add(name: string, data: Uint8Array): Promise<string>;
export function storage_get(rootCid: string): Promise<Uint8Array>;
export function storage_add_at(name: string, data: Uint8Array, x: number, y: number, z: number): Promise<string>;
export function storage_pin(rootCid: string): Promise<void>;
export function storage_unpin(rootCid: string): Promise<void>;
export function storage_is_pinned(rootCid: string): Promise<boolean>;
export function storage_add_pinned(name: string, data: Uint8Array): Promise<string>;
/**
 * Like `storage_add`, but takes ownership of `data`'s entire backing ArrayBuffer
 * without copying: the buffer (and every view of it) is detached before this returns.
 * Only the view's bytes are stored. Rejects if the buffer is shared, already detached
 * or not transferable; never falls back to a copy. Ownership is consumed even if the
 * asynchronous write later fails. Requires mistlib 0.8.0-beta.10.
 */
export function storage_add_owned(name: string, data: Uint8Array): Promise<string>;
/** Ownership-taking variant of `storage_add_pinned`; see `storage_add_owned`. */
export function storage_add_pinned_owned(name: string, data: Uint8Array): Promise<string>;
export function storage_kv_set(key: string, data: Uint8Array): Promise<void>;
export function storage_kv_get(key: string): Promise<Uint8Array | undefined>;
export function storage_kv_delete(key: string): Promise<void>;

export type DeliveryMethod =
    | typeof DELIVERY_RELIABLE
    | typeof DELIVERY_UNRELIABLE_ORDERED
    | typeof DELIVERY_UNRELIABLE
    | typeof DELIVERY_RELIABLE_UNORDERED;

export interface MediaEventPayload {
    fromId: string;
    trackId: string;
    kind: string;
    track: MediaStreamTrack;
    stream?: MediaStream;
}

export interface LocalTrackOptions {
    enabled?: boolean;
    publish?: boolean;
    stopPrevious?: boolean;
    prefix?: string;
}

export interface LocalTrackEncoding {
    /** Positive integer; omit to clear the limit. */
    maxBitrateBps?: number | null;
    /** Finite and positive; omit to clear the limit. */
    maxFramerate?: number | null;
    /** Omit to leave the current preference unchanged. */
    degradationPreference?: 'maintain-framerate' | 'maintain-resolution' | 'balanced' | null;
}

export interface MistNodeOptions {
    signalingUrl?: string;
    config?: string | Record<string, unknown>;
    [key: string]: unknown;
}

export class MistNode {
    constructor(nodeId: string, signalingUrlOrOptions?: string | MistNodeOptions);

    init(): Promise<void>;
    onEvent(handler: (eventType: number, fromId: string, payload: unknown, roomId: string) => void): void;
    onRawMessage(handler: (fromId: string, payload: Uint8Array, roomId: string) => void): void;
    onMediaEvent(handler: (eventType: number, payload: MediaEventPayload) => void): void;
    onRemoteTrack(handler: (payload: MediaEventPayload) => void): void;

    joinRoom(roomId: string): void;
    joinRoomAsync(roomId: string): Promise<void>;
    isRoomJoined(roomId: string): boolean;
    leaveRoom(roomId: string): void;
    leaveRoomAsync(roomId: string): Promise<void>;
    /** @deprecated Use leaveAllRooms(). */
    leaveRoom(): void;
    /** @deprecated Use leaveRoom(roomId). */
    leaveRoomId(roomId: string): void;
    /** Requires mistlib 0.8.0-beta.10. */
    leaveAllRooms(): void;
    updatePosition(x: number, y: number, z?: number, roomId?: string): void;

    getNeighbors(roomId?: string): unknown[];
    getAllNodes(roomId?: string): unknown[];
    getConfig(): Record<string, unknown>;
    setConfig(config: string | Record<string, unknown>): boolean;
    getStats(): Record<string, unknown>;

    /**
     * Send using a delivery guarantee; defaults to Unreliable (2).
     * ReliableUnordered (3) falls back to reliable ordered when the peer lacks support.
     */
    sendMessage(
        toId: string | null | undefined,
        payload: Uint8Array | ArrayBuffer | string | Record<string, unknown>,
        delivery?: DeliveryMethod,
        roomId?: string,
    ): void;

    createLocalMedia(constraints?: MediaStreamConstraints): Promise<MediaStream>;
    createDisplayMedia(constraints?: DisplayMediaStreamOptions): Promise<MediaStream>;

    registerLocalTrack(
        trackId: string,
        track: MediaStreamTrack,
        options?: LocalTrackOptions,
    ): MediaStreamTrack;
    replaceLocalTrack(
        trackId: string,
        track: MediaStreamTrack,
        options?: LocalTrackOptions,
    ): MediaStreamTrack;
    getLocalTrack(trackId: string): MediaStreamTrack | null;
    /** null/undefined = all peers; [] = nobody. */
    setLocalTrackAudience(trackId: string, nodeIds?: string[] | null): void;
    publishLocalTrack(trackId: string): void;
    unpublishLocalTrack(trackId: string): void;
    removeLocalTrack(trackId: string): void;
    setLocalTrackEnabled(trackId: string, enabled: boolean): void;
    /** Apply RTP encoding limits across joined rooms. Requires mistlib 0.8.0-beta.10. */
    setLocalTrackEncoding(trackId: string, encoding?: LocalTrackEncoding | null): void;

    addLocalStream(
        stream: MediaStream,
        options?: LocalTrackOptions,
    ): Promise<Array<{ trackId: string; track: MediaStreamTrack }>>;

    attachMedia<T extends HTMLMediaElement>(
        element: T,
        trackOrStream: MediaStreamTrack | MediaStream,
    ): MediaStream;
}
