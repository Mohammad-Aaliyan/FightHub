
require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");

const Crossword = require("../models/Crossword");
const CrosswordTrickQuestion = require("../models/CrosswordTrickQuestion");
const User = require("../models/User");

const GRID_SIZE = 31;
const MAX_PUZZLE_SIZE = 20;
const TIME_LIMIT_SECONDS = 1800;

const MAX_QUESTION_SELECTION_ATTEMPTS = 100;
const MAX_LAYOUT_ATTEMPTS_PER_SELECTION = 12;
const MAX_SEARCH_NODES = 18000;

const fightHubQuestions = [
  {
    question: "What is our server called?",
    answer: "FIGHTHUB",
    options: ["FIGHTHUB", "FIGHTHUB RSVP GAMES", "RSVP GAMES", "FIGHT CLUB"]
  },
  {
    question: "Which game is our server about?",
    answer: "DANK MEMER",
    options: ["DANK MEMER", "MINECRAFT", "ROBLOX", "GAMING"]
  },
  {
    question: "What year did FightHub start?",
    answer: "2024",
    options: ["2022", "2023", "2024", "2025"]
  },
  {
    question: "Where do you go for help?",
    answer: "SUPPORT",
    options: ["GENERAL", "SUPPORT", "CHAT", "REPORTS"]
  },
  {
    question: "Who is the highest staff member?",
    answer: "OWNER",
    options: ["ADMIN", "MODERATOR", "OWNER", "MANAGER"]
  },
  {
    question: "Which bot helps with events and moderation?",
    answer: "CARBON",
    options: ["CARBON", "MEE6", "DYNO", "PROBOT"]
  },
  {
    question: "Which bot helps moderate the server?",
    answer: "CARL BOT",
    options: ["MEE6", "CARL BOT", "AMARI", "DANK MEMER"]
  },
  {
    question: "Who has the most Amari levels?",
    answer: "TEE",
    options: ["TEE", "DAUNT", "CARBON", "OWNER"]
  },
  {
    question: "Who owns FightHub?",
    answer: "DAUNT",
    options: ["TEE", "DAUNT", "CARBON", "FIGHTHUB"]
  },
  {
    question: "Which event was hosted recently?",
    answer: "MAFIA",
    options: ["MAFIA", "TRIVIA", "CROSSWORD", "GUESS THE ITEM"]
  }
];

const crosswordData = [
  {
    title: "Christmas Traditions Challenge",
    description: "An easy crossword about Christmas gifts and decorations.",
    words: [
      ["SANTA", "Who brings gifts at Christmas?", 10],
      ["TREE", "What do people decorate with lights?", 10],
      ["STAR", "What can go on top of a Christmas tree?", 10],
      ["GIFT", "Another word for a present.", 10],
      ["ELF", "One of Santa's little helpers.", 10],
      ["BELL", "What makes a ringing sound?", 10],
      ["SOCK", "What do people hang up for Santa?", 10],
      ["CANDY", "A sweet treat.", 10],
      ["LIGHTS", "Bright decorations on a Christmas tree.", 10],
      ["WREATH", "A round decoration hung on a door.", 10]
    ]
  },
  {
    title: "Christmas Movies and Music Challenge",
    description: "An easy crossword about Christmas characters and songs.",
    words: [
      ["GRINCH", "The green character who hates Christmas.", 10],
      ["FROSTY", "A snowman who comes to life.", 10],
      ["RUDOLPH", "The reindeer with a red nose.", 10],
      ["KEVIN", "The boy in the movie Home Alone.", 10],
      ["CAROL", "A Christmas song.", 10],
      ["SNOWMAN", "A person made out of snow.", 10],
      ["SLEIGH", "What Santa rides in.", 10],
      ["SONG", "Something you sing.", 10],
      ["FILM", "Another word for a movie.", 10],
      ["NOEL", "Another word for Christmas.", 10]
    ]
  },
  {
    title: "Winter and Christmas Fun Challenge",
    description: "A simple crossword about cold weather and winter clothes.",
    words: [
      ["SNOW", "White flakes that fall from the sky.", 10],
      ["ICE", "Frozen water.", 10],
      ["COLD", "The opposite of hot.", 10],
      ["HAT", "Something warm you wear on your head.", 10],
      ["COAT", "Warm clothing worn outside.", 10],
      ["GLOVES", "You wear these on your hands.", 10],
      ["SCARF", "You wear this around your neck.", 10],
      ["BOOTS", "Shoes often worn in snow.", 10],
      ["FIRE", "Something that keeps you warm.", 10],
      ["COCOA", "A warm chocolate drink.", 10]
    ]
  },
  {
    title: "Christmas Around the World Challenge",
    description: "An easy crossword about Christmas food and celebrations.",
    words: [
      ["ANGEL", "A figure often used as a Christmas decoration.", 10],
      ["HOLLY", "A plant with green leaves and red berries.", 10],
      ["GIFT", "Something you give to another person.", 10],
      ["CAKE", "A sweet dessert.", 10],
      ["FOOD", "Something we eat.", 10],
      ["FAMILY", "People who celebrate Christmas together.", 10],
      ["DINNER", "The main evening meal.", 10],
      ["COOKIE", "A small sweet baked treat.", 10],
      ["RIBBON", "A strip used to decorate a present.", 10],
      ["CARD", "A message sent to someone for Christmas.", 10]
    ]
  },
  {
    title: "Ultimate Christmas Fun Challenge",
    description: "A beginner-friendly crossword with familiar Christmas words.",
    words: [
      ["REINDEER", "Animals that pull Santa's sleigh.", 10],
      ["SANTA", "The famous Christmas gift giver.", 10],
      ["NORTH", "The direction of the North Pole.", 10],
      ["SLEIGH", "Santa's ride.", 10],
      ["CHIMNEY", "Santa is said to come down this.", 10],
      ["MERRY", "The word used in Merry Christmas.", 10],
      ["JOLLY", "Another word for happy.", 10],
      ["TREE", "People decorate this at Christmas.", 10],
      ["STAR", "A decoration shaped like this goes on a tree.", 10],
      ["ELF", "One of Santa's little helpers.", 10]
    ]
  }
];

