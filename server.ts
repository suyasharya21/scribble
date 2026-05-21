import express from "express";
import path from "path";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import { nanoid } from "nanoid";

const PORT = 3000;

const WORDS = [
  "Elephant", "Pizza", "Laptop", "Airplane", "Cricket", "Taj Mahal",
  "Sun", "Moon", "Stars", "Ocean", "Mountain", "Forest", "Robot",
  "Dinosaur", "Unicorn", "Ice Cream", "Hamburger", "Taco", "Sushi",
  "Guitar", "Piano", "Violin", "Trumpet", "Drums", "Space", "Alien",
  "Astronaut", "Rocket", "Satellite", "Planet", "Earth", "Mars",
  "Soccer", "Basketball", "Tennis", "Baseball", "Bicycle", "Motorcycle",
  "Car", "Truck", "Train", "Submarine", "Helicopter", "Camera", "Phone",
  "Television", "Clock", "Watch", "Umbrella", "Backpack"
];

const ROOM_TIMEOUT = 30 * 60 * 1000; // 30 minutes of inactivity

interface Player {
  id: string;
  username: string;
  avatar: string;
  score: number;
  isHost: boolean;
  isReady: boolean;
  lastGuessCorrect: boolean;
}

interface GameState {
  status: 'LOBBY' | 'STARTING' | 'WORD_SELECTION' | 'DRAWING' | 'ROUND_END' | 'GAME_OVER';
  round: number;
  totalRounds: number;
  timer: number;
  currentWord: string;
  wordClue: string;
  hostId: string;
  winnerId: string | null;
  wordsToSelect?: string[];
}

interface Room {
  id: string;
  players: Player[];
  gameState: GameState;
  lastActivity: number;
  canvasHistory: any[];
  timerInterval?: NodeJS.Timeout;
}

