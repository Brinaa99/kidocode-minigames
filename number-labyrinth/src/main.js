import './styles/main.css';
import { Game } from './game/Game.js';

const canvas = document.getElementById('labyrinth-canvas');
const uiRoot = document.getElementById('ui-root');
const appEl = document.getElementById('app');

const game = new Game(canvas, uiRoot, appEl);
game.init();
