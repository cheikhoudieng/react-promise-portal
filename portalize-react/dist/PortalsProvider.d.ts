import React, { ComponentType } from 'react';
import { globalPortalManager, PortalId } from '@cicaw-dev/portals-core';
import { PortalOptions } from './createPortalComponent';
type RegistryItem = {
    component: ComponentType<any>;
    options: PortalOptions;
};
type PortalRegistry = Map<PortalId, RegistryItem>;
interface PortalsProviderProps {
    children: React.ReactNode;
}
export declare const PortalsProvider: React.FC<PortalsProviderProps>;
export declare const usePortalsContext: () => {
    registry: PortalRegistry;
    manager: typeof globalPortalManager;
};
export {};
