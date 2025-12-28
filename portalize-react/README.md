# @cicaw-dev/portals-react

![NPM Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-ISC-green)

Une librairie React puissante pour gérer les flux d'interface utilisateur impératifs (comme les modales, les popups de confirmation, etc.) de manière déclarative et asynchrone en utilisant des Promises et `async/await`.

## 🤔 Le Problème

Dans un écosystème déclaratif comme React, gérer des composants qui doivent se comporter de manière impérative est souvent complexe. Par exemple, comment faire en sorte qu'un simple appel de fonction `openConfirmModal()` puisse attendre une réponse de l'utilisateur (`oui` ou `non`) avant de continuer son exécution ?

Les approches traditionnelles impliquent souvent une gestion d'état complexe avec `useState`, des callbacks et des `useEffect`, ce qui peut rapidement polluer les composants et rendre la logique métier difficile à suivre.

## ✨ La Solution : `portals-react`

`@cicaw-dev/portals-react` inverse ce paradigme. Il vous permet de traiter les interactions de l'interface utilisateur comme des appels de fonctions asynchrones, rendant votre code aussi simple et lisible que cela :

```tsx
const isConfirmed = await confirmPortal.open({ message: 'Êtes-vous sûr ?' });

if (isConfirmed) {
  // ... continuer la logique
}
```

### Caractéristiques Principales

-   **API Asynchrone** : Basée sur les Promises pour une intégration parfaite avec `async/await`.
-   **Entièrement Typé** : Profitez d'une autocomplétion et d'une sécurité de type de bout en bout avec TypeScript.
-   **Découplage Total** : Les composants qui appellent les portails n'ont pas besoin de savoir comment ils sont implémentés.
-   **API Simple et Intuitive** : Seuls 3 concepts à maîtriser : `PortalsProvider`, `createPortalComponent`, et `usePortal`.
-   **Architecture Solide** : Le cœur de la logique (`@cicaw-dev/portals-core`) est agnostique du framework, garantissant la testabilité et la portabilité.

---

## 📦 Installation

Ce package est hébergé sur GitHub Packages. Assurez-vous d'avoir configuré votre projet pour accéder au registre de `@cicaw-dev`.

1.  **Configurer `.npmrc`**

    Créez ou mettez à jour le fichier `.npmrc` à la racine de votre monorepo :

    ```
    @cicaw-dev:registry=https://npm.pkg.github.com/
    ```

2.  **Installer le package**

    Utilisez `pnpm` (ou votre gestionnaire de paquets préféré) :

    ```bash
    pnpm add @cicaw-dev/portals-react
    ```

---

## 🚀 Guide d'Utilisation

### Étape 1 : Envelopper votre application avec `PortalsProvider`

Le `PortalsProvider` est le cerveau du système. Il gère l'état et le rendu de tous les portails actifs. Placez-le à la racine de votre application.

**`src/main.tsx`**
```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { PortalsProvider } from '@cicaw-dev/portals-react';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PortalsProvider>
      <App />
    </PortalsProvider>
  </React.StrictMode>
);
```

### Étape 2 : Créer un composant portail

Un portail est un simple composant React. Utilisez le HOC (Higher-Order Component) `createPortalComponent` pour le transformer en un portail utilisable par le système.

**`src/portals/ConfirmModal.tsx`**
```tsx
import React from 'react';
import { createPortalComponent, InjectedPortalProps } from '@cicaw-dev/portals-react';

// 1. Définir les props que votre modale attend
interface ConfirmModalProps {
  title: string;
  message: string;
}

// 2. Créer le composant. Il reçoit vos props + les `InjectedPortalProps`
//    Le générique <boolean> indique le type de la valeur de retour
const ConfirmModalComponent: React.FC<ConfirmModalProps & InjectedPortalProps<boolean>> = ({
  title,
  message,
  resolve, // Fonction pour retourner une valeur avec succès
  close,   // Fonction pour annuler (la promesse sera rejetée)
}) => (
  <div className="modal-backdrop">
    <div className="modal-content">
      <h2>{title}</h2>
      <p>{message}</p>
      <button onClick={() => resolve(true)}>Confirmer</button>
      <button onClick={() => resolve(false)}>Annuler</button>
    </div>
  </div>
);

// 3. Exporter la version "portalisée" avec un ID unique
export const ConfirmModal = createPortalComponent(ConfirmModalComponent, 'confirm-modal');
```

