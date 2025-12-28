import { ActivePortal, PortalEventListener, PortalId, PromiseResolver } from './types';

// Un singleton robuste pour gérer l'état de tous les portails
export class PortalManager {
  private static instance: PortalManager;
  private activePortals: Map<string, ActivePortal> = new Map();
  private listeners: Set<PortalEventListener> = new Set();
  private portalCounter = 0;

  private constructor() {}

  public static getInstance(): PortalManager {
    if (!PortalManager.instance) {
      PortalManager.instance = new PortalManager();
    }
    return PortalManager.instance;
  }

  public subscribe(listener: PortalEventListener): () => void {
    this.listeners.add(listener);
    // Notifie immédiatement l'état actuel aux nouveaux abonnés
    listener(Array.from(this.activePortals.values())); 
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    const portalsArray = Array.from(this.activePortals.values());
    this.listeners.forEach(listener => listener(portalsArray));
  }
  
  public open<T = unknown, P = Record<string, unknown>>(
    portalId: PortalId,
    props: P
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const id = `portal-${this.portalCounter++}`;
      const newPortal: ActivePortal<T, P> = {
        id,
        portalId,
        props,
        resolver: { resolve, reject },
      };
      this.activePortals.set(id, newPortal as ActivePortal); // Cast to ActivePortal to satisfy type checker
      this.notifyListeners();
    });
  }

  public resolve<T = unknown>(portalInstanceId: string, value: T): void {
    const portal = this.activePortals.get(portalInstanceId);
    if (portal) {
      portal.resolver.resolve(value);
      this.activePortals.delete(portalInstanceId);
      this.notifyListeners();
    }
  }

  public reject(portalInstanceId: string, reason?: any): void {
    const portal = this.activePortals.get(portalInstanceId);
    if (portal) {
      portal.resolver.reject(reason);
      this.activePortals.delete(portalInstanceId);
      this.notifyListeners();
    }
  }
}

// Exporter une seule instance globale
export const globalPortalManager = PortalManager.getInstance();