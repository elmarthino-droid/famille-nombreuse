const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(express.static(__dirname));

const rooms = new Map();
const socketToRoom = new Map();

function code() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let value;
  do {
    value = "";
    for (let i = 0; i < 6; i++) value += chars[Math.floor(Math.random() * chars.length)];
  } while (rooms.has(value));
  return value;
}

function publicRoom(room) {
  return {
    code: room.code,
    status: room.status,
    settings: room.settings,
    players: room.players.map(p => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      cardCount: p.hand.length,
      completed: p.completed,
      connected: p.connected
    })),
    activePlayerId: room.activePlayerId,
    drawCount: room.drawPile.length,
    log: room.log.slice(-20),
    completedFamilies: room.completedFamilies
  };
}

function emitRoom(room) {
  for (const player of room.players) {
    if (player.connected && io.sockets.sockets.has(player.id)) {
      io.to(player.id).emit("room:update", {
        room: publicRoom(room),
        hand: player.hand
      });
    }
  }
  io.to(room.code).emit("room:public", publicRoom(room));
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function nextPlayer(room) {
  const connected = room.players.filter(p => p.connected);
  if (!connected.length) return;
  const currentIndex = room.players.findIndex(p => p.id === room.activePlayerId);
  for (let offset = 1; offset <= room.players.length; offset++) {
    const candidate = room.players[(currentIndex + offset) % room.players.length];
    if (candidate.connected) {
      room.activePlayerId = candidate.id;
      return;
    }
  }
}

function completeFamilies(room, player) {
  const groups = {};
  for (const card of player.hand) (groups[card.family] ||= []).push(card);
  for (const [family, cards] of Object.entries(groups)) {
    const configSize = room.settings.cardsPerFamily;
    if (cards.length >= configSize && !room.completedFamilies.some(f => f.family === family)) {
      player.completed.push(family);
      player.hand = player.hand.filter(card => card.family !== family);
      room.completedFamilies.push({ family, owner: player.name });
      room.log.push(`${player.name} a complété la famille ${family}`);
    }
  }
}

function buildDeck(settings) {
  const deck = [];
  for (let family = 1; family <= settings.families; family++) {
    for (let member = 1; member <= settings.cardsPerFamily; member++) {
      deck.push({ id: `${family}-${member}`, family: `Famille ${family}`, member: `Membre ${member}` });
    }
  }
  return shuffle(deck);
}

io.on("connection", socket => {
  socket.on("room:create", ({ name, avatar, settings }, ack) => {
    const roomCode = code();
    const safeSettings = {
      maxPlayers: Math.max(2, Math.min(20, Number(settings?.maxPlayers) || 8)),
      families: Math.max(6, Math.min(16, Number(settings?.families) || 8)),
      cardsPerFamily: Math.max(4, Math.min(7, Number(settings?.cardsPerFamily) || 6)),
      initialCards: Math.max(4, Math.min(8, Number(settings?.initialCards) || 6)),
      canAskUnknownFamily: Boolean(settings?.canAskUnknownFamily),
      replayOnGive: Boolean(settings?.replayOnGive),
      replayOnDraw: Boolean(settings?.replayOnDraw),
      turnSeconds: settings?.turnSeconds || 30
    };
    const player = { id: socket.id, name: name?.trim().slice(0, 24) || "Joueur", avatar: avatar || "🧑", hand: [], completed: [], connected: true };
    const room = { code: roomCode, hostId: socket.id, status: "lobby", settings: safeSettings, players: [player], activePlayerId: null, drawPile: [], completedFamilies: [], log: [] };
    rooms.set(roomCode, room);
    socket.join(roomCode);
    socketToRoom.set(socket.id, roomCode);
    ack?.({ ok: true, code: roomCode });
    emitRoom(room);
  });

  socket.on("room:join", ({ code: roomCode, name, avatar }, ack) => {
    const room = rooms.get(String(roomCode).toUpperCase());
    if (!room) return ack?.({ ok: false, error: "Salle introuvable" });
    if (room.status !== "lobby") return ack?.({ ok: false, error: "La partie a déjà commencé" });
    if (room.players.length >= room.settings.maxPlayers) return ack?.({ ok: false, error: "La salle est complète" });
    const player = { id: socket.id, name: name?.trim().slice(0, 24) || "Joueur", avatar: avatar || "🧑", hand: [], completed: [], connected: true };
    room.players.push(player);
    socket.join(room.code);
    socketToRoom.set(socket.id, room.code);
    ack?.({ ok: true, code: room.code });
    emitRoom(room);
  });

  socket.on("room:start", (_, ack) => {
    const roomCode = socketToRoom.get(socket.id);
    const room = rooms.get(roomCode);
    if (!room) return ack?.({ ok: false, error: "Salle introuvable" });
    if (room.hostId !== socket.id) return ack?.({ ok: false, error: "Seul l'hôte peut lancer" });
    if (room.players.length < 2) return ack?.({ ok: false, error: "Deux joueurs minimum" });

    let deck = buildDeck(room.settings);
    for (const player of room.players) {
      player.hand = deck.splice(0, room.settings.initialCards);
      player.completed = [];
    }
    room.drawPile = deck;
    room.status = "playing";
    room.activePlayerId = room.players[0].id;
    room.log.push("La partie commence");
    ack?.({ ok: true });
    emitRoom(room);
  });

  socket.on("game:request", ({ targetId, cardId }, ack) => {
    const room = rooms.get(socketToRoom.get(socket.id));
    if (!room || room.status !== "playing") return ack?.({ ok: false, error: "Partie indisponible" });
    if (room.activePlayerId !== socket.id) return ack?.({ ok: false, error: "Ce n'est pas ton tour" });
    const asker = room.players.find(p => p.id === socket.id);
    const target = room.players.find(p => p.id === targetId);
    const card = target?.hand.find(c => c.id === cardId);
    if (!target || target.id === asker.id) return ack?.({ ok: false, error: "Cible invalide" });

    let replay = false;
    if (card) {
      target.hand = target.hand.filter(c => c.id !== cardId);
      asker.hand.push(card);
      room.log.push(`${asker.name} demande ${card.member} à ${target.name} — réussi`);
      replay = room.settings.replayOnGive;
    } else {
      const requested = asker.hand.find(c => c.id === cardId);
      let drawn = null;
      if (room.drawPile.length) drawn = room.drawPile.shift();
      if (drawn) {
        asker.hand.push(drawn);
        replay = room.settings.replayOnDraw && drawn.id === cardId;
      }
      room.log.push(`${asker.name} demande une carte à ${target.name} — raté`);
    }

    completeFamilies(room, asker);
    const allFamiliesDone = room.completedFamilies.length >= room.settings.families;
    if (allFamiliesDone || (!room.drawPile.length && room.players.every(p => p.hand.length === 0))) {
      room.status = "finished";
    } else if (!replay) {
      nextPlayer(room);
    }
    ack?.({ ok: true });
    emitRoom(room);
  });

  socket.on("disconnect", () => {
    const roomCode = socketToRoom.get(socket.id);
    const room = rooms.get(roomCode);
    if (!room) return;
    const player = room.players.find(p => p.id === socket.id);
    if (player) player.connected = false;
    if (room.status === "playing" && room.activePlayerId === socket.id) nextPlayer(room);
    room.log.push(`${player?.name || "Un joueur"} s'est déconnecté`);
    emitRoom(room);
  });
});

const port = process.env.PORT || 4173;
server.listen(port, "0.0.0.0", () => console.log(`Famille Nombreuse: http://localhost:${port}`));
