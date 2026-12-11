export class GameState {
  constructor() {
    this.reset();
  }

  reset() {
    this.screen = 'LOADING'; // LOADING | MENU | PLAY | PAUSE | COMPLETE
    this.relicsCollected = 0;
    this.totalRelics = 4;
    this.doorsOpened = [];
    this.puzzlesSolved = [];
    this.currentObjective = 'Solve the Entry Seal in Starting Chamber';
    this.elapsedSeconds = 0;
    this.settings = {
      muted: false,
      volume: 0.75,
      cameraSensitivity: 1.0,
    };
  }

  toSaveData() {
    return {
      relicsCollected: this.relicsCollected,
      doorsOpened: [...this.doorsOpened],
      puzzlesSolved: [...this.puzzlesSolved],
      elapsedSeconds: Math.round(this.elapsedSeconds),
    };
  }
}
