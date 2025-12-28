import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useRef,
  ComponentType,
} from 'react';
import {
  globalPortalManager,
  PortalId,
  ActivePortal,
} from '@cicaw-dev/portals-core';
import { createPortal } from 'react-dom';
import { PortalOptions } from './createPortalComponent';

type RegistryItem = {
  component: ComponentType<any>;
  options: PortalOptions;
};
type PortalRegistry = Map<PortalId, RegistryItem>;

const PortalsContext = createContext<{
  registry: PortalRegistry;
  manager: typeof globalPortalManager;
} | null>(null);

interface PortalsProviderProps {
  children: React.ReactNode;
}

export const PortalsProvider: React.FC<PortalsProviderProps> = ({
  children,
}) => {
  const manager = globalPortalManager;
  const [activePortals, setActivePortals] = useState<ActivePortal[]>([]);
  const registry = useMemo(() => new Map<PortalId, RegistryItem>(), []);
  const historyPortalIds = useRef<Set<string>>(new Set());
  const prevActivePortalsRef = useRef<ActivePortal[]>([]);

  // NOUVEAU: Le verrou pour ignorer les `popstate` que nous déclenchons nous-mêmes.
  const isManualBackAction = useRef(false);

  useEffect(() => {
    const unsubscribe = manager.subscribe(setActivePortals);
    return () => unsubscribe();
  }, [manager]);

  useEffect(() => {
    const newPortals = activePortals.filter(
      (p) => !prevActivePortalsRef.current.find((prev) => prev.id === p.id)
    );

    newPortals.forEach((portal) => {
      const regItem = registry.get(portal.portalId);
      if (regItem?.options?.nativeHistory) {
        window.history.pushState({ portalId: portal.id }, '');
        historyPortalIds.current.add(portal.id);
      }
    });
    prevActivePortalsRef.current = activePortals;
  }, [activePortals, registry]);

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      // SI LE VERROU EST ACTIF, on l'enlève et on arrête tout.
      // Cela empêche la réaction en chaîne de fermer le portail sous-jacent.
      if (isManualBackAction.current) {
        isManualBackAction.current = false;
        return;
      }

      // Si c'est un "Retour" de l'utilisateur, on continue normalement.
      const lastActiveWithHistory = [...activePortals]
        .reverse()
        .find((p) => historyPortalIds.current.has(p.id));

      if (lastActiveWithHistory) {
        historyPortalIds.current.delete(lastActiveWithHistory.id);
        manager.reject(lastActiveWithHistory.id, 'Back button navigation');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activePortals, manager]);

  const closePortal = (
    id: string,
    action: 'resolve' | 'reject',
    data?: any
  ) => {
    const hadHistoryEntry = historyPortalIds.current.has(id);

    // On résout/rejette la promesse immédiatement pour que l'UI soit réactive.
    if (action === 'resolve') {
      manager.resolve(id, data);
    } else {
      manager.reject(id, data);
    }

    // Si le portail avait une entrée d'historique, on la nettoie.
    if (hadHistoryEntry) {
      historyPortalIds.current.delete(id);

      // On s'assure que l'état de l'historique est bien celui qu'on veut supprimer
      // avant de déclencher un `back`.
      if (window.history.state?.portalId === id) {
        // ON ACTIVE LE VERROU juste avant de faire `back`.
        isManualBackAction.current = true;
        window.history.back();
      }
    }
  };

  const contextValue = useMemo(
    () => ({ registry, manager }),
    [registry, manager]
  );

  return (
    <PortalsContext.Provider value={contextValue}>
      {children}
      {createPortal(
        <>
          {activePortals.map(({ id, portalId, props }) => {
            const regItem = registry.get(portalId);
            if (!regItem) return null;

            const PortalComponent = regItem.component;

            return (
              <PortalComponent
                key={id}
                {...props}
                resolve={(value: any) => closePortal(id, 'resolve', value)}
                reject={(reason: any) => closePortal(id, 'reject', reason)}
                close={() => closePortal(id, 'reject')}
              />
            );
          })}
        </>,
        document.body
      )}
    </PortalsContext.Provider>
  );
};

export const usePortalsContext = () => {
  const context = useContext(PortalsContext);
  if (!context) {
    throw new Error('usePortalsContext must be used within a PortalsProvider');
  }
  return context;
};