### Étape 3 : Enregistrer le portail

Pour que le `PortalsProvider` connaisse votre portail, vous devez le "monter" quelque part dans votre arbre de composants (généralement dans `App.tsx`). Ce composant ne rend rien visuellement, il sert uniquement d'ancre d'enregistrement.

**`src/App.tsx`**
```tsx
import { ConfirmModal } from './portals/ConfirmModal';
import { UserProfile } from './components/UserProfile';

function App() {
  return (
    <div>
      {/* Ce composant enregistre la modale mais ne rend rien ici */}
      <ConfirmModal />

      <UserProfile />
    </div>
  );
}
```

### Étape 4 : Utiliser le portail

Utilisez le hook `usePortal` dans n'importe quel composant enfant du `PortalsProvider` pour obtenir un contrôleur permettant d'ouvrir le portail.

**`src/components/UserProfile.tsx`**
```tsx
import React from 'react';
import { usePortal } from '@cicaw-dev/portals-react';

export const UserProfile: React.FC = () => {
  // Récupère le contrôleur pour le portail 'confirm-modal'
  // T = boolean (type de retour de la promesse)
  // P = { title: string, message: string } (type des props attendues)
  const confirm = usePortal<boolean, { title: string; message: string }>('confirm-modal');

  const handleDelete = async () => {
    console.log("Demande de confirmation...");
    const isConfirmed = await confirm.open({
      title: 'Action dangereuse',
      message: 'Voulez-vous vraiment supprimer ce profil ?'
    });
    console.log(`L'utilisateur a répondu : ${isConfirmed}`);

    if (isConfirmed) {
      alert('Profil supprimé !');
    }
  };

  return (
    <div>
      <h2>Profil Utilisateur</h2>
      <button onClick={handleDelete}>Supprimer le profil</button>
    </div>
  );
};
```

---

## ⚙️ Référence de l'API

### `<PortalsProvider>`

Composant React qui doit englober votre application ou une partie de celle-ci.

-   **Props**
    -   `children: React.ReactNode`

### `createPortalComponent<P>(Component, portalId)`

Un HOC qui prend un composant React et un ID de portail et retourne un composant "ancre".

-   **Arguments**
    -   `Component`: Votre composant React (ex: `ConfirmModalComponent`).
    -   `portalId: PortalId` (`string | symbol`): Un identifiant unique pour ce portail.
-   **Props injectées**
    -   Le composant que vous fournissez recevra toutes les props que vous lui passerez via `open()`, plus les `InjectedPortalProps`.

### `type InjectedPortalProps<T>`

Interface des props injectées automatiquement dans votre composant de portail.

-   `resolve: (value: T) => void`: Appelez cette fonction pour fermer le portail et résoudre la promesse avec la valeur fournie.
-   `reject: (reason?: any) => void`: Appelez cette fonction pour fermer le portail et rejeter la promesse.
-   `close: () => void`: Un alias pratique pour `reject()` sans raison.

### `usePortal<T, P>(portalId)`

Un hook React qui retourne un contrôleur pour un portail spécifique.

-   **Arguments**
    -   `portalId: PortalId`: L'ID du portail que vous souhaitez contrôler.
-   **Génériques**
    -   `T`: Le type de la valeur de retour de la promesse (ex: `boolean`, `string`, `User`). Par défaut `unknown`.
    -   `P`: Le type des props que votre composant de portail attend. Par défaut `{}`.
-   **Valeur de retour**
    -   Retourne un objet avec une seule méthode : `open(props: P) => Promise<T>`.

---

##  license

ISC