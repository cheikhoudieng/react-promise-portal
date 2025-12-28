export type PortalId = string | symbol;
export interface PromiseResolver<T> {
    resolve: (value: T | PromiseLike<T>) => void;
    reject: (reason?: any) => void;
}
export interface ActivePortal<T = unknown, P = Record<string, unknown>> {
    id: string;
    portalId: PortalId;
    props: P;
    resolver: PromiseResolver<T>;
}
export type PortalEventListener = (activePortals: ActivePortal[]) => void;
