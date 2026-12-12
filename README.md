# Famille Nombreuse

Prototype web mobile avec serveur de partie temps réel Socket.IO.

## Installation sur Android avec Termux

1. Installe **Termux depuis F-Droid** (pas la version Play Store), puis ouvre-le.
2. Copie-colle ces commandes dans Termux :

```sh
pkg update -y
pkg install -y git nodejs
 git clone https://github.com/elmarthino-droid/famille-nombreuse.git
cd famille-nombreuse
npm install
npm start
```

3. Laisse Termux ouvert et va dans Chrome sur le même téléphone à l’adresse **http://127.0.0.1:4173**.

Pour arrêter le serveur, reviens dans Termux et appuie sur `Ctrl+C`. Pour démarrer à nouveau, ouvre Termux puis exécute :

```sh
cd famille-nombreuse
npm start
```

> L’application est alors hébergée par le téléphone. Pour que d’autres joueurs puissent se connecter depuis Internet, il faudra ensuite déployer le serveur sur un hébergeur public ; `127.0.0.1` ne fonctionne que sur le téléphone qui exécute Termux.

## Lancer sur ordinateur

```sh
npm install
npm start
```

Puis ouvre http://127.0.0.1:4173.
