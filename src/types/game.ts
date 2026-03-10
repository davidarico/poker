export type Player = {
  id: string;
  name: string;
  chips: number;
  betThisRound: number;
  hasFolded: boolean;
  isAllIn: boolean;
  isSmallBlind?: boolean;
  isBigBlind?: boolean;
};

export type GameState = {
  players: Player[];
  smallBlind: number;
  bigBlind: number;
  ante: number;
  smallBlindIndex: number;
  bigBlindIndex: number;
  currentTurnIndex: number;
  pot: number;
  callAmount: number; // max bet this round - players must match to stay in
};

export type PlayerAction = "check" | "call" | "raise" | "fold" | "all-in";
