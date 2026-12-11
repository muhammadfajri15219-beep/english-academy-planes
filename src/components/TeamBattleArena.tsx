import { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  FlipVertical2,
  Flame,
  Plane,
  RotateCcw,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from "lucide-react";
import {
  BattleLayoutMode,
  TEAM_BATTLE_QUESTIONS,
  TeamBattleState,
  TeamId,
  advanceBattleRound,
  createInitialBattleState,
  getBattleWinner,
  resolveBattleRound,
  submitTeamAnswer,
} from "../game/teamBattle";
import { audioEngine } from "../utils/audioEngine";

const BATTLE_IMAGES: Record<string, string> = {
  thrust: "/src/assets/images/force_thrust_real_1796991777846.jpg",
  lift: "/src/assets/images/force_lift_real_1796991778124.jpg",
  drag: "/src/assets/images/force_drag_real_1796991778474.jpg",
  weight: "/src/assets/images/force_weight_real_1796991778327.jpg",
  airliner: "/src/assets/images/real_airliner_flying_1796991777961.jpg",
};

const ROUND_DURATION_SEC = 15;
const OPTION_LETTERS = ["A", "B", "C"] as const;

interface TeamBattleArenaProps {
  muted: boolean;
  onToggleMute: () => void;
  onExitToTitle: () => void;
  onExitToSolo: () => void;
}

function QuestionImage({ imageKey }: { imageKey?: string }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [imageKey]);

  if (!imageKey || !BATTLE_IMAGES[imageKey] || failed) {
    return null;
  }

  return (
    <div className="w-28 sm:w-36 h-20 sm:h-24 rounded-xl overflow-hidden border border-sky-200 bg-sky-100 shrink-0">
      <img
        src={BATTLE_IMAGES[imageKey]}
        alt={`Illustration for ${imageKey}`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

interface TeamPadProps {
  teamId: TeamId;
  battleState: TeamBattleState;
  rotated?: boolean;
  onSelectOption: (team: TeamId, optionIndex: number) => void;
}

function TeamPad({
  teamId,
  battleState,
  rotated = false,
  onSelectOption,
}: TeamPadProps) {
  const team = battleState[teamId];
  const question = battleState.questions[battleState.roundIndex];
  const selection = battleState.answers[teamId];
  const isReveal = battleState.phase === "reveal";
  const outcome = battleState.lastOutcome;

  const isBlue = teamId === "blue";
  const containerClass = isBlue
    ? "bg-sky-50/95 border-2 border-sky-300 text-slate-900"
    : "bg-amber-50/95 border-2 border-amber-300 text-slate-900";
  const badgeClass = isBlue
    ? "bg-sky-600 text-white"
    : "bg-orange-600 text-white";

  const roundPoints =
    outcome === null ? 0 : isBlue ? outcome.bluePoints : outcome.orangePoints;
  const roundCorrect =
    outcome === null ? false : isBlue ? outcome.blueCorrect : outcome.orangeCorrect;
  const isFastest = outcome?.fastestCorrectTeam === teamId;

  return (
    <section
      aria-label={`${team.name} Answer Pad`}
      className={`${containerClass} rounded-3xl p-3.5 md:p-4 shadow-md flex flex-col justify-between gap-2.5 ${
        rotated ? "rotate-180" : ""
      }`}
    >
      {/* Team Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-8 h-8 rounded-xl ${badgeClass} flex items-center justify-center shrink-0`}
          >
            <Plane className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm md:text-base font-extrabold truncate">
              {team.name}
            </h3>
            <div className="text-xs font-semibold text-slate-600 flex items-center gap-2 tabular-nums">
              <span>Score: {team.score}</span>
              {team.streak >= 2 && (
                <span className="inline-flex items-center gap-0.5 text-orange-700 font-bold">
                  <Flame className="w-3.5 h-3.5" />
                  {team.streak}x Streak
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Team Turn / Outcome State (Icon + Text, never hue-only) */}
        <div className="shrink-0">
          {!isReveal && selection === null && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200 whitespace-nowrap">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              Tap Fast!
            </span>
          )}
          {!isReveal && selection !== null && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-sky-900 bg-white px-2.5 py-1 rounded-lg border border-sky-300 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-sky-600" />
              Locked In
            </span>
          )}
          {isReveal && roundCorrect && (
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-900 bg-emerald-100 px-2.5 py-1 rounded-lg border border-emerald-300 whitespace-nowrap tabular-nums">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
              +{roundPoints} {isFastest ? "Fastest!" : "Correct"}
            </span>
          )}
          {isReveal && !roundCorrect && (
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-rose-900 bg-rose-100 px-2.5 py-1 rounded-lg border border-rose-300 whitespace-nowrap tabular-nums">
              <XCircle className="w-3.5 h-3.5 text-rose-700" />
              {selection === null ? "Time Up +0" : "Oops +0"}
            </span>
          )}
        </div>
      </div>

      {/* Large Touch-Friendly Answer Buttons */}
      <div className="grid grid-cols-1 gap-2 flex-1 content-center">
        {question.options.map((opt, idx) => {
          const isChosen = selection?.optionIndex === idx;
          const isCorrectOption = question.correctIndex === idx;

          let btnStyle =
            "bg-white hover:bg-slate-50 border-slate-200 text-slate-900";

          if (!isReveal && isChosen) {
            btnStyle = isBlue
              ? "bg-sky-600 border-sky-700 text-white shadow-sm"
              : "bg-orange-600 border-orange-700 text-white shadow-sm";
          } else if (!isReveal && selection !== null) {
            btnStyle = "bg-white/70 border-slate-200 text-slate-500";
          } else if (isReveal) {
            if (isCorrectOption) {
              btnStyle =
                "bg-emerald-100 border-emerald-500 text-emerald-950 shadow-xs";
            } else if (isChosen && !isCorrectOption) {
              btnStyle = "bg-rose-100 border-rose-400 text-rose-950";
            } else {
              btnStyle = "bg-white/75 border-slate-200 text-slate-500";
            }
          }

          return (
            <button
              key={opt}
              type="button"
              disabled={isReveal || selection !== null}
              aria-label={`${team.name}: Option ${OPTION_LETTERS[idx]} ${opt}`}
              onClick={() => onSelectOption(teamId, idx)}
              className={`min-h-[64px] md:min-h-[76px] w-full rounded-2xl border-2 px-4 py-3 text-left transition-transform active:scale-[0.98] flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${btnStyle}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-8 h-8 rounded-xl text-sm font-extrabold flex items-center justify-center shrink-0 ${
                    !isReveal && isChosen
                      ? "bg-white/25 text-white"
                      : isReveal && isCorrectOption
                        ? "bg-emerald-600 text-white"
                        : isReveal && isChosen && !isCorrectOption
                          ? "bg-rose-600 text-white"
                          : "bg-slate-100 text-slate-800"
                  }`}
                >
                  {OPTION_LETTERS[idx]}
                </span>
                <span className="text-base md:text-lg font-bold leading-snug">
                  {opt}
                </span>
              </div>

              {isReveal && isCorrectOption && (
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
              )}
              {isReveal && isChosen && !isCorrectOption && (
                <XCircle className="w-5 h-5 text-rose-700 shrink-0" />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function TeamBattleArena({
  muted,
  onToggleMute,
  onExitToTitle,
  onExitToSolo,
}: TeamBattleArenaProps) {
  const [battleState, setBattleState] = useState<TeamBattleState>(() =>
    createInitialBattleState(TEAM_BATTLE_QUESTIONS)
  );
  const [secondsLeft, setSecondsLeft] = useState(ROUND_DURATION_SEC);

  const currentQuestion = battleState.questions[battleState.roundIndex];
  const winnerSummary = getBattleWinner(battleState);

  // Countdown timer tick (pure state update, zero nested setState)
  useEffect(() => {
    if (battleState.phase !== "answering") return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [battleState.phase, battleState.roundIndex]);

  // Resolve round automatically when timer reaches 0
  useEffect(() => {
    if (secondsLeft === 0 && battleState.phase === "answering") {
      setBattleState((curr) => resolveBattleRound(curr));
    }
  }, [secondsLeft, battleState.phase]);

  // Phase transition voice & SFX side effects cleanly separated from state updaters
  useEffect(() => {
    if (battleState.phase === "answering" && currentQuestion) {
      setSecondsLeft(ROUND_DURATION_SEC);
      void audioEngine.speak(currentQuestion.prompt, "teacher");
      return;
    }

    if (battleState.phase === "reveal" && battleState.lastOutcome) {
      if (
        battleState.lastOutcome.blueCorrect ||
        battleState.lastOutcome.orangeCorrect
      ) {
        audioEngine.playSfx("success");
      } else {
        audioEngine.playSfx("error");
      }
      return;
    }

    if (battleState.phase === "finished") {
      audioEngine.playSfx("victory");
      const summary = getBattleWinner(battleState);
      void audioEngine.speak(
        `Match complete! ${summary.headline} Great flying everyone!`,
        "pilot"
      );
    }
  }, [battleState.phase, battleState.roundIndex]);

  const handleSelectOption = useCallback(
    (team: TeamId, optionIndex: number) => {
      audioEngine.playSfx("pop");
      setBattleState((curr) =>
        submitTeamAnswer(curr, team, optionIndex, secondsLeft)
      );
    },
    [secondsLeft]
  );

  const handleForceReveal = useCallback(() => {
    audioEngine.playSfx("pop");
    setBattleState((curr) => resolveBattleRound(curr));
  }, []);

  const handleNextRound = useCallback(() => {
    audioEngine.playSfx("whoosh");
    setBattleState((curr) => advanceBattleRound(curr));
  }, []);

  const handleRematch = useCallback(() => {
    audioEngine.playSfx("whoosh");
    setSecondsLeft(ROUND_DURATION_SEC);
    setBattleState((curr) => ({
      ...createInitialBattleState(TEAM_BATTLE_QUESTIONS),
      layoutMode: curr.layoutMode,
    }));
  }, []);

  const toggleLayoutMode = () => {
    audioEngine.playSfx("pop");
    setBattleState((curr) => ({
      ...curr,
      layoutMode:
        curr.layoutMode === "side-by-side" ? "face-to-face" : "side-by-side",
    }));
  };

  // Optional keyboard shortcuts for classroom keyboard/touch hybrid:
  // Blue: 1 / 2 / 3 | Orange: 7 / 8 / 9
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (battleState.phase === "answering") {
        if (e.key === "1") handleSelectOption("blue", 0);
        if (e.key === "2") handleSelectOption("blue", 1);
        if (e.key === "3") handleSelectOption("blue", 2);
        if (e.key === "7") handleSelectOption("orange", 0);
        if (e.key === "8") handleSelectOption("orange", 1);
        if (e.key === "9") handleSelectOption("orange", 2);
      } else if (battleState.phase === "reveal" && e.key === "Enter") {
        e.preventDefault();
        handleNextRound();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [battleState.phase, handleSelectOption, handleNextRound]);

  const maxPossible = battleState.questions.length * 165;
  const blueTrackPct = Math.min(
    92,
    Math.max(4, Math.round((battleState.blue.score / maxPossible) * 90))
  );
  const orangeTrackPct = Math.min(
    92,
    Math.max(4, Math.round((battleState.orange.score / maxPossible) * 90))
  );

  // Finished Podium Screen
  if (battleState.phase === "finished") {
    return (
      <div className="fixed inset-0 z-30 bg-slate-950/50 flex items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="battle-winner-title"
          className="w-full max-w-2xl bg-white border-2 border-amber-300 rounded-3xl p-6 md:p-8 shadow-2xl space-y-5 animate-pop-bounce"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <Award className="w-8 h-8" />
            </div>
            <div>
              <p className="text-xs font-bold text-sky-700">
                2-Team Sky Battle Complete · {battleState.questions.length} Rounds
              </p>
              <h2
                id="battle-winner-title"
                className="text-2xl md:text-3xl font-extrabold text-slate-900"
              >
                {winnerSummary.headline}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Blue Final Card */}
            <div
              className={`rounded-2xl p-4 border-2 ${
                winnerSummary.winner === "blue"
                  ? "bg-sky-50 border-sky-500"
                  : "bg-slate-50 border-slate-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-extrabold text-sky-900">
                  {battleState.blue.name}
                </span>
                {winnerSummary.winner === "blue" && (
                  <span className="text-xs font-extrabold text-amber-700">
                    1st Place
                  </span>
                )}
              </div>
              <div className="text-3xl font-extrabold text-slate-900 tabular-nums mt-2">
                {battleState.blue.score} pts
              </div>
              <div className="text-xs font-semibold text-slate-600 mt-1 tabular-nums">
                Correct: {battleState.blue.correctCount}/
                {battleState.questions.length} · Best Streak:{" "}
                {battleState.blue.bestStreak}
              </div>
            </div>

            {/* Orange Final Card */}
            <div
              className={`rounded-2xl p-4 border-2 ${
                winnerSummary.winner === "orange"
                  ? "bg-amber-50 border-orange-500"
                  : "bg-slate-50 border-slate-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-extrabold text-orange-900">
                  {battleState.orange.name}
                </span>
                {winnerSummary.winner === "orange" && (
                  <span className="text-xs font-extrabold text-amber-700">
                    1st Place
                  </span>
                )}
              </div>
              <div className="text-3xl font-extrabold text-slate-900 tabular-nums mt-2">
                {battleState.orange.score} pts
              </div>
              <div className="text-xs font-semibold text-slate-600 mt-1 tabular-nums">
                Correct: {battleState.orange.correctCount}/
                {battleState.questions.length} · Best Streak:{" "}
                {battleState.orange.bestStreak}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={handleRematch}
              className="flex-1 py-3 px-5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Rematch</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.stopSpeaking();
                onExitToSolo();
              }}
              className="flex-1 py-3 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm cursor-pointer whitespace-nowrap"
            >
              Solo Lesson
            </button>
          </div>
        </div>
      </div>
    );
  }

  const questionCard = (
    <div className="pointer-events-auto bg-white/95 border-2 border-sky-200 rounded-2xl p-3.5 md:p-4 shadow-md flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        <QuestionImage imageKey={currentQuestion.forceImage} />
        <div className="min-w-0">
          <div className="text-xs font-bold text-sky-700 flex items-center gap-2">
            <span>{currentQuestion.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              Question {battleState.roundIndex + 1}/{battleState.questions.length}
            </span>
          </div>
          <h2 className="text-base md:text-lg font-extrabold text-slate-900 leading-snug text-balance mt-0.5">
            {currentQuestion.prompt}
          </h2>
          {battleState.phase === "reveal" && (
            <p className="text-xs md:text-sm font-semibold text-emerald-800 mt-1">
              {currentQuestion.explanation}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
        <button
          type="button"
          onClick={() => {
            audioEngine.playSfx("pop");
            void audioEngine.speak(currentQuestion.prompt, "teacher");
          }}
          className="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Volume2 className="w-4 h-4" />
          <span>Hear Question</span>
        </button>

        {battleState.phase === "answering" ? (
          <button
            type="button"
            onClick={handleForceReveal}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            Reveal Answer
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNextRound}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs md:text-sm font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>
              {battleState.roundIndex + 1 >= battleState.questions.length
                ? "See Winner"
                : "Next Question"}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  const isFaceToFace: boolean =
    (battleState.layoutMode as BattleLayoutMode) === "face-to-face";

  return (
    <div className="fixed inset-0 z-20 p-3 md:p-4 flex flex-col gap-2.5 pointer-events-none">
      {/* Top Arena Control Bar + Sky Race Progress Strip */}
      <header className="pointer-events-auto bg-white/95 border border-sky-200 rounded-2xl px-3.5 py-2.5 shadow-md flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              audioEngine.stopSpeaking();
              onExitToTitle();
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <div>
            <div className="text-sm font-extrabold text-slate-900 whitespace-nowrap">
              2-Team Sky Battle
            </div>
            <div className="text-[11px] font-semibold text-slate-600 tabular-nums whitespace-nowrap">
              1-Tablet Mode · Round {battleState.roundIndex + 1}/
              {battleState.questions.length}
            </div>
          </div>
        </div>

        {/* Live Sky Race Runway Progress */}
        <div className="flex-1 min-w-[220px] max-w-md space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold tabular-nums">
            <span className="text-sky-700">
              {battleState.blue.name}: {battleState.blue.score}
            </span>
            <span
              className={`${
                secondsLeft <= 4 && battleState.phase === "answering"
                  ? "text-rose-600 font-extrabold"
                  : "text-slate-700"
              }`}
            >
              {battleState.phase === "answering"
                ? `${secondsLeft}s`
                : "Round Settled"}
            </span>
            <span className="text-orange-700">
              {battleState.orange.name}: {battleState.orange.score}
            </span>
          </div>
          <div className="relative h-5 rounded-full bg-sky-100 border border-sky-200 overflow-hidden">
            {/* Finish line */}
            <div
              className="absolute right-2 top-0 bottom-0 w-0.5 bg-amber-400"
              aria-hidden="true"
            />
            <div
              className="absolute top-0.5 transition-all duration-300 text-sky-600"
              style={{
                left: `calc(${blueTrackPct}% - 8px)`,
              }}
              aria-hidden="true"
            >
              <Plane className="w-4 h-4 fill-sky-500" />
            </div>
            <div
              className="absolute bottom-0.5 transition-all duration-300 text-orange-600"
              style={{
                left: `calc(${orangeTrackPct}% - 8px)`,
              }}
              aria-hidden="true"
            >
              <Plane className="w-4 h-4 fill-orange-500" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleLayoutMode}
            className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <FlipVertical2 className="w-3.5 h-3.5" />
            <span>
              {isFaceToFace ? "Face-to-Face (On)" : "Side-by-Side"}
            </span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? "Unmute Audio" : "Mute Audio"}
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center justify-center cursor-pointer shrink-0"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-rose-600" />
            ) : (
              <Volume2 className="w-4 h-4 text-sky-700" />
            )}
          </button>
        </div>
      </header>

      {/* Main Playable 1-Tablet Split Arena */}
      {isFaceToFace ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
          <div className="pointer-events-auto flex-1 min-h-0 flex flex-col">
            <TeamPad
              teamId="orange"
              battleState={battleState}
              rotated={true}
              onSelectOption={handleSelectOption}
            />
          </div>
          {questionCard}
          <div className="pointer-events-auto flex-1 min-h-0 flex flex-col">
            <TeamPad
              teamId="blue"
              battleState={battleState}
              rotated={false}
              onSelectOption={handleSelectOption}
            />
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col gap-2.5">
          {questionCard}
          <div className="pointer-events-auto flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-3">
            <TeamPad
              teamId="blue"
              battleState={battleState}
              onSelectOption={handleSelectOption}
            />
            <TeamPad
              teamId="orange"
              battleState={battleState}
              onSelectOption={handleSelectOption}
            />
          </div>
        </div>
      )}

      {/* Subtle Single-Line Hint Footer */}
      <div className="text-[11px] font-semibold text-slate-700 bg-white/85 self-center px-3 py-1 rounded-lg border border-sky-200/80 shrink-0">
        Tap Both Sides on 1 Tablet · Keys: 1/2/3 ({battleState.blue.name}) · 7/8/9 (
        {battleState.orange.name})
      </div>
    </div>
  );
}
