'use strict';

var jsxRuntime = require('react/jsx-runtime');
var react = require('react');
var reactDom = require('react-dom');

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
        listener([...this.activePortals.values()]); // Notifier immédiatement
        return () => {
            this.listeners.delete(listener);
        };
    }
    notifyListeners() {
        const portalsArray = [...this.activePortals.values()];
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
            this.activePortals.set(id, newPortal);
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
const globalPortalManager = PortalManager.getInstance();

const PortalsContext = react.createContext(null);
const PortalsProvider = ({ children, }) => {
    const manager = globalPortalManager;
    const [activePortals, setActivePortals] = react.useState([]);
    const registry = react.useMemo(() => new Map(), []);
    const historyPortalIds = react.useRef(new Set());
    const prevActivePortalsRef = react.useRef([]);
    // NOUVEAU: Le verrou pour ignorer les `popstate` que nous déclenchons nous-mêmes.
    const isManualBackAction = react.useRef(false);
    react.useEffect(() => {
        const unsubscribe = manager.subscribe(setActivePortals);
        return () => unsubscribe();
    }, [manager]);
    react.useEffect(() => {
        const newPortals = activePortals.filter((p) => !prevActivePortalsRef.current.find((prev) => prev.id === p.id));
        newPortals.forEach((portal) => {
            var _a;
            const regItem = registry.get(portal.portalId);
            if ((_a = regItem === null || regItem === void 0 ? void 0 : regItem.options) === null || _a === void 0 ? void 0 : _a.nativeHistory) {
                window.history.pushState({ portalId: portal.id }, '');
                historyPortalIds.current.add(portal.id);
            }
        });
        prevActivePortalsRef.current = activePortals;
    }, [activePortals, registry]);
    react.useEffect(() => {
        const handlePopState = (event) => {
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
    const closePortal = (id, action, data) => {
        var _a;
        const hadHistoryEntry = historyPortalIds.current.has(id);
        // On résout/rejette la promesse immédiatement pour que l'UI soit réactive.
        if (action === 'resolve') {
            manager.resolve(id, data);
        }
        else {
            manager.reject(id, data);
        }
        // Si le portail avait une entrée d'historique, on la nettoie.
        if (hadHistoryEntry) {
            historyPortalIds.current.delete(id);
            // On s'assure que l'état de l'historique est bien celui qu'on veut supprimer
            // avant de déclencher un `back`.
            if (((_a = window.history.state) === null || _a === void 0 ? void 0 : _a.portalId) === id) {
                // ON ACTIVE LE VERROU juste avant de faire `back`.
                isManualBackAction.current = true;
                window.history.back();
            }
        }
    };
    const contextValue = react.useMemo(() => ({ registry, manager }), [registry, manager]);
    return (jsxRuntime.jsxs(PortalsContext.Provider, { value: contextValue, children: [children, reactDom.createPortal(jsxRuntime.jsx(jsxRuntime.Fragment, { children: activePortals.map(({ id, portalId, props }) => {
                    const regItem = registry.get(portalId);
                    if (!regItem)
                        return null;
                    const PortalComponent = regItem.component;
                    return (jsxRuntime.jsx(PortalComponent, Object.assign({}, props, { resolve: (value) => closePortal(id, 'resolve', value), reject: (reason) => closePortal(id, 'reject', reason), close: () => closePortal(id, 'reject') }), id));
                }) }), document.body)] }));
};
const usePortalsContext = () => {
    const context = react.useContext(PortalsContext);
    if (!context) {
        throw new Error('usePortalsContext must be used within a PortalsProvider');
    }
    return context;
};

function createPortalComponent(Component, portalId, options = {}) {
    const PortalWrapper = (props) => {
        const { registry } = usePortalsContext();
        react.useEffect(() => {
            // On stocke le composant ET ses options dans le registre
            registry.set(portalId, {
                component: Component,
                options,
            });
            return () => {
                registry.delete(portalId);
            };
        }, [registry, portalId]);
        return null;
    };
    PortalWrapper.displayName = `Portalized(${Component.displayName || Component.name})`;
    return PortalWrapper;
}

function usePortal(portalId) {
    const { manager } = usePortalsContext();
    const open = react.useCallback((props) => {
        return manager.open(portalId, props);
    }, [manager, portalId]);
    return { open };
}

// openPortal.ts
/**
 * Ouvre un portail de manière impérative.
 * Peut être utilisé dans des callbacks, des utilitaires, ou des gestionnaires d'événements
 * sans avoir besoin du hook usePortal.
 *
 * @param portalId L'identifiant unique du portail (défini lors de la création du composant).
 * @param props Les propriétés à passer au composant du portail.
 * @returns Une Promise qui se résout quand le portail appelle `resolve()` et rejette quand il appelle `close/reject()`.
 */
function openPortal(portalId, props) {
    return globalPortalManager.open(portalId, props || {});
}

exports.PortalsProvider = PortalsProvider;
exports.createPortalComponent = createPortalComponent;
exports.openPortal = openPortal;
exports.usePortal = usePortal;
//# sourceMappingURL=index.js.map