function normalizeAnswer(answer) {
  return String(answer || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

function shuffle(array) {
  const result = [...array];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

function createGrid() {
  return Array.from(
    { length: GRID_SIZE },
    () => Array(GRID_SIZE).fill("")
  );
}

function getPosition(row, col, index, direction) {
  return {
    row: row + (direction === "down" ? index : 0),
    col: col + (direction === "across" ? index : 0)
  };
}

function canPlace(grid, answer, row, col, direction) {
  const dr = direction === "down" ? 1 : 0;
  const dc = direction === "across" ? 1 : 0;

  const endRow = row + dr * (answer.length - 1);
  const endCol = col + dc * (answer.length - 1);

  if (
    row < 1 ||
    col < 1 ||
    endRow >= GRID_SIZE - 1 ||
    endCol >= GRID_SIZE - 1
  ) {
    return false;
  }

  let minRow = Math.min(row, endRow);
  let maxRow = Math.max(row, endRow);
  let minCol = Math.min(col, endCol);
  let maxCol = Math.max(col, endCol);

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] !== "") {
        minRow = Math.min(minRow, r);
        maxRow = Math.max(maxRow, r);
        minCol = Math.min(minCol, c);
        maxCol = Math.max(maxCol, c);
      }
    }
  }

  if (
    maxRow - minRow + 3 > MAX_PUZZLE_SIZE ||
    maxCol - minCol + 3 > MAX_PUZZLE_SIZE
  ) {
    return false;
  }

  if (grid[row - dr][col - dc] !== "") return false;
  if (grid[endRow + dr][endCol + dc] !== "") return false;

  let intersections = 0;

  for (let i = 0; i < answer.length; i++) {
    const currentRow = row + dr * i;
    const currentCol = col + dc * i;
    const existing = grid[currentRow][currentCol];

    if (existing !== "" && existing !== answer[i]) {
      return false;
    }

    if (existing === answer[i] && existing !== "") {
      intersections++;
      continue;
    }

    if (direction === "across") {
      if (grid[currentRow - 1][currentCol] !== "") return false;
      if (grid[currentRow + 1][currentCol] !== "") return false;
    } else {
      if (grid[currentRow][currentCol - 1] !== "") return false;
      if (grid[currentRow][currentCol + 1] !== "") return false;
    }
  }

  return intersections > 0;
}

function placeWord(grid, answer, row, col, direction) {
  const changedCells = [];

  for (let i = 0; i < answer.length; i++) {
    const position = getPosition(row, col, i, direction);

    if (grid[position.row][position.col] === "") {
      grid[position.row][position.col] = answer[i];
      changedCells.push(position);
    }
  }

  return changedCells;
}

function removeWord(grid, changedCells) {
  for (const cell of changedCells) {
    grid[cell.row][cell.col] = "";
  }
}

