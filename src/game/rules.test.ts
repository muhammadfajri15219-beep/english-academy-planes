import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateRelayOrder,
  evaluateDiagramLabels,
  evaluateTrueFalseAnswer,
  evaluateWordJumble,
  calculateStarReward,
} from "./rules";
import { computeFlightMetrics, stepFlightPlane } from "./flightPhysics";
import {
  createInitialBattleState,
  submitTeamAnswer,
  resolveBattleRound,
  advanceBattleRound,
  getBattleWinner,
} from "./teamBattle";
import { buildTtsGetUrl, selectBestEnglishVoice } from "../utils/ttsHelpers";
import { VOICE_MANIFEST } from "../utils/voiceManifest";
import { LESSON_STAGES } from "./lessonData";
import { TEAM_BATTLE_QUESTIONS } from "./teamBattle";

test("Activity 4 relay order evaluates Thrust -> Lift -> Drag -> Weight as exact match", () => {
  const wrong = evaluateRelayOrder(["lift", "thrust", "drag", "weight"]);
  assert.equal(wrong.isComplete, true);
  assert.equal(wrong.allCorrect, false);
  assert.equal(wrong.correctCount, 2);

  const right = evaluateRelayOrder(["thrust", "lift", "drag", "weight"]);
  assert.equal(right.isComplete, true);
  assert.equal(right.allCorrect, true);
  assert.equal(right.correctCount, 4);
});

test("Activity 5 diagram labels require Front=Thrust, Above=Lift, Below=Weight, Back=Drag", () => {
  const partial = evaluateDiagramLabels({
    front: "thrust",
    above: "lift",
    below: null,
    back: "drag",
  });
  assert.equal(partial.filledCount, 3);
  assert.equal(partial.allCorrect, false);

  const complete = evaluateDiagramLabels({
    front: "thrust",
    above: "lift",
    below: "weight",
    back: "drag",
  });
  assert.equal(complete.filledCount, 4);
  assert.equal(complete.allCorrect, true);
  assert.equal(complete.correctCount, 4);
});

test("Activity 6 True/False answers match workbook key", () => {
  assert.equal(evaluateTrueFalseAnswer("tf-a", false).isCorrect, true);
  assert.equal(evaluateTrueFalseAnswer("tf-a", true).isCorrect, false);
  assert.equal(evaluateTrueFalseAnswer("tf-b", true).isCorrect, true);
  assert.equal(evaluateTrueFalseAnswer("tf-c", false).isCorrect, true);
  assert.equal(evaluateTrueFalseAnswer("tf-d", true).isCorrect, true);
  assert.equal(evaluateTrueFalseAnswer("tf-e", true).isCorrect, true);
});

test("Activity 9 Word Jumble checks full sentence order", () => {
  const ok = evaluateWordJumble("jumble-1", [
    "This",
    "is",
    "my",
    "paper",
    "aeroplane.",
  ]);
  assert.equal(ok.isComplete, true);
  assert.equal(ok.isCorrect, true);

  const bad = evaluateWordJumble("jumble-1", [
    "My",
    "this",
    "is",
    "paper",
    "aeroplane.",
  ]);
  assert.equal(bad.isCorrect, false);
});

test("Flight physics reflects Lift > Weight climbing and Thrust > Drag speed", () => {
  const climb = computeFlightMetrics({
    thrust: 80,
    lift: 85,
    drag: 30,
    weight: 45,
  });
  assert.equal(climb.flightStatus, "Climbing");
  assert.ok(climb.pitchAngleRad > 0);
  assert.ok(climb.forwardSpeed > 120);

  const stall = computeFlightMetrics({
    thrust: 10,
    lift: 30,
    drag: 80,
    weight: 60,
  });
  assert.equal(stall.flightStatus, "Stalling");

  const next = stepFlightPlane(
    { x: 0, y: 2, z: 0, vx: 0, vy: 0, pitch: 0, roll: 0 },
    { up: true, down: false, left: false, right: true, boost: true },
    { thrust: 80, lift: 70, drag: 30, weight: 50 },
    0.04
  );
  assert.ok(next.x > 0);
  assert.ok(next.y > 2);
  assert.ok(next.z < 0);
});

