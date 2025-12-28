import { PortalId } from '@cicaw-dev/portals-core';
export interface PortalController<T, P> {
    open: (props: P) => Promise<T>;
}
export declare function usePortal<T = unknown, P extends object = {}>(portalId: PortalId): PortalController<T, P>;