function getCandidates(grid, answer, placed) {
  const candidates = new Map();

  for (const existing of placed) {
    for (let newIndex = 0; newIndex < answer.length; newIndex++) {
      for (
        let existingIndex = 0;
        existingIndex < existing.answer.length;
        existingIndex++
      ) {
        if (answer[newIndex] !== existing.answer[existingIndex]) {
          continue;
        }

        const direction =
          existing.direction === "across" ? "down" : "across";

        const position = getPosition(
          existing.row,
          existing.col,
          existingIndex,
          existing.direction
        );

        const row =
          position.row - (direction === "down" ? newIndex : 0);

        const col =
          position.col - (direction === "across" ? newIndex : 0);

        const key = `${row}-${col}-${direction}`;

        if (candidates.has(key)) continue;

        if (!canPlace(grid, answer, row, col, direction)) continue;

        let intersections = 0;

        for (let i = 0; i < answer.length; i++) {
          const cell = getPosition(row, col, i, direction);

          if (grid[cell.row][cell.col] === answer[i]) {
            intersections++;
          }
        }

        candidates.set(key, {
          row,
          col,
          direction,
          intersections
        });
      }
    }
  }

  return shuffle([...candidates.values()]).sort(
    (a, b) => b.intersections - a.intersections
  );
}

function searchCrossword(grid, remainingWords, placed, state) {
  state.nodes++;

  if (state.nodes > MAX_SEARCH_NODES) {
    return false;
  }

  if (remainingWords.length === 0) {
    return (
      placed.length === 15 &&
      placed.some(entry => entry.direction === "across") &&
      placed.some(entry => entry.direction === "down")
    );
  }

  let bestChoice = null;

  for (const word of remainingWords) {
    const candidates = getCandidates(
      grid,
      word.answer,
      placed
    );

    if (candidates.length === 0) continue;

    if (
      !bestChoice ||
      candidates.length < bestChoice.candidates.length
    ) {
      bestChoice = {
        word,
        candidates
      };
    }
  }

  if (!bestChoice) {
    return false;
  }

  const nextRemaining = remainingWords.filter(
    word => word !== bestChoice.word
  );

  for (const candidate of bestChoice.candidates) {
    if (state.nodes > MAX_SEARCH_NODES) return false;

    if (
      !canPlace(
        grid,
        bestChoice.word.answer,
        candidate.row,
        candidate.col,
        candidate.direction
      )
    ) {
      continue;
    }

    const changedCells = placeWord(
      grid,
      bestChoice.word.answer,
      candidate.row,
      candidate.col,
      candidate.direction
    );

    placed.push({
      ...bestChoice.word,
      row: candidate.row,
      col: candidate.col,
      direction: candidate.direction
    });

    if (
      searchCrossword(
        grid,
        nextRemaining,
        placed,
        state
      )
    ) {
      return true;
    }

    placed.pop();
    removeWord(grid, changedCells);
  }

  return false;
}

function trimGrid(grid, entries) {
  const occupied = [];

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      if (grid[row][col] !== "") {
        occupied.push({ row, col });
      }
    }
  }

  if (!occupied.length) {
    throw new Error("Generated crossword has no occupied cells.");
  }

  const minRow = Math.min(...occupied.map(cell => cell.row));
  const maxRow = Math.max(...occupied.map(cell => cell.row));
  const minCol = Math.min(...occupied.map(cell => cell.col));
  const maxCol = Math.max(...occupied.map(cell => cell.col));

  const startRow = Math.max(0, minRow - 1);
  const startCol = Math.max(0, minCol - 1);
  const endRow = Math.min(GRID_SIZE - 1, maxRow + 1);
  const endCol = Math.min(GRID_SIZE - 1, maxCol + 1);

  const rows = endRow - startRow + 1;
  const cols = endCol - startCol + 1;

  if (rows > MAX_PUZZLE_SIZE || cols > MAX_PUZZLE_SIZE) {
    throw new Error(
      `Generated grid exceeds ${MAX_PUZZLE_SIZE}x${MAX_PUZZLE_SIZE}.`
    );
  }

  const adjustedEntries = entries.map(entry => ({
    ...entry,
    row: entry.row - startRow,
    col: entry.col - startCol
  }));

  return {
    entries: adjustedEntries,
    rows,
    cols
  };
}

