const state = {
  screen: "home",
  selectedPlayer: "Paul",
  selectedCard: "Papa",
  sound: true,
  vibration: true,
  notifications: true,
  room: null,
  hand: []
};

const socket = window.io ? window.io() : null;
if (socket) {
  socket.on("room:update", payload => {
    state.room = payload.room;
    state.hand = payload.hand || [];
  });
  socket.on("room:public", room => {
    state.room = room;
  });
}

const players = [
  { name: "Nadia", avatar: "🧑🏽", cards: 7, host: true },
  { name: "Paul", avatar: "👨🏻", cards: 5 },
  { name: "Inès", avatar: "👩🏾", cards: 6 },
  { name: "Sam", avatar: "🧔🏻", cards: 4 },
  { name: "Léo", avatar: "👦🏼", cards: 5 },
  { name: "Mia", avatar: "👧🏽", cards: 3 }
];

const hand = [
  { family: "La famille Martin", name: "Papa", art: "👨🏻" },
  { family: "La famille Martin", name: "Maman", art: "👩🏻" },
  { family: "Les animaux", name: "Renard", art: "🦊" },
  { family: "Les animaux", name: "Lapin", art: "🐰" },
  { family: "Les fruits", name: "Cerise", art: "🍒" }
];

function icon(name) {
  const icons = { home: "⌂", users: "◎", game: "◆", rules: "?", settings: "⚙", bell: "♧" };
  return icons[name] || "";
}

function shell(content) {
  return `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand"><div class="brand-mark">FN</div><span>Famille Nombreuse</span></div>
        <nav class="nav">
          ${navButton("home", "Accueil")}
          ${navButton("lobby", "Ma partie")}
          ${navButton("game", "En jeu")}
          ${navButton("rules", "Règles")}
          ${navButton("settings", "Paramètres")}
        </nav>
        <div class="profile-card">
          <div class="avatar">🧑🏽</div>
          <div><strong>Nadia</strong><span>En ligne</span></div>
        </div>
      </aside>
      <main class="main">${content}</main>
    </div>
    <nav class="mobile-nav">
      ${navButtonMobile("home", "⌂", "Accueil")}
      ${navButtonMobile("lobby", "◎", "Salle")}
      ${navButtonMobile("game", "◆", "Jeu")}
      ${navButtonMobile("rules", "?", "Règles")}
    </nav>
  `;
}

function navButton(screen, label) {
  return `<button class="nav-button ${state.screen === screen ? "active" : ""}" data-screen="${screen}">
    <span class="nav-icon">${icon(screen)}</span><span>${label}</span>
  </button>`;
}

function navButtonMobile(screen, iconText, label) {
  return `<button class="${state.screen === screen ? "active" : ""}" data-screen="${screen}">
    <span>${iconText}</span>${label}
  </button>`;
}

function topbar(title, extra = "") {
  return `<div class="topbar"><h1>${title}</h1>${extra}</div>`;
}

function homeScreen() {
  return shell(`
    ${topbar("Bonjour, Nadia", `<button class="icon-button" data-action="settings" aria-label="Notifications">♧</button>`)}
    <div class="home-grid">
      <section class="hero-card">
        <p class="eyebrow">Nouvelle partie</p>
        <h2>À vos marques, prêts, jouez.</h2>
        <div class="hero-actions">
          <button class="primary-button" data-action="create">Créer une partie</button>
          <button class="secondary-button" data-action="join">Rejoindre</button>
        </div>
      </section>
      <div class="side-stack">
        <section class="small-card">
          <h3>Cette semaine</h3>
          <div class="stat-row">
            <div class="stat"><strong>12</strong><span>parties</span></div>
            <div class="stat"><strong>8</strong><span>victoires</span></div>
            <div class="stat"><strong>67%</strong><span>taux</span></div>
          </div>
        </section>
        <section class="small-card">
          <h3>Dernières parties</h3>
          ${recent("🦊", "Les explorateurs", "Hier · 8 joueurs", "Sam")}
          ${recent("🍒", "Table du dimanche", "12 déc. · 6 joueurs", "Nadia")}
        </section>
      </div>
    </div>
  `);
}

function recent(emoji, title, meta, winner) {
  return `<div class="recent-game"><div class="avatar">${emoji}</div><div><strong>${title}</strong><span>${meta}</span></div><div class="winner">${winner}</div></div>`;
}

