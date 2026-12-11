import {
  ForceId,
  TRUE_FALSE_QUESTIONS,
  WORD_JUMBLE_PUZZLES,
} from "./lessonData";

export type GameScreenState = "title" | "playing" | "paused" | "gameover" | "battle";

export interface RelayPlacementResult {
  isComplete: boolean;
  correctCount: number;
  allCorrect: boolean;
  perSlotCorrect: Record<number, boolean>;
}

export function evaluateRelayOrder(
  slots: Array<ForceId | null>
): RelayPlacementResult {
  const expected: ForceId[] = ["thrust", "lift", "drag", "weight"];
  const perSlotCorrect: Record<number, boolean> = {};
  let correctCount = 0;
  let filledCount = 0;

  for (let i = 0; i < 4; i++) {
    const val = slots[i] ?? null;
    if (val !== null) {
      filledCount++;
    }
    const ok = val === expected[i];
    perSlotCorrect[i] = ok;
    if (ok) {
      correctCount++;
    }
  }

  return {
    isComplete: filledCount === 4,
    correctCount,
    allCorrect: filledCount === 4 && correctCount === 4,
    perSlotCorrect,
  };
}

export type DiagramSlot = "front" | "above" | "below" | "back";

export function evaluateDiagramLabels(
  placements: Record<DiagramSlot, ForceId | null>
): {
  filledCount: number;
  correctCount: number;
  allCorrect: boolean;
  perSlotCorrect: Record<DiagramSlot, boolean>;
} {
  const expected: Record<DiagramSlot, ForceId> = {
    front: "thrust",
    above: "lift",
    below: "weight",
    back: "drag",
  };

  const perSlotCorrect: Record<DiagramSlot, boolean> = {
    front: placements.front === expected.front,
    above: placements.above === expected.above,
    below: placements.below === expected.below,
    back: placements.back === expected.back,
  };

  const slots: DiagramSlot[] = ["front", "above", "below", "back"];
  let filledCount = 0;
  let correctCount = 0;

  for (const slot of slots) {
    if (placements[slot] !== null) {
      filledCount++;
    }
    if (perSlotCorrect[slot]) {
      correctCount++;
    }
  }

  return {
    filledCount,
    correctCount,
    allCorrect: filledCount === 4 && correctCount === 4,
    perSlotCorrect,
  };
}

export function evaluateTrueFalseAnswer(
  questionId: string,
  userAnswer: boolean
): { isCorrect: boolean; correctAnswer: boolean; feedback: string } {
  const q = TRUE_FALSE_QUESTIONS.find((item) => item.id === questionId);
  if (!q) {
    return {
      isCorrect: false,
      correctAnswer: false,
      feedback: "Question not found.",
    };
  }
  return {
    isCorrect: q.answer === userAnswer,
    correctAnswer: q.answer,
    feedback: q.feedback,
  };
}

export function evaluateWordJumble(
  puzzleId: string,
  chosenWords: string[]
): { isComplete: boolean; isCorrect: boolean; expectedSentence: string } {
  const puzzle = WORD_JUMBLE_PUZZLES.find((p) => p.id === puzzleId);
  if (!puzzle) {
    return { isComplete: false, isCorrect: false, expectedSentence: "" };
  }
  const expectedSentence = puzzle.targetWords.join(" ");
  const isComplete = chosenWords.length === puzzle.targetWords.length;
  const isCorrect =
    isComplete &&
    puzzle.targetWords.every((word, idx) => chosenWords[idx] === word);
  return {
    isComplete,
    isCorrect,
    expectedSentence,
  };
}

export function calculateStarReward(
  completedStages: number,
  totalStarsEarned: number,
  ringsCollected: number
): {
  totalScore: number;
  pilotRank: "Cadet Flyer" | "Sky Navigator" | "Captain Aviator" | "Master Pilot";
} {
  const totalScore =
    completedStages * 25 + totalStarsEarned * 10 + ringsCollected * 15;
  let pilotRank:
    | "Cadet Flyer"
    | "Sky Navigator"
    | "Captain Aviator"
    | "Master Pilot" = "Cadet Flyer";
  if (totalScore >= 260) {
    pilotRank = "Master Pilot";
  } else if (totalScore >= 180) {
    pilotRank = "Captain Aviator";
  } else if (totalScore >= 100) {
    pilotRank = "Sky Navigator";
  }
  return { totalScore, pilotRank };
}