function numberEntries(entries) {
  const starts = new Map();

  for (const entry of entries) {
    const key = `${entry.row}-${entry.col}`;

    if (!starts.has(key)) {
      starts.set(key, []);
    }

    starts.get(key).push(entry);
  }

  const sortedStarts = [...starts.entries()].sort((a, b) => {
    const [rowA, colA] = a[0].split("-").map(Number);
    const [rowB, colB] = b[0].split("-").map(Number);

    return rowA - rowB || colA - colB;
  });

  let number = 1;

  for (const [, matchingEntries] of sortedStarts) {
    for (const entry of matchingEntries) {
      entry.number = number;
    }

    number++;
  }

  return entries.map(entry => ({
    number: entry.number,
    direction: entry.direction,
    row: entry.row,
    col: entry.col,
    clue: entry.clue,
    answer: entry.answer,
    points: entry.points
  }));
}

function selectFightHubQuestions() {
  return shuffle(fightHubQuestions).slice(0, 5);
}

function buildPuzzleWords(definition, selectedQuestions) {
  const christmasWords = definition.words.map(word => [...word]);

  const fightHubWords = selectedQuestions.map(question => [
    question.answer,
    question.question,
    15
  ]);

  const combinedWords = [
    ...christmasWords,
    ...fightHubWords
  ];

  const answers = combinedWords.map(word =>
    normalizeAnswer(word[0])
  );

  if (combinedWords.length !== 15) {
    return null;
  }

  if (answers.some(answer => !answer)) {
    return null;
  }

  if (new Set(answers).size !== answers.length) {
    return null;
  }

  return combinedWords;
}

function generateLayout(words, title) {
  const normalizedWords = words.map(([rawAnswer, clue, points]) => ({
    answer: normalizeAnswer(rawAnswer),
    clue,
    points
  }));

  const answers = normalizedWords.map(word => word.answer);

  if (
    answers.some(answer => !answer) ||
    new Set(answers).size !== answers.length ||
    normalizedWords.length !== 15
  ) {
    return null;
  }

  for (
    let attempt = 1;
    attempt <= MAX_LAYOUT_ATTEMPTS_PER_SELECTION;
    attempt++
  ) {
    const grid = createGrid();
    const placed = [];

    const orderedWords = shuffle(normalizedWords).sort(
      (a, b) => b.answer.length - a.answer.length
    );

    const firstWord = orderedWords[0];
    const firstRow = Math.floor(GRID_SIZE / 2);
    const firstCol = Math.floor(
      (GRID_SIZE - firstWord.answer.length) / 2
    );

    placeWord(
      grid,
      firstWord.answer,
      firstRow,
      firstCol,
      "across"
    );

    placed.push({
      ...firstWord,
      row: firstRow,
      col: firstCol,
      direction: "across"
    });

    const state = { nodes: 0 };

    const successful = searchCrossword(
      grid,
      orderedWords.slice(1),
      placed,
      state
    );

    if (!successful) continue;

    const acrossCount = placed.filter(
      entry => entry.direction === "across"
    ).length;

    const downCount = placed.filter(
      entry => entry.direction === "down"
    ).length;

    if (
      placed.length !== 15 ||
      acrossCount === 0 ||
      downCount === 0
    ) {
      continue;
    }

    const trimmed = trimGrid(grid, placed);

    const entries = numberEntries(trimmed.entries);

    console.log(
      `${title}: layout attempt ${attempt}, nodes ${state.nodes}`
    );

    console.log(
      `${title}: ${acrossCount} Across, ${downCount} Down, ${trimmed.rows}x${trimmed.cols}`
    );

    return {
      entries,
      rows: trimmed.rows,
      cols: trimmed.cols
    };
  }

  return null;
}

function generateEntries(definition) {
  for (
    let selectionAttempt = 1;
    selectionAttempt <= MAX_QUESTION_SELECTION_ATTEMPTS;
    selectionAttempt++
  ) {
    const selectedQuestions = selectFightHubQuestions();

    const words = buildPuzzleWords(
      definition,
      selectedQuestions
    );

    if (!words) {
      console.log(
        `${definition.title}: skipped question selection ${selectionAttempt} because of duplicate answers.`
      );

      continue;
    }

    console.log(
      `${definition.title}: trying FightHub question selection ${selectionAttempt}`
    );

    const generated = generateLayout(
      words,
      definition.title
    );

    if (!generated) {
      continue;
    }

    return {
      ...generated,
      selectedQuestions
    };
  }

  throw new Error(
    `${definition.title}: could not generate a complete 15-entry crossword after ${MAX_QUESTION_SELECTION_ATTEMPTS} different FightHub selections. No new puzzle was saved.`
  );
}

