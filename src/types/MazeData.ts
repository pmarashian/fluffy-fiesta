export interface MazeData {
  grid: number[][];
  width: number;
  height: number;
  coin_positions: {
    x: number;
    y: number;
    id: string;
  }[];
  exit_position: {
    x: number;
    y: number;
  };
  start_position: {
    x: number;
    y: number;
  };
}