test("Pilot rank scales with stars and rings", () => {
  const rank = calculateStarReward(8, 10, 4);
  assert.equal(rank.totalScore, 360);
  assert.equal(rank.pilotRank, "Master Pilot");
});

test("Two-team battle awards speed bonus, streak bonus, and resolves winner cleanly", () => {
  let state = createInitialBattleState();
  // Round 1 (correctIndex = 0): Blue answers first & right, Orange answers second & right
  state = submitTeamAnswer(state, "blue", 0, 12);
  assert.equal(state.phase, "answering");
  // Duplicate answer from blue should be ignored
  state = submitTeamAnswer(state, "blue", 1, 11);
  assert.equal(state.answers.blue?.optionIndex, 0);

  state = submitTeamAnswer(state, "orange", 0, 9);
  assert.equal(state.phase, "reveal");
  assert.equal(state.lastOutcome?.fastestCorrectTeam, "blue");
  assert.equal(state.blue.score, 150);
  assert.equal(state.orange.score, 120);

  // Round 2 (correctIndex = 1): Blue answers right (streak 2 -> +25), Orange times out
  state = advanceBattleRound(state);
  assert.equal(state.roundIndex, 1);
  assert.equal(state.phase, "answering");
  state = submitTeamAnswer(state, "blue", 1, 10);
  state = resolveBattleRound(state);
  assert.equal(state.phase, "reveal");
  assert.equal(state.lastOutcome?.bluePoints, 175);
  assert.equal(state.lastOutcome?.orangePoints, 0);
  assert.equal(state.orange.streak, 0);

  const summary = getBattleWinner(state);
  assert.equal(summary.winner, "blue");
  assert.equal(summary.margin, 205);

  // Advance past final round triggers finished
  for (let i = state.roundIndex; i < state.questions.length; i++) {
    state = advanceBattleRound(state);
  }
  assert.equal(state.phase, "finished");
});

test("Native voice helper prioritizes American natural/neural voices over robotic defaults and encodes TTS URL", () => {
  const picked = selectBestEnglishVoice([
    { name: "eSpeak English (en-US)", lang: "en-US", localService: true },
    { name: "Microsoft David - English (United States)", lang: "en-US", localService: true },
    { name: "Microsoft Libby Online (Natural) - English (United Kingdom)", lang: "en-GB", localService: false },
    { name: "Microsoft Aria Online (Natural) - English (United States)", lang: "en-US", localService: false },
    { name: "Google US English", lang: "en-US", localService: false },
  ]);
  assert.equal(
    picked?.name,
    "Microsoft Aria Online (Natural) - English (United States)"
  );

  const url = buildTtsGetUrl("Hello sky explorers!", "Kore", "Warm American teacher");
  assert.ok(url.startsWith("/api/tts?"));
  assert.ok(url.includes("voiceName=Kore"));
  assert.ok(url.includes("Hello+sky+explorers%21"));
});

test("Pre-baked American Neural voice manifest covers rules, all lesson stages, and all battle questions", () => {
  const rulesSpeech =
    "Welcome to English Academy! Here are our four classroom rules. Number 1: Listen carefully. Number 2: Speak English. Number 3: Be respectful and take turns. Number 4: Stay curious and have fun!";
  assert.ok(
    VOICE_MANIFEST[`teacher::${rulesSpeech}`]?.endsWith(".mp3"),
    "Classroom rules clip missing from VOICE_MANIFEST"
  );

  for (const stage of LESSON_STAGES) {
    const clip = VOICE_MANIFEST[`teacher::${stage.voicePrompt}`];
    assert.ok(
      clip?.startsWith("/assets/audio/") && clip.endsWith(".mp3"),
      `Missing static MP3 for stage ${stage.id}: ${stage.voicePrompt}`
    );
  }

  for (const q of TEAM_BATTLE_QUESTIONS) {
    const clip = VOICE_MANIFEST[`teacher::${q.prompt}`];
    assert.ok(
      clip?.startsWith("/assets/audio/") && clip.endsWith(".mp3"),
      `Missing static MP3 for battle question ${q.id}: ${q.prompt}`
    );
  }
});