function preserveEntryIds(existingEntries, newEntries) {
  const oldEntries = new Map(
    existingEntries.map(entry => [
      normalizeAnswer(entry.answer),
      entry._id
    ])
  );

  return newEntries.map(entry => {
    const existingId = oldEntries.get(
      normalizeAnswer(entry.answer)
    );

    return existingId
      ? { ...entry, _id: existingId }
      : entry;
  });
}

function buildFightHubAssignments(entries, selectedQuestions) {
  return selectedQuestions.map(question => {
    const answer = normalizeAnswer(question.answer);

    const matchingEntry = entries.find(
      entry => normalizeAnswer(entry.answer) === answer
    );

    if (!matchingEntry) {
      throw new Error(
        `No crossword entry exists for FightHub answer: ${question.answer}`
      );
    }

    const options = question.options.map(option =>
      String(option).trim()
    );

    if (
      !options.some(option =>
        normalizeAnswer(option) === answer
      )
    ) {
      throw new Error(
        `FightHub options do not contain the correct answer: ${question.answer}`
      );
    }

    return {
      entry: matchingEntry._id,
      question: question.question,
      answer,
      options
    };
  });
}

async function seedCrosswords() {
  await connectDB();

  const admin = await User.findOne({
    role: "admin",
    isActive: true
  }).sort({ createdAt: 1 });

  if (!admin) {
    throw new Error("No active admin account was found.");
  }

  console.log("Starting crossword seed...");
  console.log(`Using admin: ${admin.discordUsername || admin._id}`);

  for (const definition of crosswordData) {
    console.log("");
    console.log(`Generating: ${definition.title}`);

    const generated = generateEntries(definition);

    if (
      generated.entries.length !== 15 ||
      generated.rows > MAX_PUZZLE_SIZE ||
      generated.cols > MAX_PUZZLE_SIZE
    ) {
      throw new Error(
        `${definition.title}: generated puzzle failed validation.`
      );
    }

    let crossword = await Crossword.findOne({
      title: definition.title
    });

    if (crossword) {
      const preservedEntries = preserveEntryIds(
        crossword.entries,
        generated.entries
      );

      crossword.description = definition.description;
      crossword.rows = generated.rows;
      crossword.cols = generated.cols;
      crossword.entries = preservedEntries;
      crossword.timeLimitSeconds = TIME_LIMIT_SECONDS;

      await crossword.save();

      console.log(`Updated existing puzzle: ${definition.title}`);
    } else {
      crossword = await Crossword.create({
        title: definition.title,
        description: definition.description,
        rows: generated.rows,
        cols: generated.cols,
        entries: generated.entries,
        timeLimitSeconds: TIME_LIMIT_SECONDS,
        status: "draft"
      });

      console.log(`Created puzzle: ${definition.title}`);
    }

    const assignments = buildFightHubAssignments(
      crossword.entries,
      generated.selectedQuestions
    );

    await CrosswordTrickQuestion.deleteMany({
      crossword: crossword._id,
      question: {
        $in: fightHubQuestions.map(question => question.question)
      }
    });

    await CrosswordTrickQuestion.insertMany(
      assignments.map(assignment => ({
        crossword: crossword._id,
        entry: assignment.entry,
        question: assignment.question,
        answer: assignment.answer,
        options: assignment.options,
        createdBy: admin._id,
        isActive: true
      }))
    );

    const acrossCount = crossword.entries.filter(
      entry => entry.direction === "across"
    ).length;

    const downCount = crossword.entries.filter(
      entry => entry.direction === "down"
    ).length;

    console.log(`Christmas entries: ${definition.words.length}`);
    console.log(`FightHub entries: ${assignments.length}`);
    console.log(`Total entries: ${crossword.entries.length}`);
    console.log(`Across: ${acrossCount}`);
    console.log(`Down: ${downCount}`);
    console.log(`Grid: ${generated.rows}x${generated.cols}`);
    console.log("--------------------------------");
  }

  console.log("");
  console.log("================================");
  console.log("CROSSWORD SEED COMPLETED");
  console.log("================================");
  console.log(`Puzzles: ${crosswordData.length}`);
  console.log("Christmas entries per puzzle: 10");
  console.log("FightHub entries per puzzle: 5");
  console.log("Total entries per puzzle: 15");
  console.log(`Maximum grid: ${MAX_PUZZLE_SIZE}x${MAX_PUZZLE_SIZE}`);
  console.log(`Time limit: ${TIME_LIMIT_SECONDS / 60} minutes`);
}

seedCrosswords()
  .catch(error => {
    console.error("Crossword seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
