import React, { ComponentType, useEffect } from 'react';
import { PortalId } from '@cicaw-dev/portals-core';
import { usePortalsContext } from './PortalsProvider';

export interface InjectedPortalProps<T = unknown> {
  resolve: (value: T) => void;
  reject: (reason?: any) => void;
  close: () => void;
}

export interface PortalOptions {
  /**
   * Si true, l'ouverture du portail ajoutera une entrée dans l'historique du navigateur.
   * Le bouton "Retour" (mobile ou navigateur) fermera alors le portail au lieu de quitter la page.
   */
  nativeHistory?: boolean;
}

export function createPortalComponent<P extends object>(
  Component: ComponentType<P & InjectedPortalProps>,
  portalId: PortalId,
  options: PortalOptions = {}
): ComponentType<P> {
  const PortalWrapper: React.FC<P> = (props) => {
    const { registry } = usePortalsContext();

    useEffect(() => {
      // On stocke le composant ET ses options dans le registre
      registry.set(portalId, {
        component: Component as ComponentType<any>,
        options,
      });
      return () => {
        registry.delete(portalId);
      };
    }, [registry, portalId]);

    return null;
  };

  PortalWrapper.displayName = `Portalized(${
    Component.displayName || Component.name
  })`;
  return PortalWrapper;
}
