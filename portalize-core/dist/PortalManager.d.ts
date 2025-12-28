import { PortalEventListener, PortalId } from './types';
export declare class PortalManager {
    private static instance;
    private activePortals;
    private listeners;
    private portalCounter;
    private constructor();
    static getInstance(): PortalManager;
    subscribe(listener: PortalEventListener): () => void;
    private notifyListeners;
    open<T = unknown, P = Record<string, unknown>>(portalId: PortalId, props: P): Promise<T>;
    resolve<T = unknown>(portalInstanceId: string, value: T): void;
    reject(portalInstanceId: string, reason?: any): void;
}
export declare const globalPortalManager: PortalManager;
