# React Promise Portal

React Promise Portal est une bibliothèque puissante pour gérer les flux d'interface utilisateur (UI) impératifs (comme les modales, les popups de confirmation, les tiroirs latéraux, etc.) de manière déclarative et asynchrone en utilisant les Promesses et `async/await`.

## Le Problème

Dans un écosystème déclaratif comme React, la gestion de composants qui doivent se comporter de manière impérative est souvent complexe. Par exemple, comment un simple appel de fonction `openConfirmModal()` peut-il attendre la réponse d'un utilisateur (`oui` ou `non`) avant de poursuivre son exécution ?

Les approches traditionnelles impliquent souvent une gestion d'état complexe avec `useState`, des callbacks et `useEffect`, ce qui pollue les composants et fragmente la logique métier.

## La Solution : `react-promise-portal`

`react-promise-portal` inverse ce paradigme. Elle vous permet de traiter les interactions UI comme des appels de fonctions asynchrones :

```tsx
const reponse = await promptPortal.open({ question: 'Quel est votre nom ?' });
console.log(reponse); // Le code reprend ici une fois la modale fermée
```

---

## Installation

Ces paquets sont hébergés sur GitHub Packages. Assurez-vous d'avoir configuré votre projet pour accéder au registre `@cicaw-dev`.

1.  **Configurez `.npmrc`**
    Créez ou mettez à jour le fichier `.npmrc` à la racine de votre projet :

    ```
    @cicaw-dev:registry=https://npm.pkg.github.com/
    ```

2.  **Installez les paquets**
    ```bash
    pnpm add @cicaw-dev/portals-core @cicaw-dev/portals-react
    ```

---

## Configuration Initiale (Setup)

Avant de voir les démos, voici la configuration de base requise une seule fois.

### 1. Le Provider (`src/main.tsx`)

Il gère l'état de tous les portails.

```tsx
import { PortalsProvider } from '@cicaw-dev/portals-react';

// ...
<PortalsProvider>
  <App />
</PortalsProvider>;
// ...
```

### 2. Enregistrement (`src/App.tsx`)

C'est ici que vous placez les composants portails créés (ils ne s'affichent pas tant qu'ils ne sont pas appelés).

```tsx
import { ConfirmModal } from './portals/ConfirmModal';
import { LoginModal } from './portals/LoginModal';
// ... autres imports

function App() {
  return (
    <>
      <ConfirmModal />
      <LoginModal />
      {/* ... Le reste de votre app */}
    </>
  );
}
```

---

## 10 Démos d'Utilisation

Voici 10 scénarios montrant comment simplifier votre code avec `usePortal`.

### Démo 1 : La Confirmation Simple (Oui/Non)

Le cas le plus classique. On attend un booléen.

```tsx
// Définition du hook
const confirmModal = usePortal<boolean, { message: string }>('confirm-modal');

const handleDelete = async () => {
  // Le code se met en pause ici
  const confirmed = await confirmModal.open({
    message: 'Voulez-vous vraiment supprimer cet élément ?',
  });

  if (confirmed) {
    await api.deleteItem();
    toast.success('Supprimé !');
  }
};
```

### Démo 2 : Saisie Utilisateur (Prompt)

Récupérer une chaîne de caractères (comme un `window.prompt` mais stylisé).

```tsx
// Retourne string | null (null si l'utilisateur annule)
const namePrompt = usePortal<string | null, { label: string }>('input-modal');

const handleRename = async () => {
  const newName = await namePrompt.open({ label: 'Nouveau nom du fichier :' });

  if (newName && newName.trim() !== '') {
    renameFile(newName);
  }
};
```

### Démo 3 : Sélection dans une liste (Select)

Ouvrir une modale pour choisir un item parmi une liste complexe.

```tsx
interface User {
  id: number;
  name: string;
}
const userSelector = usePortal<User | null, { users: User[] }>(
  'user-select-modal'
);

const assignTask = async () => {
  const allUsers = await api.getUsers();

  // La modale affiche la liste et resolve(selectedUser) au clic
  const selectedUser = await userSelector.open({ users: allUsers });

  if (selectedUser) {
    console.log(`Tâche assignée à ${selectedUser.name}`);
  }
};
```

### Démo 4 : Formulaire de Login (Interruption de flux)

Imaginez qu'une requête API échoue (401 Unauthorized). Vous pouvez ouvrir la modale de login, attendre que l'utilisateur se connecte, puis réessayer la requête.

```tsx
const loginModal = usePortal<boolean, void>('login-modal');

const fetchProtectedData = async () => {
  try {
    await api.getData();
  } catch (error) {
    if (error.status === 401) {
      // Ouvre la modale de connexion par dessus le contenu actuel
      const isLoggedIn = await loginModal.open();

      if (isLoggedIn) {
        // Réessaye la requête initiale
        return await api.getData();
      }
    }
  }
};
```

### Démo 5 : Modale avec Validation Asynchrone Interne

Parfois, la modale doit gérer son propre chargement (ex: appeler une API) avant de se fermer et de rendre la main au parent.

