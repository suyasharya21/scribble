export interface Player {
  id: string;
  username: string;
  avatar: string;
  score: number;
  isHost: boolean;
  isReady: boolean;
  lastGuessCorrect: boolean;
}

export interface GameState {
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

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  isSystem: boolean;
  isCorrectGuess: boolean;
  timestamp: number;
}

export interface DrawData {
  prevX: number;
  prevY: number;
  currX: number;
  currY: number;
  color: string;
  width: number;
  isEraser: boolean;
}

export interface Room {
  id: string;
  players: Player[];
  gameState: GameState;
  messages: ChatMessage[];
  canvasData: DrawData[];
}
