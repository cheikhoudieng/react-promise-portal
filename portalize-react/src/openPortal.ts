// openPortal.ts
import { globalPortalManager, PortalId } from '@cicaw-dev/portals-core';

/**
 * Ouvre un portail de manière impérative.
 * Peut être utilisé dans des callbacks, des utilitaires, ou des gestionnaires d'événements
 * sans avoir besoin du hook usePortal.
 *
 * @param portalId L'identifiant unique du portail (défini lors de la création du composant).
 * @param props Les propriétés à passer au composant du portail.
 * @returns Une Promise qui se résout quand le portail appelle `resolve()` et rejette quand il appelle `close/reject()`.
 */

export function openPortal<T = unknown, P extends object = {}>(
  portalId: PortalId,
  props?: P
): Promise<T> {
  return globalPortalManager.open<T, P>(portalId, props || ({} as P));
}
