/**
 * 8 Medium-Hard Delivery Routes for Monster Mail Express:
 * Forward & backward skip-counting up to 90, 5-parcel sorting,
 * playable 5x5 town grid navigation with roadblocks, and analog clocks!
 */

export const LEVELS = [
  {
    id: 1,
    districtId: 'depot',
    name: 'Route 1: Skip-Count Avenue',
    mathGoal: 'Skip count by 2s & 3s',
    routeSeconds: 30,
    tasks: [
      { id: 'm1_1', kind: 'sequence', items: [6, 8, null, 12, 14], answer: 10, choices: [9, 10, 11, 13], prompt: 'Count by 2s! Which mailbox number is missing?' },
      { id: 'm1_2', kind: 'sequence', items: [3, 6, 9, null, 15], answer: 12, choices: [10, 11, 12, 14], prompt: 'Count by 3s along Maple Row!' },
      { id: 'm1_3', kind: 'sequence', items: [22, 24, null, 28, 30], answer: 26, choices: [25, 26, 27, 29], prompt: 'Express skip by 2s — find the missing house!' },
    ],
  },
  {
    id: 2,
    districtId: 'depot',
    name: 'Route 2: Countdown Lane',
    mathGoal: 'Backwards sequences & 4s/5s up to 80',
    routeSeconds: 30,
    tasks: [
      { id: 'm2_1', kind: 'sequence', items: [25, 20, null, 10, 5], answer: 15, choices: [12, 15, 16, 18], prompt: 'Counting BACKWARDS by 5s! Fill the gap!' },
      { id: 'm2_2', kind: 'sequence', items: [8, 12, 16, null, 24], answer: 20, choices: [18, 19, 20, 22], prompt: 'Count forward by 4s!' },
      { id: 'm2_3', kind: 'sequence', items: [80, 70, null, 50, 40], answer: 60, choices: [55, 60, 65, 75], prompt: 'Countdown by 10s from 80!' },
    ],
  },
  {
    id: 3,
    districtId: 'lanes',
    name: 'Route 3: 5-Parcel Express',
    mathGoal: 'Order 5 parcels (ascending up to 60)',
    routeSeconds: 35,
    tasks: [
      { id: 'm3_1', kind: 'order-parcels', direction: 'asc', numbers: [18, 7, 25, 12, 31], prompt: 'Load all 5 parcels SMALLEST → BIGGEST!' },
      { id: 'm3_2', kind: 'order-parcels', direction: 'asc', numbers: [44, 19, 52, 27, 36], prompt: 'Sort 5 rush boxes SMALLEST → BIGGEST!' },
      { id: 'm3_3', kind: 'order-parcels', direction: 'asc', numbers: [61, 29, 48, 15, 53], prompt: 'Final 5-parcel rack SMALLEST → BIGGEST!' },
    ],
  },
  {
    id: 4,
    districtId: 'lanes',
    name: 'Route 4: Reverse Dispatch',
    mathGoal: 'Order 5 parcels descending (up to 95)',
    routeSeconds: 35,
    tasks: [
      { id: 'm4_1', kind: 'order-parcels', direction: 'desc', numbers: [14, 42, 29, 51, 33], prompt: 'Load 5 parcels BIGGEST → SMALLEST!' },
      { id: 'm4_2', kind: 'order-parcels', direction: 'desc', numbers: [88, 64, 92, 71, 59], prompt: 'High-number drop! BIGGEST → SMALLEST!' },
      { id: 'm4_3', kind: 'order-parcels', direction: 'asc', numbers: [74, 38, 95, 52, 61], prompt: 'Switch gears! SMALLEST → BIGGEST!' },
    ],
  },
  {
    id: 5,
    districtId: 'map',
    name: 'Route 5: 5x5 GPS Maze',
    mathGoal: 'Drive Milo on 5x5 map around roadblocks',
    routeSeconds: 38,
    tasks: [
      {
        id: 'm5_1', kind: 'direction', gridSize: 5,
        start: { row: 2, col: 0 }, target: { row: 2, col: 4 },
        blocks: [{ row: 2, col: 2 }],
        targetLabel: 'Harbor Post', hint: 'Steer around the cone to reach 4 steps RIGHT of start!',
        prompt: 'Drive Milo to the house 4 blocks RIGHT of Start (row 3, col 5)!',
      },
      {
        id: 'm5_2', kind: 'direction', gridSize: 5,
        start: { row: 4, col: 2 }, target: { row: 0, col: 2 },
        blocks: [{ row: 2, col: 2 }, { row: 2, col: 1 }],
        targetLabel: 'Hilltop Tower', hint: 'Go around the cones to reach 4 blocks UP!',
        prompt: 'Drive Milo 4 blocks UP from Start to Hilltop Tower!',
      },
      {
        id: 'm5_3', kind: 'direction', gridSize: 5,
        start: { row: 0, col: 0 }, target: { row: 3, col: 2 },
        blocks: [{ row: 1, col: 1 }, { row: 2, col: 0 }],
        targetLabel: 'Central Library', hint: 'Go DOWN 3 rows and RIGHT 2 columns!',
        prompt: 'GPS Clue: From Start, deliver 3 DOWN and 2 RIGHT!',
      },
    ],
  },
  {
    id: 6,
    districtId: 'map',
    name: 'Route 6: Detour Streets',
    mathGoal: 'Multi-step GPS directions with obstacles',
    routeSeconds: 38,
    tasks: [
      {
        id: 'm6_1', kind: 'direction', gridSize: 5,
        start: { row: 4, col: 4 }, target: { row: 1, col: 1 },
        blocks: [{ row: 3, col: 3 }, { row: 2, col: 2 }],
        targetLabel: 'Clock Square', hint: 'Move UP 3 and LEFT 3 from Start!',
        prompt: 'GPS Clue: Move UP 3, LEFT 3 around roadblocks!',
      },
      {
        id: 'm6_2', kind: 'direction', gridSize: 5,
        start: { row: 0, col: 4 }, target: { row: 4, col: 1 },
        blocks: [{ row: 1, col: 3 }, { row: 3, col: 2 }],
        targetLabel: 'Bakery Lane', hint: 'Move DOWN 4 and LEFT 3 from Start!',
        prompt: 'GPS Clue: Move DOWN 4, LEFT 3 to Bakery Lane!',
      },
      {
        id: 'm6_3', kind: 'direction', gridSize: 5,
        start: { row: 3, col: 0 }, target: { row: 0, col: 4 },
        blocks: [{ row: 2, col: 2 }, { row: 1, col: 3 }],
        targetLabel: 'Mayor Hall', hint: 'Move UP 3 and RIGHT 4 from Start!',
        prompt: 'GPS Clue: Move UP 3, RIGHT 4 to Mayor Hall!',
      },
    ],
  },
  {
    id: 7,
    districtId: 'clock',
    name: 'Route 7: Express Clocktower',
    mathGoal: 'Read o’clock, half past & quarter past',
    routeSeconds: 26,
    tasks: [
      { id: 'm7_1', kind: 'clock-time', hour: 7, minute: 30, answerLabel: 'Half past 7', choices: ['7 o’clock', 'Half past 7', 'Half past 6', 'Quarter past 7'], prompt: 'Read the clocktower for the morning truck!' },
      { id: 'm7_2', kind: 'clock-time', hour: 4, minute: 15, answerLabel: 'Quarter past 4', choices: ['4 o’clock', 'Half past 4', 'Quarter past 4', '3 o’clock'], prompt: 'Minute hand is on 3! What time is it?' },
      { id: 'm7_3', kind: 'clock-time', hour: 11, minute: 30, answerLabel: 'Half past 11', choices: ['11 o’clock', 'Half past 11', 'Half past 12', 'Quarter past 11'], prompt: 'Check the clock before noon rush!' },
    ],
  },
  {
    id: 8,
    districtId: 'clock',
    name: 'Route 8: Grand Courier Test',
    mathGoal: 'Backwards skip, 5-sort, 5x5 GPS & clock',
    routeSeconds: 36,
    tasks: [
      { id: 'm8_1', kind: 'sequence', items: [45, 40, null, 30, 25], answer: 35, choices: [32, 34, 35, 38], prompt: 'Backwards by 5s! Unlock Express Gate!' },
      { id: 'm8_2', kind: 'order-parcels', direction: 'desc', numbers: [81, 47, 93, 62, 55], prompt: 'Load 5 VIP parcels BIGGEST → SMALLEST!' },
      {
        id: 'm8_3', kind: 'direction', gridSize: 5,
        start: { row: 4, col: 0 }, target: { row: 1, col: 3 },
        blocks: [{ row: 3, col: 1 }, { row: 2, col: 2 }],
        targetLabel: 'Grand Post Office', hint: 'Move UP 3 and RIGHT 3!',
        prompt: 'Drive Milo UP 3, RIGHT 3 to the Grand Post Office!',
      },
      { id: 'm8_4', kind: 'clock-time', hour: 9, minute: 15, answerLabel: 'Quarter past 9', choices: ['9 o’clock', 'Quarter past 9', 'Half past 9', '3 o’clock'], prompt: 'Final time stamp! Read the station clock!' },
    ],
  },
];
