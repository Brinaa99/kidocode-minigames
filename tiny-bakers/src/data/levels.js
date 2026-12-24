/**
 * 8 Real-Time Top-Down Kitchen Bakery Days (Medium-Hard Malaysian Year 1-2 Math).
 * Minimal text, clear visual goals for speech bubbles.
 */

export const LEVELS = [
  {
    id: 1,
    chapterId: 'morning',
    name: 'Day 1: Donut Rush',
    mathGoal: 'Count & bake exact totals using +1 & +5 crates',
    orderSeconds: 38,
    crates: [1, 5],
    orders: [
      { id: 'd1_1', kind: 'count-bake', customer: 'maya', foodKey: 'donutPink', startAmount: 0, target: 7, badge: '7' },
      { id: 'd1_2', kind: 'count-bake', customer: 'farmer', foodKey: 'cupcake', startAmount: 0, target: 11, badge: '11' },
      { id: 'd1_3', kind: 'count-bake', customer: 'sunny', foodKey: 'donutChoco', startAmount: 0, target: 14, badge: '14' },
    ],
  },
  {
    id: 2,
    chapterId: 'morning',
    name: 'Day 2: Bulk Baskets',
    mathGoal: 'Skip-count by 5s & 1s up to 24 treats',
    orderSeconds: 36,
    crates: [1, 5],
    orders: [
      { id: 'd2_1', kind: 'count-bake', customer: 'leo', foodKey: 'donutPlain', startAmount: 0, target: 16, badge: '16' },
      { id: 'd2_2', kind: 'count-bake', customer: 'maya', foodKey: 'cupcake', startAmount: 0, target: 19, badge: '19' },
      { id: 'd2_3', kind: 'count-bake', customer: 'farmer', foodKey: 'donutPink', startAmount: 0, target: 23, badge: '23' },
    ],
  },
  {
    id: 3,
    chapterId: 'fractions',
    name: 'Day 3: Slice & Serve',
    mathGoal: 'Chop whole cakes into Halves (1/2) & Quarters (1/4, 3/4)',
    orderSeconds: 36,
    crates: [1, 5],
    orders: [
      { id: 'd3_1', kind: 'slice-serve', customer: 'sunny', targetFraction: '1/2', extraToppings: 0, badge: '1/2' },
      { id: 'd3_2', kind: 'slice-serve', customer: 'leo', targetFraction: '1/4', extraToppings: 0, badge: '1/4' },
      { id: 'd3_3', kind: 'slice-serve', customer: 'maya', targetFraction: '3/4', extraToppings: 0, badge: '3/4' },
    ],
  },
  {
    id: 4,
    chapterId: 'fractions',
    name: 'Day 4: Party Cake Combo',
    mathGoal: 'Slice exact fractions AND add exact berry toppings',
    orderSeconds: 42,
    crates: [1, 5],
    orders: [
      { id: 'd4_1', kind: 'slice-serve', customer: 'farmer', targetFraction: '1/2', extraToppings: 3, badge: '1/2 + 3' },
      { id: 'd4_2', kind: 'slice-serve', customer: 'sunny', targetFraction: '3/4', extraToppings: 5, badge: '3/4 + 5' },
      { id: 'd4_3', kind: 'slice-serve', customer: 'leo', targetFraction: '1/4', extraToppings: 6, badge: '1/4 + 6' },
    ],
  },
  {
    id: 5,
    chapterId: 'mixing',
    name: 'Day 5: Missing Mix-Ins',
    mathGoal: 'Start with a half-full bowl — add the exact missing number!',
    orderSeconds: 38,
    crates: [1, 5, 10],
    orders: [
      { id: 'd5_1', kind: 'count-bake', customer: 'maya', foodKey: 'cupcake', startAmount: 6, target: 15, badge: '6 + ? = 15' },
      { id: 'd5_2', kind: 'count-bake', customer: 'farmer', foodKey: 'donutChoco', startAmount: 8, target: 20, badge: '8 + ? = 20' },
      { id: 'd5_3', kind: 'count-bake', customer: 'sunny', foodKey: 'donutPink', startAmount: 9, target: 24, badge: '9 + ? = 24' },
    ],
  },
  {
    id: 6,
    chapterId: 'mixing',
    name: 'Day 6: Tens & Ones Oven',
    mathGoal: 'Two-digit baking orders up to 42 using +10, +5 & +1',
    orderSeconds: 38,
    crates: [1, 5, 10],
    orders: [
      { id: 'd6_1', kind: 'count-bake', customer: 'leo', foodKey: 'donutPlain', startAmount: 0, target: 28, badge: '28' },
      { id: 'd6_2', kind: 'count-bake', customer: 'maya', foodKey: 'cupcake', startAmount: 14, target: 35, badge: '14 + ? = 35' },
      { id: 'd6_3', kind: 'count-bake', customer: 'farmer', foodKey: 'donutPink', startAmount: 17, target: 42, badge: '17 + ? = 42' },
    ],
  },
  {
    id: 7,
    chapterId: 'rush',
    name: 'Day 7: Display Scale',
    mathGoal: 'Compare ready trays (most, fewest & bigger fraction)',
    orderSeconds: 30,
    crates: [1, 5, 10],
    orders: [
      {
        id: 'd7_1',
        kind: 'compare-tray',
        customer: 'sunny',
        mode: 'most',
        badge: 'MOST!',
        trays: [
          { label: '14', value: 14, foodKey: 'donutPink' },
          { label: '19', value: 19, foodKey: 'donutChoco' },
        ],
      },
      {
        id: 'd7_2',
        kind: 'compare-tray',
        customer: 'leo',
        mode: 'fewest',
        badge: 'FEWEST!',
        trays: [
          { label: '26', value: 26, foodKey: 'cupcake' },
          { label: '18', value: 18, foodKey: 'donutPlain' },
        ],
      },
      {
        id: 'd7_3',
        kind: 'compare-tray',
        customer: 'maya',
        mode: 'bigger',
        badge: 'BIGGER!',
        trays: [
          { label: '1/4', value: 0.25, fraction: '1/4' },
          { label: '3/4', value: 0.75, fraction: '3/4' },
        ],
      },
      {
        id: 'd7_4',
        kind: 'compare-tray',
        customer: 'farmer',
        mode: 'most',
        badge: 'MOST!',
        trays: [
          { label: '12 + 9', value: 21, foodKey: 'cupcake' },
          { label: '15 + 8', value: 23, foodKey: 'donutPink' },
        ],
      },
    ],
  },
  {
    id: 8,
    chapterId: 'rush',
    name: 'Day 8: Grand Patisserie',
    mathGoal: 'Full kitchen rush: counting, fractions, combos & compare!',
    orderSeconds: 38,
    crates: [1, 5, 10],
    orders: [
      { id: 'd8_1', kind: 'count-bake', customer: 'maya', foodKey: 'donutPink', startAmount: 12, target: 31, badge: '12 + ? = 31' },
      { id: 'd8_2', kind: 'slice-serve', customer: 'sunny', targetFraction: '3/4', extraToppings: 4, badge: '3/4 + 4' },
      {
        id: 'd8_3',
        kind: 'compare-tray',
        customer: 'leo',
        mode: 'most',
        badge: 'MOST!',
        trays: [
          { label: '18 + 7', value: 25, foodKey: 'donutChoco' },
          { label: '14 + 9', value: 23, foodKey: 'cupcake' },
        ],
      },
      { id: 'd8_4', kind: 'count-bake', customer: 'farmer', foodKey: 'cupcake', startAmount: 16, target: 40, badge: '16 + ? = 40' },
    ],
  },
];
