import { ForceId } from "./lessonData";

export type TeamId = "blue" | "orange";
export type BattleLayoutMode = "side-by-side" | "face-to-face";
export type BattlePhase = "answering" | "reveal" | "finished";

export interface BattleQuestion {
  id: string;
  category: string;
  prompt: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
  forceImage?: ForceId | "airliner";
}

export const TEAM_BATTLE_QUESTIONS: BattleQuestion[] = [
  {
    id: "tb-thrust",
    category: "Four Forces",
    prompt: "Look at the spinning propeller! Which force pushes a plane forward?",
    options: ["Thrust", "Drag", "Weight"],
    correctIndex: 0,
    explanation: "Thrust pushes the aeroplane forward using engines or a propeller!",
    forceImage: "thrust",
  },
  {
    id: "tb-lift",
    category: "Four Forces",
    prompt: "Curved wings make fast air lift the plane up. What is this upward force?",
    options: ["Weight", "Lift", "Drag"],
    correctIndex: 1,
    explanation: "Lift pushes the plane upward because air pressure is lower on top of the curved wing.",
    forceImage: "lift",
  },
  {
    id: "tb-drag",
    category: "Four Forces",
    prompt: "Just like walking against a strong wind, what force slows a plane down?",
    options: ["Drag", "Thrust", "Lift"],
    correctIndex: 0,
    explanation: "Drag is the air pushing back against the plane to slow it down.",
    forceImage: "drag",
  },
  {
    id: "tb-weight",
    category: "Gravity Check",
    prompt: "Gravity pulls the aeroplane toward the ground. Which force is caused by gravity?",
    options: ["Lift", "Thrust", "Weight"],
    correctIndex: 2,
    explanation: "Weight is caused by gravity pulling the plane downward.",
    forceImage: "weight",
  },
  {
    id: "tb-count",
    category: "True or False",
    prompt: "True or False: There are only THREE forces that keep a plane flying.",
    options: ["True (3 forces)", "False (4 forces)", "False (2 forces)"],
    correctIndex: 1,
    explanation: "False! There are FOUR forces: Thrust, Lift, Drag, and Weight.",
    forceImage: "airliner",
  },
  {
    id: "tb-wing-shape",
    category: "Wing Science",
    prompt: "What shape are an aeroplane's wings to help create Lift?",
    options: [
      "Curved on top, smooth underneath",
      "Square on top, pointed underneath",
      "Completely round like a ball",
    ],
    correctIndex: 0,
    explanation: "Curved tops and smooth bottoms let air move faster on top to create Lift!",
  },
  {
    id: "tb-jet",
    category: "Engines",
    prompt: "According to the lesson video, how does a passenger jet produce Thrust?",
    options: [
      "Using strong jet engines",
      "Using giant anchor ropes",
      "Using party balloons inside",
    ],
    correctIndex: 0,
    explanation: "Passenger jets use powerful jet engines to push forward with Thrust!",
  },
  {
    id: "tb-balance",
    category: "Plane Design",
    prompt: "Why are aeroplanes carefully designed to distribute their weight evenly?",
    options: [
      "To stay balanced in flight",
      "To make louder wind noise",
      "To stop air from flowing",
    ],
    correctIndex: 0,
    explanation: "Even weight distribution keeps the plane steady instead of heavy in one spot!",
  },
];

export interface TeamProgress {
  id: TeamId;
  name: string;
  score: number;
  correctCount: number;
  streak: number;
  bestStreak: number;
}

export interface TeamAnswerSelection {
  optionIndex: number;
  order: 1 | 2;
  remainingSeconds: number;
}

export interface TeamRoundOutcome {
  correctIndex: number;
  blueCorrect: boolean;
  orangeCorrect: boolean;
  bluePoints: number;
  orangePoints: number;
  fastestCorrectTeam: TeamId | null;
}

export interface TeamBattleState {
  questions: BattleQuestion[];
  roundIndex: number;
  phase: BattlePhase;
  layoutMode: BattleLayoutMode;
  blue: TeamProgress;
  orange: TeamProgress;
  answers: Record<TeamId, TeamAnswerSelection | null>;
  lastOutcome: TeamRoundOutcome | null;
}

export function createInitialBattleState(
  questions: BattleQuestion[] = TEAM_BATTLE_QUESTIONS,
  names?: { blue?: string; orange?: string }
): TeamBattleState {
  return {
    questions,
    roundIndex: 0,
    phase: "answering",
    layoutMode: "side-by-side",
    blue: {
      id: "blue",
      name: names?.blue?.trim() || "Blue Jets",
      score: 0,
      correctCount: 0,
      streak: 0,
      bestStreak: 0,
    },
    orange: {
      id: "orange",
      name: names?.orange?.trim() || "Orange Falcons",
      score: 0,
      correctCount: 0,
      streak: 0,
      bestStreak: 0,
    },
    answers: {
      blue: null,
      orange: null,
    },
    lastOutcome: null,
  };
}