const rooms: Map<string, Room> = new Map();
const publicRoomsQueue: string[] = [];

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    transports: ['websocket'], // Force websocket
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", rooms: rooms.size });
  });

  // Socket.IO Logic
  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("create-room", (username: string, avatar: string, isPublic = false) => {
      const roomId = nanoid(6).toUpperCase();
      console.log(`Creating ${isPublic ? 'public' : 'private'} room: ${roomId} for user ${username}`);
      
      const player: Player = {
        id: socket.id,
        username,
        avatar,
        score: 0,
        isHost: true,
        isReady: false,
        lastGuessCorrect: false
      };

      const room: Room = {
        id: roomId,
        players: [player],
        gameState: {
          status: 'LOBBY',
          round: 0,
          totalRounds: 5,
          timer: 0,
          currentWord: "",
          wordClue: "",
          hostId: socket.id,
          winnerId: null
        },
        lastActivity: Date.now(),
        canvasHistory: []
      };

      rooms.set(roomId, room);
      if (isPublic) publicRoomsQueue.push(roomId);
      
      socket.join(roomId);
      socket.emit("room-created", roomId, room);
    });

    socket.on("play-online", (username: string, avatar: string) => {
      // Find a public room that is in LOBBY and not full
      let roomId = publicRoomsQueue.find(id => {
        const r = rooms.get(id);
        return r && r.gameState.status === 'LOBBY' && r.players.length < 8;
      });

      if (roomId) {
        const room = rooms.get(roomId)!;
        const player: Player = {
          id: socket.id,
          username,
          avatar,
          score: 0,
          isHost: false,
          isReady: false,
          lastGuessCorrect: false
        };

        room.players.push(player);
        room.lastActivity = Date.now();
        socket.join(roomId);
        
        io.to(roomId).emit("player-joined", player, room);
        
        // Matchmaking logic
        if (room.players.length >= 8) {
          // Full - start now
          const idx = publicRoomsQueue.indexOf(roomId);
          if (idx !== -1) publicRoomsQueue.splice(idx, 1);
          if (room.timerInterval) clearInterval(room.timerInterval);
          startNewRound(roomId);
        } else if (room.players.length === 4) {
          // Reached minimum - start countdown
          room.gameState.timer = 60;
          io.to(roomId).emit("game-state-updated", room.gameState);
          io.to(roomId).emit("clear-canvas");
          startTimer(roomId, () => {
             if (room.gameState.status === 'LOBBY') {
               const idx = publicRoomsQueue.indexOf(roomId);
               if (idx !== -1) publicRoomsQueue.splice(idx, 1);
               startNewRound(roomId);
             }
          });
        } else if (room.players.length > 4) {
           // Send current timer to the new player
           socket.emit("timer-update", room.gameState.timer);
        }
      } else {
        // Create a new public room
        socket.emit("create-public-request", username, avatar);
      }
    });

    socket.on("join-room", (roomId: string, username: string, avatar: string) => {
      console.log(`User ${username} attempting to join room: ${roomId}`);
      const room = rooms.get(roomId);
      
      if (!room) {
        console.log(`Join failed: Room ${roomId} not found. Available rooms: ${Array.from(rooms.keys()).join(", ")}`);
        socket.emit("error", "Room not found. Make sure you are on the same URL as your friend!");
        return;
      }

      if (room.players.length >= 8) {
        socket.emit("error", "Room is full");
        return;
      }

      const player: Player = {
        id: socket.id,
        username,
        avatar,
        score: 0,
        isHost: false,
        isReady: false,
        lastGuessCorrect: false
      };

      room.players.push(player);
      room.lastActivity = Date.now();
      socket.join(roomId);
      
      io.to(roomId).emit("player-joined", player, room);

      // Send current canvas state to new player
      if (room.canvasHistory.length > 0) {
        socket.emit("canvas-data-sync", room.canvasHistory);
      }
    });

    socket.on("start-game", (roomId: string) => {
      const room = rooms.get(roomId);
      if (!room || room.gameState.hostId !== socket.id) return;

      if (room.players.length < 2) { // Changed for testing, usually 4
        socket.emit("error", "Need at least 2 players to start");
        return;
      }

      startNewRound(roomId);
    });

    socket.on("select-word", (roomId: string, word: string) => {
      const room = rooms.get(roomId);
      if (!room || room.gameState.status !== 'WORD_SELECTION' || room.gameState.hostId !== socket.id) return;

      room.gameState.status = 'DRAWING';
      room.gameState.currentWord = word;
      room.gameState.wordClue = "_ ".repeat(word.length).trim();
      room.gameState.timer = 60;
      room.lastActivity = Date.now();

      io.to(roomId).emit("game-state-updated", room.gameState);
      io.to(roomId).emit("clear-canvas");
      
      startTimer(roomId);
    });

    socket.on("draw", (roomId: string, drawData: any) => {
      const room = rooms.get(roomId);
      if (room && room.gameState.status === 'DRAWING' && socket.id === room.gameState.hostId) {
        room.canvasHistory.push(drawData);
        socket.to(roomId).emit("draw", drawData);
      }
    });

    socket.on("clear-canvas", (roomId: string) => {
      const room = rooms.get(roomId);
      if (room && socket.id === room.gameState.hostId) {
        room.canvasHistory = [];
        socket.to(roomId).emit("clear-canvas");
      }
    });

    socket.on("chat-message", (roomId: string, text: string) => {
      const room = rooms.get(roomId);
      if (!room) return;

      const player = room.players.find(p => p.id === socket.id);
      if (!player) return;

      // Don't allow host to guess
      if (room.gameState.hostId === socket.id && room.gameState.status === 'DRAWING') {
         // Maybe allow host to chat but not guess? 
      }

      const isCorrect = room.gameState.status === 'DRAWING' && 
                        text.toLowerCase().trim() === room.gameState.currentWord.toLowerCase() &&
                        socket.id !== room.gameState.hostId &&
                        !player.lastGuessCorrect;

      if (isCorrect) {
        player.lastGuessCorrect = true;
        const timeBonus = Math.max(10, room.gameState.timer);
        player.score += 100 + timeBonus;
        
        // Host also gets points
        const host = room.players.find(p => p.id === room.gameState.hostId);
        if (host) host.score += 25;

        io.to(roomId).emit("correct-guess", {
          playerId: socket.id,
          username: player.username,
          score: player.score,
          text: text // include the correct word guessed
        });

        // If everyone (except host) guessed correctly, end round early
        const allGuessed = room.players.filter(p => !p.isHost).every(p => p.lastGuessCorrect);
        if (allGuessed) {
          endRound(roomId);
        }
      } else {
        // Emit wrong guess if it's a drawing phase and not the host
        if (room.gameState.status === 'DRAWING' && socket.id !== room.gameState.hostId && !player.lastGuessCorrect) {
           io.to(roomId).emit("wrong-guess", {
             username: player.username,
             text: text
           });
        }

        io.to(roomId).emit("chat-message", {
          id: nanoid(),
          senderId: socket.id,
          senderName: player.username,
          text,
          isSystem: false,
          isCorrectGuess: false,
          timestamp: Date.now()
        });
      }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
      rooms.forEach((room, roomId) => {
        const playerIndex = room.players.findIndex(p => p.id === socket.id);
        if (playerIndex !== -1) {
          const wasHost = room.players[playerIndex].isHost;
          room.players.splice(playerIndex, 1);
          
          if (room.players.length === 0) {
            if (room.timerInterval) clearInterval(room.timerInterval);
            rooms.delete(roomId);
          } else {
            if (wasHost) {
              const newHost = room.players[0];
              newHost.isHost = true;
              room.gameState.hostId = newHost.id;
              if (room.gameState.status !== 'LOBBY') {
                endRound(roomId); // End round if host leaves
              }
            }
            io.to(roomId).emit("player-left", socket.id, room);
          }
        }
      });
    });
  });

  function startNewRound(roomId: string) {
    const room = rooms.get(roomId);
    if (!room) return;

    if (room.gameState.round >= room.gameState.totalRounds) {
      room.gameState.status = 'GAME_OVER';
      io.to(roomId).emit("game-state-updated", room.gameState);
      return;
    }

    room.gameState.round += 1;
    room.gameState.status = 'WORD_SELECTION';
    room.gameState.timer = 15;
    room.gameState.currentWord = "";
    room.gameState.wordClue = "";
    room.gameState.winnerId = null;
    room.canvasHistory = [];
    
    // Select new host (cycle through players)
    const hostIndex = room.players.findIndex(p => p.id === room.gameState.hostId);
    const nextHostIndex = (hostIndex + 1) % room.players.length;
    
    room.players.forEach((p, idx) => {
      p.isHost = idx === nextHostIndex;
      p.lastGuessCorrect = false;
      if (p.isHost) room.gameState.hostId = p.id;
    });

    // Provide all 50 words for selection
    const shuffled = [...WORDS].sort(() => 0.5 - Math.random());
    room.gameState.wordsToSelect = shuffled;

    io.to(roomId).emit("new-round", room);
    io.to(roomId).emit("clear-canvas");
    
    // Auto-select if host fails? Or just wait.
    startTimer(roomId, () => {
       if (room.gameState.status === 'WORD_SELECTION') {
         // Auto select first word
         const word = room.gameState.wordsToSelect![0];
         room.gameState.status = 'DRAWING';
         room.gameState.currentWord = word;
         room.gameState.wordClue = "_ ".repeat(word.length).trim();
         room.gameState.timer = 60;
         io.to(roomId).emit("game-state-updated", room.gameState);
         io.to(roomId).emit("clear-canvas");
         startTimer(roomId);
       }
    });
  }

  function endRound(roomId: string) {
    const room = rooms.get(roomId);
    if (!room) return;

    if (room.timerInterval) clearInterval(room.timerInterval);
    
    room.gameState.status = 'ROUND_END';
    room.gameState.timer = 5;
    io.to(roomId).emit("round-end", room);

    setTimeout(() => {
      startNewRound(roomId);
    }, 5000);
  }

  function startTimer(roomId: string, onFinish?: () => void) {
    const room = rooms.get(roomId);
    if (!room) return;

    if (room.timerInterval) clearInterval(room.timerInterval);

    room.timerInterval = setInterval(() => {
      const r = rooms.get(roomId);
      if (!r) {
        clearInterval(room.timerInterval);
        return;
      }

      r.gameState.timer -= 1;

      // Hint system: at 40s and 20s
      if (r.gameState.status === 'DRAWING') {
        if (r.gameState.timer === 40) {
          revealLetter(r);
        } else if (r.gameState.timer === 20) {
          revealLetter(r);
        }
      }

      io.to(roomId).emit("timer-update", r.gameState.timer);

      if (r.gameState.timer <= 0) {
        clearInterval(r.timerInterval);
        if (onFinish) {
          onFinish();
        } else if (r.gameState.status === 'DRAWING') {
          endRound(roomId);
        }
      }
    }, 1000);
  }

  function revealLetter(room: Room) {
    const word = room.gameState.currentWord;
    const currentClue = room.gameState.wordClue.split(' ');
    
    // Find hidden indices
    const hiddenIndices: number[] = [];
    for (let i = 0; i < word.length; i++) {
      if (currentClue[i] === '_') hiddenIndices.push(i);
    }

    if (hiddenIndices.length > 1) { // Leave at least one hidden
      const randomIdx = hiddenIndices[Math.floor(Math.random() * hiddenIndices.length)];
      currentClue[randomIdx] = word[randomIdx].toUpperCase();
      room.gameState.wordClue = currentClue.join(' ');
      io.to(room.id).emit("game-state-updated", room.gameState);
    }
  }
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