function lobbyScreen() {
  return shell(`
    ${topbar("Salle d'attente", `<button class="icon-button" data-action="share" aria-label="Partager">↗</button>`)}
    <div class="lobby-layout">
      <section class="panel lobby-main">
        <div class="panel-header">
          <h2>La tribu du dimanche</h2>
          <div class="room-code">FAM-482 <button class="icon-button" data-action="copy" style="width:26px;height:26px;border:0;font-size:12px" aria-label="Copier">⧉</button></div>
        </div>
        <div class="players-grid">
          ${players.map((p, i) => playerRow(p, i)).join("")}
          ${playerRow({ name: "Inviter un joueur", avatar: "+", cards: null }, 6, true)}
        </div>
      </section>
      <aside class="panel settings-panel">
        <h3>Paramètres de la partie</h3>
        <div class="setting"><label>Nombre de joueurs</label><div class="range-row"><input type="range" min="2" max="20" value="8"><span class="range-value">8</span></div></div>
        <div class="setting"><label>Familles</label><select><option>8 familles</option><option>10 familles</option><option>12 familles</option></select></div>
        <div class="setting"><label>Cartes par famille</label><select><option>6 cartes</option><option>4 cartes</option><option>5 cartes</option></select></div>
        <div class="setting"><label>Cartes initiales</label><select><option>6 cartes</option><option>4 cartes</option><option>8 cartes</option></select></div>
        <div class="setting"><label>Temps par tour</label><select><option>30 secondes</option><option>20 secondes</option><option>45 secondes</option><option>Illimité</option></select></div>
        ${toggle("Demander hors famille", false)}
        ${toggle("Rejouer si on reçoit", true)}
        ${toggle("Rejouer si on pioche", false)}
        <button class="primary-button lobby-start" data-screen="game">Lancer la partie</button>
      </aside>
    </div>
  `);
}

function playerRow(player, index, waiting = false) {
  if (waiting) return `<div class="player-row waiting"><div class="avatar">${player.avatar}</div><div><strong>${player.name}</strong><small>Disponible</small></div></div>`;
  return `<div class="player-row ${index === 0 ? "host" : ""}">
    <div class="avatar">${player.avatar}</div>
    <div><strong>${player.name}</strong><small>${player.cards} cartes</small></div>
    ${index === 0 ? `<span class="host-tag">HÔTE</span>` : ""}
  </div>`;
}

function toggle(label, isOn) {
  return `<div class="toggle-row"><span>${label}</span><button class="toggle ${isOn ? "on" : ""}" aria-label="${label}" aria-pressed="${isOn}"></button></div>`;
}

function gameScreen() {
  return shell(`
    ${topbar("La tribu du dimanche", `<button class="icon-button" data-action="chat" aria-label="Journal">☷</button>`)}
    <div class="game-layout">
      <section class="panel game-board">
        <div class="turn-banner active">
          <div class="avatar">🧑🏽</div>
          <div><strong>C'est ton tour !</strong><span>Choisis un joueur et une carte</span></div>
          <div class="timer">24</div>
        </div>
        <div class="opponents">
          ${players.slice(1).map(p => `<button class="opponent ${state.selectedPlayer === p.name ? "selected" : ""}" data-player="${p.name}">
            <div class="avatar">${p.avatar}</div><strong>${p.name}</strong><div class="card-count">${p.cards} cartes</div>
          </button>`).join("")}
        </div>
        <div class="hand-title"><h3>Ta main</h3><span>5 cartes</span></div>
        <div class="hand">
          ${hand.map(c => `<button class="card ${state.selectedCard === c.name ? "selected" : ""}" data-card="${c.name}">
            <span class="card-family">${c.family}</span>
            <span class="card-art">${c.art}</span>
            <span class="card-name">${c.name}</span>
          </button>`).join("")}
        </div>
        <div class="request-bar">
          <span>Demander ${state.selectedCard} à ${state.selectedPlayer}</span>
          <button class="primary-button" data-action="request">Demander la carte</button>
        </div>
      </section>
      <aside class="panel game-side">
        <h3>Familles complétées</h3>
        <div class="family-list">
          ${family("🦁", "Les animaux sauvages", "Sam")}
          ${family("🍎", "Les fruits", "Nadia")}
          ${family("🏠", "La maison", "Inès")}
        </div>
        <div class="log">
          <h3>Derniers coups</h3>
          <div class="log-item"><strong>Sam</strong> a demandé un lion à Mia — réussi !</div>
          <div class="log-item"><strong>Inès</strong> a complété la famille Maison.</div>
          <div class="log-item"><strong>Paul</strong> a demandé Cerise à Nadia — raté.</div>
        </div>
      </aside>
    </div>
  `);
}

function family(emoji, name, owner) {
  return `<div class="family-complete"><span>${emoji}</span>${name}<small>${owner}</small></div>`;
}

function rulesScreen() {
  return shell(`
    ${topbar("Règles du jeu")}
    <div class="rules">
      ${rule("Le but", "Réunis le plus grand nombre de familles complètes. Une famille est validée dès que toutes ses cartes sont dans ta main.")}
      ${rule("À ton tour", "Vérifie que c'est ton tour, choisis un adversaire puis demande-lui une carte précise : une famille et un membre.")}
      ${rule("Bonne demande", "Si ton adversaire possède la carte, elle passe dans ta main. Selon les règles de la salle, tu rejoues ou tu passes la main.")}
      ${rule("Carte introuvable", "Si l'adversaire ne possède pas la carte, tu pioches si la pioche n'est pas vide. Le tour passe ensuite au joueur suivant.")}
      ${rule("Fin de partie", "La partie se termine lorsque toutes les familles sont complétées ou qu'il n'est plus possible de jouer. Le joueur avec le plus de familles gagne.")}
      ${rule("Temps de tour", "Si un minuteur est activé, le tour passe automatiquement à son expiration afin de maintenir le rythme.")}
    </div>
  `);
}

