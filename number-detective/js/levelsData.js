/**
 * The Number Detective — 10 Kid-Friendly Mystery Cases
 * Short, clear prompts and encouraging hints for young learners.
 */

window.DETECTIVE_CASES = [
  {
    id: 1,
    title: "Case 1 – The Missing Number",
    topic: "Multiplication",
    sceneName: "office",
    briefing: {
      lore: "Numbers went missing from the office book! Help put them back.",
      mathConcept: "Multiply two numbers to find the answer! (Example: 7 × 8 = 56)"
    },
    hotspots: [
      { id: "h1", x: 320, y: 220, radius: 18, label: "Book" },
      { id: "h2", x: 480, y: 160, radius: 16, label: "Drawer" },
      { id: "h3", x: 650, y: 210, radius: 18, label: "Clock" }
    ],
    stages: [
      {
        id: "c1_s1",
        title: "Book Clue",
        description: "A number is torn off the page!",
        question: "7 × 8 = ?",
        targetAnswer: "56",
        options: [
          { text: "54", value: "54", correct: false },
          { text: "56", value: "56", correct: true },
          { text: "64", value: "64", correct: false },
          { text: "58", value: "58", correct: false }
        ],
        explanation: "7 × 8 = 56!",
        hint: "7 × 7 = 49, then add 7 more!"
      },
      {
        id: "c1_s2",
        title: "Drawer Note",
        description: "You found a secret note in the desk!",
        question: "9 × 6 = ?",
        targetAnswer: "54",
        options: [
          { text: "45", value: "45", correct: false },
          { text: "54", value: "54", correct: true },
          { text: "56", value: "56", correct: false },
          { text: "63", value: "63", correct: false }
        ],
        explanation: "9 × 6 = 54!",
        hint: "10 × 6 = 60, take away 6!"
      },
      {
        id: "c1_s3",
        title: "Clock Clue",
        description: "One more missing number behind the clock!",
        question: "? × 6 = 48",
        targetAnswer: "8",
        options: [
          { text: "7", value: "7", correct: false },
          { text: "8", value: "8", correct: true },
          { text: "9", value: "9", correct: false },
          { text: "6", value: "6", correct: false }
        ],
        explanation: "8 × 6 = 48!",
        hint: "How many 6s make 48?"
      }
    ]
  },

  {
    id: 2,
    title: "Case 2 – The Secret Pattern",
    topic: "Multiples",
    sceneName: "alley",
    briefing: {
      lore: "Someone dropped number tokens at the subway! Follow the pattern.",
      mathConcept: "Multiples are skip-counting! (4, 8, 12, 16, 20...)"
    },
    hotspots: [
      { id: "h1", x: 260, y: 240, radius: 18, label: "Tiles" },
      { id: "h2", x: 420, y: 180, radius: 16, label: "Map" },
      { id: "h3", x: 600, y: 220, radius: 18, label: "Booth" }
    ],
    stages: [
      {
        id: "c2_s1",
        title: "4s Pattern",
        description: "Count by 4s to fill the gap!",
        question: "4, 8, 12, 16, ?, 24",
        targetAnswer: "20",
        options: [
          { text: "18", value: "18", correct: false },
          { text: "20", value: "20", correct: true },
          { text: "22", value: "22", correct: false },
          { text: "21", value: "21", correct: false }
        ],
        explanation: "16 + 4 = 20!",
        hint: "Add 4 to 16."
      },
      {
        id: "c2_s2",
        title: "7s Pattern",
        description: "Count by 7s on the subway map!",
        question: "7, 14, 21, 28, ?, 42",
        targetAnswer: "35",
        options: [
          { text: "32", value: "32", correct: false },
          { text: "35", value: "35", correct: true },
          { text: "36", value: "36", correct: false },
          { text: "38", value: "38", correct: false }
        ],
        explanation: "28 + 7 = 35!",
        hint: "Add 7 to 28."
      },
      {
        id: "c2_s3",
        title: "Multiple of 6",
        description: "Pick the badge that belongs in the 6s table!",
        question: "Which number is a multiple of 6?",
        targetAnswer: "42",
        options: [
          { text: "25", value: "25", correct: false },
          { text: "38", value: "38", correct: false },
          { text: "42", value: "42", correct: true },
          { text: "45", value: "45", correct: false }
        ],
        explanation: "6 × 7 = 42!",
        hint: "Count by 6s: 30, 36, 42..."
      }
    ]
  },

  {
    id: 3,
    title: "Case 3 – Harbor Crates",
    topic: "Factors",
    sceneName: "warehouse",
    briefing: {
      lore: "24 crates arrived at the harbor! Help sort them into equal groups.",
      mathConcept: "Factors divide a number evenly with nothing left over!"
    },
    hotspots: [
      { id: "h1", x: 280, y: 220, radius: 18, label: "Crate" },
      { id: "h2", x: 490, y: 190, radius: 16, label: "Log" },
      { id: "h3", x: 670, y: 240, radius: 18, label: "Locker" }
    ],
    stages: [
      {
        id: "c3_s1",
        title: "Factor of 24",
        description: "Which number splits 24 into equal rows?",
        question: "Which is a factor of 24?",
        targetAnswer: "6",
        options: [
          { text: "5", value: "5", correct: false },
          { text: "6", value: "6", correct: true },
          { text: "7", value: "7", correct: false },
          { text: "9", value: "9", correct: false }
        ],
        explanation: "4 × 6 = 24!",
        hint: "Try multiplying each number to make 24."
      },
      {
        id: "c3_s2",
        title: "Factor Pair",
        description: "Find two numbers that multiply to 24!",
        question: "Which pair makes 24?",
        targetAnswer: "3 and 8",
        options: [
          { text: "3 and 8", value: "3 and 8", correct: true },
          { text: "4 and 7", value: "4 and 7", correct: false },
          { text: "2 and 14", value: "2 and 14", correct: false },
          { text: "5 and 5", value: "5 and 5", correct: false }
        ],
        explanation: "3 × 8 = 24!",
        hint: "3 groups of 8 = 24."
      },
      {
        id: "c3_s3",
        title: "Not a Factor",
        description: "One number does NOT divide 30 evenly!",
        question: "Which is NOT a factor of 30?",
        targetAnswer: "7",
        options: [
          { text: "2", value: "2", correct: false },
          { text: "3", value: "3", correct: false },
          { text: "5", value: "5", correct: false },
          { text: "7", value: "7", correct: true }
        ],
        explanation: "30 is not in the 7s table!",
        hint: "7s table: 7, 14, 21, 28, 35..."
      }
    ]
  },

  {
    id: 4,
    title: "Case 4 – The Suspect Lineup",
    topic: "Multiplication",
    sceneName: "lineup",
    briefing: {
      lore: "A shiny emerald is missing! Use math clues to catch the thief.",
      mathConcept: "Check each clue using multiplication facts!"
    },
    hotspots: [
      { id: "h1", x: 230, y: 220, radius: 18, label: "#1" },
      { id: "h2", x: 380, y: 220, radius: 18, label: "#2" },
      { id: "h3", x: 530, y: 220, radius: 18, label: "#3" },
      { id: "h4", x: 680, y: 220, radius: 18, label: "#4" }
    ],
    stages: [
      {
        id: "c4_s1",
        title: "Shoe Size",
        description: "Find the thief's shoe size!",
        question: "? × 6 = 42",
        targetAnswer: "7",
        options: [
          { text: "6", value: "6", correct: false },
          { text: "7", value: "7", correct: true },
          { text: "8", value: "8", correct: false },
          { text: "9", value: "9", correct: false }
        ],
        explanation: "7 × 6 = 42!",
        hint: "42 ÷ 6 = 7."
      },
      {
        id: "c4_s2",
        title: "Car Speed",
        description: "How fast did the getaway car go?",
        question: "8 × 9 = ?",
        targetAnswer: "72",
        options: [
          { text: "64", value: "64", correct: false },
          { text: "72", value: "72", correct: true },
          { text: "81", value: "81", correct: false },
          { text: "76", value: "76", correct: false }
        ],
        explanation: "8 × 9 = 72!",
        hint: "8 × 10 = 80, take away 8!"
      },
      {
        id: "c4_s3",
        title: "Secret Locker",
        description: "Find the locker hiding the emerald!",
        question: "9 × 7 = ?",
        targetAnswer: "63",
        options: [
          { text: "56", value: "56", correct: false },
          { text: "63", value: "63", correct: true },
          { text: "72", value: "72", correct: false },
          { text: "67", value: "67", correct: false }
        ],
        explanation: "9 × 7 = 63! Emerald found!",
        hint: "10 × 7 = 70, take away 7!"
      }
    ]
  },

  {
    id: 5,
    title: "Case 5 – Museum Coins",
    topic: "Common Multiples",
    sceneName: "museum",
    briefing: {
      lore: "Gold coins vanished from the museum! Find which numbers are missing.",
      mathConcept: "Common multiples appear in BOTH times tables!"
    },
    hotspots: [
      { id: "h1", x: 260, y: 210, radius: 18, label: "Coins" },
      { id: "h2", x: 460, y: 170, radius: 16, label: "Notes" },
      { id: "h3", x: 640, y: 220, radius: 18, label: "Case" }
    ],
    stages: [
      {
        id: "c5_s1",
        title: "Coin #1",
        description: "Find a number in BOTH the 3s and 5s tables!",
        question: "Multiple of both 3 and 5?",
        targetAnswer: "30",
        options: [
          { text: "20", value: "20", correct: false },
          { text: "25", value: "25", correct: false },
          { text: "30", value: "30", correct: true },
          { text: "35", value: "35", correct: false }
        ],
        explanation: "3 × 10 = 30 and 5 × 6 = 30!",
        hint: "Count by 15s: 15, 30, 45..."
      },
      {
        id: "c5_s2",
        title: "Coin #2",
        description: "Find another multiple of 3 and 5!",
        question: "Multiple of 3 and 5 (40 to 50)?",
        targetAnswer: "45",
        options: [
          { text: "40", value: "40", correct: false },
          { text: "42", value: "42", correct: false },
          { text: "45", value: "45", correct: true },
          { text: "50", value: "50", correct: false }
        ],
        explanation: "5 × 9 = 45 and 3 × 15 = 45!",
        hint: "Ends in 5 and is in the 3s table."
      },
      {
        id: "c5_s3",
        title: "Silver Medal",
        description: "Find a number in BOTH the 4s and 6s tables!",
        question: "Multiple of both 4 and 6?",
        targetAnswer: "24",
        options: [
          { text: "16", value: "16", correct: false },
          { text: "18", value: "18", correct: false },
          { text: "20", value: "20", correct: false },
          { text: "24", value: "24", correct: true }
        ],
        explanation: "4 × 6 = 24!",
        hint: "4 × 6 = 24."
      }
    ]
  },

  {
    id: 6,
    title: "Case 6 – The Locked Vault",
    topic: "Factor Pairs",
    sceneName: "vault",
    briefing: {
      lore: "The evidence vault is locked! Enter the factor pairs to open it.",
      mathConcept: "Factor pairs multiply together to make the target number!"
    },
    hotspots: [
      { id: "h1", x: 300, y: 210, radius: 18, label: "Keypad" },
      { id: "h2", x: 480, y: 170, radius: 16, label: "Dial" },
      { id: "h3", x: 650, y: 220, radius: 18, label: "Safe" }
    ],
    stages: [
      {
        id: "c6_s1",
        title: "Lock 1",
        description: "Complete the factor pair for 36!",
        question: "4 × ? = 36",
        targetAnswer: "9",
        options: [
          { text: "7", value: "7", correct: false },
          { text: "8", value: "8", correct: false },
          { text: "9", value: "9", correct: true },
          { text: "12", value: "12", correct: false }
        ],
        explanation: "4 × 9 = 36!",
        hint: "36 ÷ 4 = 9."
      },
      {
        id: "c6_s2",
        title: "Lock 2",
        description: "Complete the factor pair for 48!",
        question: "6 × ? = 48",
        targetAnswer: "8",
        options: [
          { text: "7", value: "7", correct: false },
          { text: "8", value: "8", correct: true },
          { text: "9", value: "9", correct: false },
          { text: "10", value: "10", correct: false }
        ],
        explanation: "6 × 8 = 48!",
        hint: "Count by 6s up to 48."
      },
      {
        id: "c6_s3",
        title: "Lock 3",
        description: "What is half of 36?",
        question: "Biggest factor of 36 (under 36)?",
        targetAnswer: "18",
        options: [
          { text: "12", value: "12", correct: false },
          { text: "16", value: "16", correct: false },
          { text: "18", value: "18", correct: true },
          { text: "9", value: "9", correct: false }
        ],
        explanation: "18 × 2 = 36! Vault open!",
        hint: "Divide 36 by 2."
      }
    ]
  },

  {
    id: 7,
    title: "Case 7 – The Clock Tower",
    topic: "Lowest Common Multiple",
    sceneName: "clocktower",
    briefing: {
      lore: "Two radios are beeping at the clock tower! Find when they beep together.",
      mathConcept: "Find the smallest number in BOTH skip-counting lists!"
    },
    hotspots: [
      { id: "h1", x: 280, y: 220, radius: 18, label: "Clock" },
      { id: "h2", x: 450, y: 170, radius: 16, label: "Radio" },
      { id: "h3", x: 630, y: 230, radius: 18, label: "Notes" }
    ],
    stages: [
      {
        id: "c7_s1",
        title: "Radio Beep 1",
        description: "One beeps every 4 mins, one every 6 mins.",
        question: "First time 4 and 6 match?",
        targetAnswer: "12",
        options: [
          { text: "10", value: "10", correct: false },
          { text: "12", value: "12", correct: true },
          { text: "16", value: "16", correct: false },
          { text: "24", value: "24", correct: false }
        ],
        explanation: "4s: 4, 8, 12 · 6s: 6, 12!",
        hint: "List 4s (4, 8, 12) and 6s (6, 12)."
      },
      {
        id: "c7_s2",
        title: "Radio Beep 2",
        description: "They matched at 12. When do they match next?",
        question: "Next match after 12?",
        targetAnswer: "24",
        options: [
          { text: "18", value: "18", correct: false },
          { text: "20", value: "20", correct: false },
          { text: "24", value: "24", correct: true },
          { text: "30", value: "30", correct: false }
        ],
        explanation: "12 + 12 = 24!",
        hint: "Add another 12!"
      },
      {
        id: "c7_s3",
        title: "Radio Beep 3",
        description: "One beeps every 3 mins, one every 5 mins.",
        question: "First time 3 and 5 match?",
        targetAnswer: "15",
        options: [
          { text: "8", value: "8", correct: false },
          { text: "10", value: "10", correct: false },
          { text: "15", value: "15", correct: true },
          { text: "30", value: "30", correct: false }
        ],
        explanation: "3 × 5 = 15!",
        hint: "5s: 5, 10, 15. Is 15 in 3s? Yes!"
      }
    ]
  },

  {
    id: 8,
    title: "Case 8 – The Gear Machine",
    topic: "Factor Pairs",
    sceneName: "lab",
    briefing: {
      lore: "The professor's gear machine broke! Match each gear with its pair.",
      mathConcept: "Pick the multiplication pair that makes the gear's number!"
    },
    hotspots: [
      { id: "h1", x: 270, y: 220, radius: 18, label: "Cog 1" },
      { id: "h2", x: 450, y: 180, radius: 16, label: "Dial" },
      { id: "h3", x: 640, y: 230, radius: 18, label: "Gearbox" }
    ],
    stages: [
      {
        id: "c8_s1",
        title: "Gear 56",
        description: "Which pair spins the 56 gear?",
        question: "Which equals 56?",
        targetAnswer: "7 × 8",
        options: [
          { text: "6 × 8", value: "6 × 8", correct: false },
          { text: "7 × 8", value: "7 × 8", correct: true },
          { text: "7 × 9", value: "7 × 9", correct: false },
          { text: "6 × 9", value: "6 × 9", correct: false }
        ],
        explanation: "7 × 8 = 56!",
        hint: "Remember: 5, 6, 7, 8 → 56 = 7 × 8!"
      },
      {
        id: "c8_s2",
        title: "Gear 72",
        description: "Which pair spins the 72 gear?",
        question: "Which equals 72?",
        targetAnswer: "8 × 9",
        options: [
          { text: "7 × 9", value: "7 × 9", correct: false },
          { text: "8 × 8", value: "8 × 8", correct: false },
          { text: "8 × 9", value: "8 × 9", correct: true },
          { text: "9 × 9", value: "9 × 9", correct: false }
        ],
        explanation: "8 × 9 = 72!",
        hint: "8 × 8 = 64, add 8 more!"
      },
      {
        id: "c8_s3",
        title: "Gear 63",
        description: "Last gear! Which pair makes 63?",
        question: "Which equals 63?",
        targetAnswer: "7 × 9",
        options: [
          { text: "6 × 9", value: "6 × 9", correct: false },
          { text: "7 × 9", value: "7 × 9", correct: true },
          { text: "7 × 8", value: "7 × 8", correct: false },
          { text: "8 × 8", value: "8 × 8", correct: false }
        ],
        explanation: "7 × 9 = 63! Machine fixed!",
        hint: "7 × 10 = 70, take away 7!"
      }
    ]
  },

  {
    id: 9,
    title: "Case 9 – The Master Code",
    topic: "Mixed Math",
    sceneName: "telegraph",
    briefing: {
      lore: "The city computer is locked! Crack 3 quick math codes.",
      mathConcept: "Use multiplication, multiples, and factors together!"
    },
    hotspots: [
      { id: "h1", x: 290, y: 220, radius: 18, label: "Screen" },
      { id: "h2", x: 470, y: 170, radius: 16, label: "Tape" },
      { id: "h3", x: 650, y: 220, radius: 18, label: "Switches" }
    ],
    stages: [
      {
        id: "c9_s1",
        title: "Code 1",
        description: "Unlock the first screen!",
        question: "12 × 8 = ?",
        targetAnswer: "96",
        options: [
          { text: "88", value: "88", correct: false },
          { text: "94", value: "94", correct: false },
          { text: "96", value: "96", correct: true },
          { text: "108", value: "108", correct: false }
        ],
        explanation: "12 × 8 = 96!",
        hint: "10 × 8 = 80, plus 2 × 8 = 16!"
      },
      {
        id: "c9_s2",
        title: "Code 2",
        description: "Find a common multiple of 6 and 8!",
        question: "Multiple of 6 and 8 (40 to 50)?",
        targetAnswer: "48",
        options: [
          { text: "42", value: "42", correct: false },
          { text: "44", value: "44", correct: false },
          { text: "48", value: "48", correct: true },
          { text: "54", value: "54", correct: false }
        ],
        explanation: "6 × 8 = 48!",
        hint: "What is 6 × 8?"
      },
      {
        id: "c9_s3",
        title: "Code 3",
        description: "Factors of 28 are: 1, 2, 4, 7, 14, 28.",
        question: "How many factors does 28 have?",
        targetAnswer: "6",
        options: [
          { text: "4", value: "4", correct: false },
          { text: "5", value: "5", correct: false },
          { text: "6", value: "6", correct: true },
          { text: "8", value: "8", correct: false }
        ],
        explanation: "28 has 6 factors! Code cracked!",
        hint: "Count the list: 1, 2, 4, 7, 14, 28."
      }
    ]
  },

  {
    id: 10,
    title: "Case 10 – The Final Mystery",
    topic: "All Skills",
    sceneName: "cityhall",
    briefing: {
      lore: "Solve 4 final clues at City Hall to catch the Phantom Factor!",
      mathConcept: "Show off everything you learned: Multiply, Multiples & Factors!"
    },
    hotspots: [
      { id: "h1", x: 250, y: 220, radius: 18, label: "Podium" },
      { id: "h2", x: 420, y: 180, radius: 16, label: "Safe" },
      { id: "h3", x: 590, y: 220, radius: 18, label: "Statue" }
    ],
    stages: [
      {
        id: "c10_s1",
        title: "Final Clue 1",
        description: "Crack the first seal!",
        question: "9 × 8 = ?",
        targetAnswer: "72",
        options: [
          { text: "64", value: "64", correct: false },
          { text: "72", value: "72", correct: true },
          { text: "81", value: "81", correct: false },
          { text: "76", value: "76", correct: false }
        ],
        explanation: "9 × 8 = 72!",
        hint: "9 groups of 8 is 72."
      },
      {
        id: "c10_s2",
        title: "Final Clue 2",
        description: "Check the 6s times table!",
        question: "Is 72 a multiple of 6?",
        targetAnswer: "Yes",
        options: [
          { text: "Yes (6 × 12 = 72)", value: "Yes", correct: true },
          { text: "No", value: "No", correct: false }
        ],
        explanation: "Yes! 6 × 12 = 72!",
        hint: "6 × 10 = 60, plus 6 × 2 = 12!"
      },
      {
        id: "c10_s3",
        title: "Final Clue 3",
        description: "Pick a factor pair of 72!",
        question: "Which pair makes 72?",
        targetAnswer: "8 and 9",
        options: [
          { text: "8 and 9", value: "8 and 9", correct: true },
          { text: "6 and 11", value: "6 and 11", correct: false },
          { text: "7 and 10", value: "7 and 10", correct: false },
          { text: "5 and 14", value: "5 and 14", correct: false }
        ],
        explanation: "8 × 9 = 72!",
        hint: "Look back at Clue 1!"
      },
      {
        id: "c10_s4",
        title: "Final Clue 4",
        description: "Catch the getaway boat!",
        question: "First number in both 8s and 12s?",
        targetAnswer: "24",
        options: [
          { text: "16", value: "16", correct: false },
          { text: "20", value: "20", correct: false },
          { text: "24", value: "24", correct: true },
          { text: "32", value: "32", correct: false }
        ],
        explanation: "8 × 3 = 24 and 12 × 2 = 24! You caught the villain! 🏆",
        hint: "8s: 8, 16, 24 · 12s: 12, 24!"
      }
    ]
  }
];