function scoreTeamForRound(
  team: TeamProgress,
  selection: TeamAnswerSelection | null,
  correctIndex: number,
  isFastestCorrect: boolean
): { updated: TeamProgress; points: number; isCorrect: boolean } {
  const isCorrect = selection !== null && selection.optionIndex === correctIndex;
  if (!isCorrect) {
    return {
      updated: {
        ...team,
        streak: 0,
      },
      points: 0,
      isCorrect: false,
    };
  }

  const nextStreak = team.streak + 1;
  const basePoints = 100;
  const speedBonus = isFastestCorrect ? 50 : 20;
  const streakBonus = nextStreak >= 2 ? Math.min(50, (nextStreak - 1) * 25) : 0;
  const points = basePoints + speedBonus + streakBonus;

  return {
    updated: {
      ...team,
      score: team.score + points,
      correctCount: team.correctCount + 1,
      streak: nextStreak,
      bestStreak: Math.max(team.bestStreak, nextStreak),
    },
    points,
    isCorrect: true,
  };
}

export function resolveBattleRound(state: TeamBattleState): TeamBattleState {
  if (state.phase !== "answering") {
    return state;
  }

  const currentQuestion = state.questions[state.roundIndex];
  if (!currentQuestion) {
    return { ...state, phase: "finished" };
  }

  const blueAns = state.answers.blue;
  const orangeAns = state.answers.orange;

  const blueRight = blueAns !== null && blueAns.optionIndex === currentQuestion.correctIndex;
  const orangeRight = orangeAns !== null && orangeAns.optionIndex === currentQuestion.correctIndex;

  let fastestCorrectTeam: TeamId | null = null;
  if (blueRight && !orangeRight) {
    fastestCorrectTeam = "blue";
  } else if (orangeRight && !blueRight) {
    fastestCorrectTeam = "orange";
  } else if (blueRight && orangeRight && blueAns && orangeAns) {
    fastestCorrectTeam = blueAns.order <= orangeAns.order ? "blue" : "orange";
  }

  const blueRes = scoreTeamForRound(
    state.blue,
    blueAns,
    currentQuestion.correctIndex,
    fastestCorrectTeam === "blue"
  );
  const orangeRes = scoreTeamForRound(
    state.orange,
    orangeAns,
    currentQuestion.correctIndex,
    fastestCorrectTeam === "orange"
  );

  return {
    ...state,
    phase: "reveal",
    blue: blueRes.updated,
    orange: orangeRes.updated,
    lastOutcome: {
      correctIndex: currentQuestion.correctIndex,
      blueCorrect: blueRes.isCorrect,
      orangeCorrect: orangeRes.isCorrect,
      bluePoints: blueRes.points,
      orangePoints: orangeRes.points,
      fastestCorrectTeam,
    },
  };
}

export function submitTeamAnswer(
  state: TeamBattleState,
  team: TeamId,
  optionIndex: number,
  remainingSeconds = 10
): TeamBattleState {
  if (state.phase !== "answering") {
    return state;
  }
  if (state.answers[team] !== null) {
    return state;
  }

  const otherTeam: TeamId = team === "blue" ? "orange" : "blue";
  const order: 1 | 2 = state.answers[otherTeam] === null ? 1 : 2;

  const nextState: TeamBattleState = {
    ...state,
    answers: {
      ...state.answers,
      [team]: {
        optionIndex,
        order,
        remainingSeconds,
      },
    },
  };

  if (nextState.answers.blue !== null && nextState.answers.orange !== null) {
    return resolveBattleRound(nextState);
  }

  return nextState;
}

export function advanceBattleRound(state: TeamBattleState): TeamBattleState {
  if (state.phase === "finished") {
    return state;
  }

  const nextRound = state.roundIndex + 1;
  if (nextRound >= state.questions.length) {
    return {
      ...state,
      phase: "finished",
    };
  }

  return {
    ...state,
    roundIndex: nextRound,
    phase: "answering",
    answers: {
      blue: null,
      orange: null,
    },
    lastOutcome: null,
  };
}

export function getBattleWinner(state: TeamBattleState): {
  winner: TeamId | "tie";
  margin: number;
  headline: string;
} {
  const diff = state.blue.score - state.orange.score;
  if (diff > 0) {
    return {
      winner: "blue",
      margin: diff,
      headline: `${state.blue.name} Win!`,
    };
  }
  if (diff < 0) {
    return {
      winner: "orange",
      margin: Math.abs(diff),
      headline: `${state.orange.name} Win!`,
    };
  }
  return {
    winner: "tie",
    margin: 0,
    headline: "Sky Tie! Co-Pilots Victory!",
  };
}
