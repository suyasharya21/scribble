import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';
import { Room, Player, GameState, ChatMessage, DrawData } from '../types';

interface Store {
  socket: Socket | null;
  room: Room | null;
  player: Player | null;
  messages: ChatMessage[];
  notifications: { id: string; text: string; type: 'success' | 'error' }[];
  isConnected: boolean;
  error: string | null;

  connect: () => void;
  createRoom: (username: string, avatar: string, isPublic?: boolean) => void;
  playOnline: (username: string, avatar: string) => void;
  joinRoom: (roomId: string, username: string, avatar: string) => void;
  startGame: () => void;
  selectWord: (word: string) => void;
  sendMessage: (text: string) => void;
  draw: (data: DrawData) => void;
  clearCanvas: () => void;
  setError: (error: string | null) => void;
  leaveRoom: () => void;
}

export const useGameStore = create<Store>((set, get) => ({
  socket: null,
  room: null,
  player: null,
  messages: [],
  notifications: [],
  isConnected: false,
  error: null,

  connect: () => {
    if (get().socket) return;

    // Force websocket transport for better reliability in hosted environments
    const socket = io({
      transports: ['websocket'],
      upgrade: false
    });

    socket.on('connect', () => {
      set({ isConnected: true, socket });
    });

    socket.on('disconnect', () => {
      set({ isConnected: false });
    });

    socket.on('room-created', (roomId: string, room: Room) => {
      const player = room.players.find(p => p.id === socket.id) || null;
      set({ room, player });
    });

    socket.on('create-public-request', (username: string, avatar: string) => {
      get().socket?.emit('create-room', username, avatar, true);
    });

    socket.on('player-joined', (player: Player, room: Room) => {
      const currentPlayer = room.players.find(p => p.id === socket.id) || get().player;
      set({ room, player: currentPlayer });
    });

    socket.on('player-left', (playerId: string, room: Room) => {
      const currentPlayer = room.players.find(p => p.id === socket.id) || get().player;
      set({ room, player: currentPlayer });
    });

    socket.on('game-state-updated', (gameState: GameState) => {
      set(state => ({
        room: state.room ? { ...state.room, gameState } : null
      }));
    });

    socket.on('new-round', (room: Room) => {
      const player = room.players.find(p => p.id === socket.id) || null;
      set({ room, player, messages: [] });
    });

    socket.on('timer-update', (timer: number) => {
      set(state => ({
        room: state.room ? { ...state.room, gameState: { ...state.room.gameState, timer } } : null
      }));
    });

    socket.on('chat-message', (message: ChatMessage) => {
      set(state => ({ messages: [...state.messages, message] }));
    });

    socket.on('correct-guess', ({ playerId, username, score, text }) => {
      set(state => {
        if (!state.room) return state;
        const players = state.room.players.map(p => 
          p.id === playerId ? { ...p, score, lastGuessCorrect: true } : p
        );
        
        const systemMessage: ChatMessage = {
          id: Math.random().toString(36).substr(2, 9),
          senderId: 'system',
          senderName: 'System',
          text: `${username} guessed the word!`,
          isSystem: true,
          isCorrectGuess: true,
          timestamp: Date.now()
        };

        const notification = {
          id: Math.random().toString(36).substr(2, 9),
          text: `${username} guessed the right option! 😃`,
          type: 'success' as const
        };

        return {
          room: { ...state.room, players },
          messages: [...state.messages, systemMessage],
          notifications: [...state.notifications, notification]
        };
      });

      // Auto-remove notification after 3s
      setTimeout(() => {
        set(state => ({
          notifications: state.notifications.filter(n => n.text !== `${username} guessed the right option! 😃`)
        }));
      }, 3000);
    });

    socket.on('wrong-guess', ({ username, text }) => {
      const notification = {
        id: Math.random().toString(36).substr(2, 9),
        text: `${username} guessed the word wrong! 😥`,
        type: 'error' as const
      };

      set(state => ({
        notifications: [...state.notifications, notification]
      }));

      // Auto-remove notification after 3s
      setTimeout(() => {
        set(state => ({
          notifications: state.notifications.filter(n => n.id !== notification.id)
        }));
      }, 3000);
    });

    socket.on('round-end', (room: Room) => {
      set({ room });
    });

    socket.on('error', (error: string) => {
      set({ error });
    });
  },

  createRoom: (username, avatar, isPublic = false) => {
    get().socket?.emit('create-room', username, avatar, isPublic);
  },

  playOnline: (username, avatar) => {
    get().socket?.emit('play-online', username, avatar);
  },

  joinRoom: (roomId, username, avatar) => {
    get().socket?.emit('join-room', roomId, username, avatar);
  },

  startGame: () => {
    if (!get().room) return;
    get().socket?.emit('start-game', get().room?.id);
  },

  selectWord: (word) => {
    if (!get().room) return;
    get().socket?.emit('select-word', get().room?.id, word);
  },

  sendMessage: (text) => {
    if (!get().room) return;
    get().socket?.emit('chat-message', get().room?.id, text);
  },

  draw: (data) => {
    if (!get().room) return;
    get().socket?.emit('draw', get().room?.id, data);
  },

  clearCanvas: () => {
    if (!get().room) return;
    get().socket?.emit('clear-canvas', get().room?.id);
  },

  setError: (error) => set({ error }),

  leaveRoom: () => {
    set({ room: null, player: null, messages: [] });
  }
}));
