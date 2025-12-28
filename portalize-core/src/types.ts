export type PortalId = string | symbol;

export interface PromiseResolver<T> {
  resolve: (value: T | PromiseLike<T>) => void;
  reject: (reason?: any) => void;
}

// État d'un portail actif
export interface ActivePortal<T = unknown, P = Record<string, unknown>> {
  id: string;
  portalId: PortalId;
  props: P;
  resolver: PromiseResolver<T>;
}

// Interface pour les auditeurs d'événements
export type PortalEventListener = (activePortals: ActivePortal[]) => void;