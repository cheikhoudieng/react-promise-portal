'use strict';

// Un singleton robuste pour gérer l'état de tous les portails
class PortalManager {
    constructor() {
        this.activePortals = new Map();
        this.listeners = new Set();
        this.portalCounter = 0;
    }
    static getInstance() {
        if (!PortalManager.instance) {
            PortalManager.instance = new PortalManager();
        }
        return PortalManager.instance;
    }
    subscribe(listener) {
        this.listeners.add(listener);
        // Notifie immédiatement l'état actuel aux nouveaux abonnés
        listener(Array.from(this.activePortals.values()));
        return () => {
            this.listeners.delete(listener);
        };
    }
    notifyListeners() {
        const portalsArray = Array.from(this.activePortals.values());
        this.listeners.forEach(listener => listener(portalsArray));
    }
    open(portalId, props) {
        return new Promise((resolve, reject) => {
            const id = `portal-${this.portalCounter++}`;
            const newPortal = {
                id,
                portalId,
                props,
                resolver: { resolve, reject },
            };
            this.activePortals.set(id, newPortal); // Cast to ActivePortal to satisfy type checker
            this.notifyListeners();
        });
    }
    resolve(portalInstanceId, value) {
        const portal = this.activePortals.get(portalInstanceId);
        if (portal) {
            portal.resolver.resolve(value);
            this.activePortals.delete(portalInstanceId);
            this.notifyListeners();
        }
    }
    reject(portalInstanceId, reason) {
        const portal = this.activePortals.get(portalInstanceId);
        if (portal) {
            portal.resolver.reject(reason);
            this.activePortals.delete(portalInstanceId);
            this.notifyListeners();
        }
    }
}
// Exporter une seule instance globale
const globalPortalManager = PortalManager.getInstance();

exports.PortalManager = PortalManager;
exports.globalPortalManager = globalPortalManager;
//# sourceMappingURL=index.js.map
