export interface GameState {
  current_level: number;
  score: number;
  time_remaining: number;
  player_position: { x: number; y: number; direction?: string };
  coins_collected: string[];
  maze_seed: number;
}