_Note : C'est la logique interne du composant modal qui gère le chargement, mais pour l'appelant, c'est transparent._

```tsx
// Retourne l'objet créé ou null
const createProjectModal = usePortal<Project | null, void>('create-project');

const handleCreate = async () => {
  // L'utilisateur remplit le formulaire, clique sur "Créer",
  // la modale appelle l'API, attend la réponse, puis appelle resolve(newProject)
  const newProject = await createProjectModal.open();

  if (newProject) {
    // Mise à jour de la liste locale sans recharger la page
    setProjects((prev) => [...prev, newProject]);
  }
};
```

### Démo 6 : Chaînage de Modales (Wizard)

Enchaîner plusieurs étapes sans "Callback Hell".

```tsx
const step1 = usePortal<string>('wizard-step-1'); // Demande le nom
const step2 = usePortal<string>('wizard-step-2'); // Demande l'email
const successModal = usePortal<void>('success-modal');

const startOnboarding = async () => {
  try {
    const name = await step1.open();
    if (!name) return; // Annulation

    const email = await step2.open();
    if (!email) return; // Annulation

    await api.register({ name, email });

    await successModal.open({ message: 'Compte créé avec succès !' });
  } catch (e) {
    // Gestion centralisée des erreurs (si une modale rejette la promesse)
    console.error(e);
  }
};
```

### Démo 7 : Éditeur / Rogneur d'Image (Cropper)

L'utilisateur upload une image, une modale s'ouvre pour la recadrer, et retourne le résultat.

```tsx
const cropperModal = usePortal<Blob | null, { imageUrl: string }>(
  'image-cropper'
);

const onFileChange = async (event) => {
  const file = event.target.files[0];
  const imageUrl = URL.createObjectURL(file);

  // Attend que l'utilisateur ait fini de recadrer
  const croppedBlob = await cropperModal.open({ imageUrl });

  if (croppedBlob) {
    await uploadAvatar(croppedBlob);
  }
};
```

### Démo 8 : Acceptation de CGU (Scroll to Accept)

Forcer l'utilisateur à lire (ou scroller) avant d'accepter.

```tsx
const termsModal = usePortal<boolean, { version: string }>('terms-modal');

const ensureTermsAccepted = async () => {
  // La modale bloque la fermeture tant que "Accepter" n'est pas cliqué
  const accepted = await termsModal.open({ version: 'v2.4' });

  if (accepted) {
    proceedToCheckout();
  } else {
    redirectToHome();
  }
};
```

### Démo 9 : Menu Contextuel Personnalisé

On peut utiliser les portails pour autre chose que des modales centrées, comme des menus au clic droit, en passant les coordonnées `x, y`.

```tsx
const contextMenu = usePortal<string | null, { x: number; y: number }>(
  'context-menu'
);

const handleRightClick = async (e: React.MouseEvent) => {
  e.preventDefault();

  // Ouvre le menu aux coordonnées de la souris
  const action = await contextMenu.open({ x: e.clientX, y: e.clientY });

  switch (action) {
    case 'copy':
      copyToClipboard();
      break;
    case 'delete':
      deleteItem();
      break;
  }
};
```

### Démo 10 : Gestion de "Toast" / Notification avec Réponse

Un toast qui demande une action rapide (ex: "Annuler l'envoi").

```tsx
// Retourne 'undo' ou 'dismiss' (après un timeout)
const undoToast = usePortal<'undo' | 'timeout', { text: string }>('undo-toast');

const deleteEmail = async (emailId: string) => {
  // Supprime visuellement tout de suite (Optimistic UI)
  hideEmail(emailId);

  // Affiche le toast "Email supprimé" avec un bouton "Annuler"
  // Le composant toast appelle resolve('timeout') après 5sec automatiquement
  const result = await undoToast.open({ text: 'Email supprimé' });

  if (result === 'undo') {
    restoreEmail(emailId); // Restaure si l'utilisateur clique
  } else {
    await api.permanentDelete(emailId); // Supprime vraiment après le délai
  }
};
```

---

## Création d'un Composant Portail (Rappel)

Pour que les démos ci-dessus fonctionnent, vous devez créer les composants correspondants. Voici le modèle type :

**`src/portals/MyPortal.tsx`**

```tsx
import {
  createPortalComponent,
  InjectedPortalProps,
} from '@cicaw-dev/portals-react';

// Props métier
interface MyProps {
  message: string;
}

// Composant
const MyComponent: React.FC<MyProps & InjectedPortalProps<boolean>> = ({
  message,
  resolve, // (val: boolean) => void
  close, // () => void (Rejette ou ferme sans valeur)
}) => {
  return (
    <div className='overlay'>
      <div className='dialog'>
        <p>{message}</p>
        {/* Résolution Positive */}
        <button onClick={() => resolve(true)}>Oui</button>

        {/* Résolution Négative / Fermeture */}
        <button onClick={() => resolve(false)}>Non</button>
      </div>
    </div>
  );
};

// Export "Portalisé"
export const MyPortal = createPortalComponent(MyComponent, 'mon-id-unique');
```

## Licence

ISC
