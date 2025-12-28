import { useCallback } from 'react';
import { PortalId } from '@cicaw-dev/portals-core';
import { usePortalsContext } from './PortalsProvider';

export interface PortalController<T, P> {
  open: (props: P) => Promise<T>;
}

export function usePortal<T = unknown, P extends object = {}>(
  portalId: PortalId
): PortalController<T, P> {
  const { manager } = usePortalsContext();

  const open = useCallback(
    (props: P): Promise<T> => {
      return manager.open<T, P>(portalId, props);
    },
    [manager, portalId]
  );

  return { open };
}
