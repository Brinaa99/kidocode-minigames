/**
 * Structured command registry for Circuit Breakers.
 * Designed as pure data definitions so future Phase 2 blocks
 * (REPEAT loops, IF_SENSOR conditionals, LOGIC_GATE, WAIT) plug in cleanly.
 */

export const COMMAND_TYPES = Object.freeze({
  MOVE_FORWARD: 'MOVE_FORWARD',
  TURN_LEFT: 'TURN_LEFT',
  TURN_RIGHT: 'TURN_RIGHT',
  PICK_UP: 'PICK_UP',
  DELIVER: 'DELIVER',
  // Phase 2 extensibility placeholders (not active in Phase 1 palette):
  // REPEAT: 'REPEAT',
  // IF_SENSOR: 'IF_SENSOR',
});

export const COMMAND_CATALOG = Object.freeze({
  [COMMAND_TYPES.MOVE_FORWARD]: {
    type: COMMAND_TYPES.MOVE_FORWARD,
    label: 'Move Forward',
    shortLabel: 'MOVE',
    hotkey: 'W',
    description: 'Advance 1 tile in the direction the robot is facing.',
    accent: 'blue',
    iconId: 'move',
    hasChildren: false,
  },
  [COMMAND_TYPES.TURN_LEFT]: {
    type: COMMAND_TYPES.TURN_LEFT,
    label: 'Turn Left',
    shortLabel: 'LEFT',
    hotkey: 'A',
    description: 'Rotate 90 degrees counter-clockwise in place.',
    accent: 'blue',
    iconId: 'turnLeft',
    hasChildren: false,
  },
  [COMMAND_TYPES.TURN_RIGHT]: {
    type: COMMAND_TYPES.TURN_RIGHT,
    label: 'Turn Right',
    shortLabel: 'RIGHT',
    hotkey: 'D',
    description: 'Rotate 90 degrees clockwise in place.',
    accent: 'blue',
    iconId: 'turnRight',
    hasChildren: false,
  },
  [COMMAND_TYPES.PICK_UP]: {
    type: COMMAND_TYPES.PICK_UP,
    label: 'Pick Up',
    shortLabel: 'PICK',
    hotkey: 'E',
    description: 'Collect a component on the current tile.',
    accent: 'yellow',
    iconId: 'pickUp',
    hasChildren: false,
  },
  [COMMAND_TYPES.DELIVER]: {
    type: COMMAND_TYPES.DELIVER,
    label: 'Deliver',
    shortLabel: 'DELIV',
    hotkey: 'Q',
    description: 'Deposit held component at the Recharge Station.',
    accent: 'green',
    iconId: 'deliver',
    hasChildren: false,
  },
});

export const PHASE1_COMMAND_ORDER = [
  COMMAND_TYPES.MOVE_FORWARD,
  COMMAND_TYPES.TURN_LEFT,
  COMMAND_TYPES.TURN_RIGHT,
  COMMAND_TYPES.PICK_UP,
  COMMAND_TYPES.DELIVER,
];

let nextCommandUid = 1;

/**
 * Create a structured command node suitable for queue storage and engine execution.
 * @param {string} type
 * @param {object} [args]
 * @param {Array} [children]
 */
export function createCommand(type, args = {}, children = []) {
  if (!COMMAND_CATALOG[type]) {
    throw new Error(`Unknown command type: ${type}`);
  }
  return {
    id: `cmd_${nextCommandUid++}`,
    type,
    args: { ...args },
    children: Array.isArray(children) ? [...children] : [],
  };
}