function rule(title, text) {
  return `<section class="rule-card"><h3>${title}</h3><p>${text}</p></section>`;
}

function settingsScreen() {
  return shell(`
    ${topbar("Paramètres")}
    <div class="settings-page">
      <section class="small-card"><h3>Signaler mon tour</h3>${toggle("Son discret", state.sound)}${toggle("Vibration", state.vibration)}${toggle("Notification push", state.notifications)}</section>
      <section class="small-card"><h3>Profil</h3><div class="profile-card" style="margin:0;border:0;padding:0"><div class="avatar">🧑🏽</div><div><strong>Nadia</strong><span>Modifier mon avatar</span></div></div></section>
    </div>
  `);
}

function render() {
  const views = { home: homeScreen, lobby: lobbyScreen, game: gameScreen, rules: rulesScreen, settings: settingsScreen };
  document.getElementById("app").innerHTML = (views[state.screen] || homeScreen)();
  bindEvents();
}

function bindEvents() {
  document.querySelectorAll("[data-screen]").forEach(button => {
    button.addEventListener("click", () => {
      state.screen = button.dataset.screen;
      render();
    });
  });
  document.querySelectorAll("[data-action='settings']").forEach(button => button.addEventListener("click", () => { state.screen = "settings"; render(); }));
  document.querySelectorAll("[data-action='create']").forEach(button => button.addEventListener("click", () => {
    if (socket) {
      socket.emit("room:create", {
        name: "Nadia",
        avatar: "🧑🏽",
        settings: { maxPlayers: 8, families: 8, cardsPerFamily: 6, initialCards: 6, turnSeconds: 30 }
      }, response => {
        if (response?.ok) {
          state.roomCode = response.code;
          state.screen = "lobby";
          render();
        }
      });
      return;
    }
    state.screen = "lobby";
    render();
  }));
  document.querySelectorAll("[data-action='join']").forEach(button => button.addEventListener("click", showJoinModal));
  document.querySelectorAll("[data-action='copy']").forEach(button => button.addEventListener("click", () => {
    navigator.clipboard?.writeText("FAM-482");
  }));
  document.querySelectorAll("[data-player]").forEach(button => button.addEventListener("click", () => {
    state.selectedPlayer = button.dataset.player;
    render();
  }));
  document.querySelectorAll("[data-card]").forEach(button => button.addEventListener("click", () => {
    state.selectedCard = button.dataset.card;
    render();
  }));
  document.querySelectorAll(".toggle").forEach(button => button.addEventListener("click", () => {
    button.classList.toggle("on");
    button.setAttribute("aria-pressed", button.classList.contains("on"));
  }));
  document.querySelectorAll("[data-action='request']").forEach(button => button.addEventListener("click", () => {
    button.textContent = "Carte demandée ✓";
    button.style.background = "#dbeadf";
  }));
  document.querySelectorAll("input[type='range']").forEach(input => input.addEventListener("input", () => {
    input.nextElementSibling.textContent = input.value;
  }));
  document.querySelectorAll(".lobby-start").forEach(button => button.addEventListener("click", () => {
    if (socket) {
      socket.emit("room:start", {}, response => {
        if (response?.ok) {
          state.screen = "game";
          render();
        }
      });
      return;
    }
    state.screen = "game";
    render();
  }));
}

function showJoinModal() {
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `<div class="modal"><h2>Rejoindre une partie</h2><p>Saisis le code partagé par l'hôte.</p><input class="code-input" maxlength="8" placeholder="FAM-000"><div class="modal-actions"><button class="ghost-button" data-close>Annuler</button><button class="primary-button" data-enter>Rejoindre</button></div></div>`;
  document.body.appendChild(backdrop);
  backdrop.querySelector("[data-close]").addEventListener("click", () => backdrop.remove());
  backdrop.querySelector("[data-enter]").addEventListener("click", () => {
    const input = backdrop.querySelector("input");
    const roomCode = input.value.trim();
    backdrop.remove();
    if (socket && roomCode) {
      socket.emit("room:join", { code: roomCode, name: "Nadia", avatar: "🧑🏽" }, response => {
        if (response?.ok) {
          state.roomCode = response.code;
          state.screen = "lobby";
          render();
        } else {
          alert(response?.error || "Impossible de rejoindre la partie");
        }
      });
      return;
    }
    state.screen = "lobby";
    render();
  });
  backdrop.addEventListener("click", event => { if (event.target === backdrop) backdrop.remove(); });
  backdrop.querySelector("input").focus();
}

render();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
