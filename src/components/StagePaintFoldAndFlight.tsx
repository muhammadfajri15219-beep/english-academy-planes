import { useState } from "react";
import {
  Palette,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Plane,
  Trophy,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
} from "lucide-react";
import {
  CONSOLIDATION_CCQS,
  PAPER_FOLD_STEPS,
  WORD_JUMBLE_PUZZLES,
} from "../game/lessonData";
import { evaluateWordJumble } from "../game/rules";
import { ForceSettings, FlightInput } from "../game/flightPhysics";
import { PlanePalette } from "../three/planeModels";
import { ColouringPlaneSvg, PaperFoldStepSvg } from "./WorkbookArtwork";
import { VoiceButton } from "./VoiceButton";
import { audioEngine } from "../utils/audioEngine";

const PAINT_SWATCHES = [
  { name: "Cloud White", hex: "#f8fafc" },
  { name: "Sky Azure", hex: "#0284c7" },
  { name: "Sunset Orange", hex: "#ea580c" },
  { name: "Sunny Gold", hex: "#f59e0b" },
  { name: "Emerald Leaf", hex: "#10b981" },
  { name: "Berry Rose", hex: "#e11d48" },
  { name: "Royal Violet", hex: "#7c3aed" },
  { name: "Midnight Navy", hex: "#1e293b" },
];

interface StageStudioProps {
  palette: PlanePalette;
  onUpdatePalette: (next: PlanePalette) => void;
  speakingText: string | null;
  onCompleteStage: () => void;
  onNextStage: () => void;
  onAddStar: (count?: number) => void;
}

export function StageStudio({
  palette,
  onUpdatePalette,
  speakingText,
  onCompleteStage,
  onNextStage,
  onAddStar,
}: StageStudioProps) {
  const [activeTab, setActiveTab] = useState<"paint" | "jumble" | "fold">("paint");
  const [activeZone, setActiveZone] = useState<keyof PlanePalette>("wings");
  const [jumbleIndex, setJumbleIndex] = useState(0);
  const [chosenWords, setChosenWords] = useState<string[]>([]);
  const [solvedJumbles, setSolvedJumbles] = useState<string[]>([]);
  const [foldStep, setFoldStep] = useState(1);

  const puzzle = WORD_JUMBLE_PUZZLES[jumbleIndex];
  const jumbleResult = evaluateWordJumble(puzzle.id, chosenWords);
  const currentFold = PAPER_FOLD_STEPS[foldStep - 1];

  const handleApplyColor = (hex: string) => {
    audioEngine.playSfx("pop");
    onUpdatePalette({
      ...palette,
      [activeZone]: hex,
    });
  };

  const handlePickJumbleWord = (word: string) => {
    if (chosenWords.includes(word)) return;
    audioEngine.playSfx("pop");
    const next = [...chosenWords, word];
    setChosenWords(next);
    const check = evaluateWordJumble(puzzle.id, next);
    if (check.isCorrect) {
      audioEngine.playSfx("star");
      onAddStar(1);
      if (!solvedJumbles.includes(puzzle.id)) {
        setSolvedJumbles((prev) => [...prev, puzzle.id]);
      }
      void audioEngine.speak(check.expectedSentence, "teacher");
    } else if (check.isComplete) {
      audioEngine.playSfx("error");
    }
  };

  return (
    <div className="space-y-4">
      {/* Sub-activity tabs matching Lesson Plan sequence */}
      <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
        {[
          { id: "paint", label: "1. Colour Plane" },
          { id: "jumble", label: "2. Word Jumble" },
          { id: "fold", label: "3. Fold Paper" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id as "paint" | "jumble" | "fold");
              audioEngine.playSfx("pop");
            }}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === tab.id
                ? "bg-white text-sky-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "paint" && (
        <div className="space-y-3">
          <ColouringPlaneSvg
            palette={palette}
            activeZone={activeZone}
            onSelectZone={(z) => {
              setActiveZone(z);
              audioEngine.playSfx("pop");
            }}
          />

          <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-sky-600" />
                <span>Painting: {activeZone.toUpperCase()} (Syncs to 3D!)</span>
              </span>
              <div className="flex gap-1">
                {(["fuselage", "wings", "tail", "nose", "stripe"] as Array<
                  keyof PlanePalette
                >).map((zone) => (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => setActiveZone(zone)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold capitalize cursor-pointer ${
                      activeZone === zone
                        ? "bg-sky-600 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {zone}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {PAINT_SWATCHES.map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  onClick={() => handleApplyColor(sw.hex)}
                  aria-label={`Paint ${activeZone} ${sw.name}`}
                  className="flex items-center gap-2 p-1.5 rounded-xl border border-slate-200 hover:border-sky-400 bg-white cursor-pointer"
                >
                  <span
                    className="w-5 h-5 rounded-md border border-slate-300 shrink-0"
                    style={{ backgroundColor: sw.hex }}
                  />
                  <span className="text-[11px] font-semibold text-slate-700 truncate">
                    {sw.name.split(" ")[0]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTab("jumble");
              audioEngine.playSfx("pop");
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Next: Word Jumble Presentation</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {activeTab === "jumble" && (
        <div className="space-y-3">
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-700">
                Sentence {jumbleIndex + 1} of {WORD_JUMBLE_PUZZLES.length}
              </span>
              <button
                type="button"
                onClick={() => {
                  setChosenWords([]);
                  audioEngine.playSfx("pop");
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
            <p className="text-xs text-slate-600">{puzzle.hint}</p>

            {/* Built Sentence Box */}
            <div
              className={`min-h-[54px] p-3 rounded-xl border-2 flex flex-wrap gap-1.5 items-center ${
                jumbleResult.isCorrect
                  ? "border-emerald-500 bg-emerald-50"
                  : jumbleResult.isComplete
                    ? "border-rose-400 bg-rose-50"
                    : "border-dashed border-slate-300 bg-slate-50"
              }`}
            >
              {chosenWords.length === 0 ? (
                <span className="text-xs text-slate-400">
                  Tap the scrambled words below in order...
                </span>
              ) : (
                chosenWords.map((word, idx) => (
                  <button
                    key={`${word}-${idx}`}
                    type="button"
                    onClick={() =>
                      setChosenWords((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="px-2.5 py-1 rounded-lg bg-white border border-sky-300 text-xs font-bold text-slate-900 shadow-xs cursor-pointer"
                  >
                    {word}
                  </button>
                ))
              )}
            </div>

            {/* Word Bank */}
            <div className="flex flex-wrap gap-2">
              {puzzle.scrambledWords.map((word) => {
                const used = chosenWords.includes(word);
                return (
                  <button
                    key={word}
                    type="button"
                    disabled={used}
                    onClick={() => handlePickJumbleWord(word)}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                      used
                        ? "opacity-35 bg-slate-100 border-slate-200 cursor-not-allowed"
                        : "bg-sky-50 hover:bg-sky-100 text-sky-900 border-sky-200 cursor-pointer"
                    }`}
                  >
                    {word}
                  </button>
                );
              })}
            </div>

            {jumbleResult.isCorrect && (
              <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5">
                <span className="text-xs font-bold text-emerald-900">
                  Great sentence! Practice saying it aloud.
                </span>
                {jumbleIndex < WORD_JUMBLE_PUZZLES.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setJumbleIndex((i) => i + 1);
                      setChosenWords([]);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Next Sentence
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab("fold")}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Fold Paper Plane
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "fold" && (
        <div className="space-y-3">
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-3">
            <PaperFoldStepSvg step={foldStep} />
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  {currentFold.title}
                </h4>
                <p className="text-xs text-slate-600 mt-0.5">
                  {currentFold.instruction}
                </p>
              </div>
              <VoiceButton
                text={currentFold.instruction}
                label="Step"
                persona="teacher"
                speakingText={speakingText}
                variant="subtle"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={foldStep === 1}
                onClick={() => {
                  const s = Math.max(1, foldStep - 1);
                  setFoldStep(s);
                  audioEngine.playSfx("pop");
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 disabled:opacity-40 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Prev</span>
              </button>
              <span className="text-xs font-bold text-slate-500 tabular-nums">
                Step {foldStep} of 7
              </span>
              <button
                type="button"
                disabled={foldStep === 7}
                onClick={() => {
                  const s = Math.min(7, foldStep + 1);
                  setFoldStep(s);
                  audioEngine.playSfx("pop");
                  void audioEngine.speak(PAPER_FOLD_STEPS[s - 1].instruction, "teacher");
                }}
                className="px-3 py-2 rounded-xl border border-sky-300 bg-sky-50 disabled:opacity-40 text-xs font-bold text-sky-900 inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onCompleteStage();
              onNextStage();
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <Plane className="w-4 h-4" />
            <span>Launch 3D Test Flight Arena!</span>
          </button>
        </div>
      )}
    </div>
  );
}

interface StageTestFlightProps {
  planeType: "airliner" | "paper";
  onChangePlaneType: (t: "airliner" | "paper") => void;
  forces: ForceSettings;
  onUpdateForces: (f: ForceSettings) => void;
  ringsCollected: number;
  flightInputRef: React.RefObject<FlightInput>;
  speakingText: string | null;
  onFinishLesson: () => void;
  onAddStar: (count?: number) => void;
}

export function StageTestFlight({
  planeType,
  onChangePlaneType,
  forces,
  onUpdateForces,
  ringsCollected,
  flightInputRef,
  speakingText,
  onFinishLesson,
  onAddStar,
}: StageTestFlightProps) {
  const [ccqAnswers, setCcqAnswers] = useState<Record<string, number>>({});

  const setHold = (key: keyof FlightInput, val: boolean) => {
    if (flightInputRef.current) {
      flightInputRef.current[key] = val;
    }
  };

  const handleCcq = (qId: string, idx: number, correctIndex: number) => {
    setCcqAnswers((prev) => ({ ...prev, [qId]: idx }));
    if (idx === correctIndex) {
      audioEngine.playSfx("star");
      onAddStar(2);
    } else {
      audioEngine.playSfx("error");
    }
  };

  const allCcqSolved = CONSOLIDATION_CCQS.every(
    (q) => ccqAnswers[q.id] === q.correctIndex
  );

  return (
    <div className="space-y-4">
      {/* Plane Selector & Score */}
      <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-sky-950">
            Choose Your 3D Aircraft:
          </span>
          <span className="text-xs font-extrabold text-amber-700 tabular-nums">
            Rings Collected: {ringsCollected}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onChangePlaneType("airliner");
              audioEngine.playSfx("pop");
            }}
            className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
              planeType === "airliner"
                ? "bg-sky-600 text-white border-sky-600"
                : "bg-white text-slate-700 border-slate-200"
            }`}
          >
            Painted Airliner
          </button>
          <button
            type="button"
            onClick={() => {
              onChangePlaneType("paper");
              audioEngine.playSfx("pop");
            }}
            className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
              planeType === "paper"
                ? "bg-sky-600 text-white border-sky-600"
                : "bg-white text-slate-700 border-slate-200"
            }`}
          >
            Folded Paper Plane
          </button>
        </div>
      </div>

      {/* Touch & Keyboard Flight Pad */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-2.5">
        <p className="text-xs font-bold text-slate-700 text-center">
          Use WASD / Arrow Keys or Hold Buttons to Steer Through Golden Rings!
        </p>
        <div className="flex flex-col items-center gap-1.5">
          <button
            type="button"
            onPointerDown={() => setHold("up", true)}
            onPointerUp={() => setHold("up", false)}
            onPointerLeave={() => setHold("up", false)}
            className="w-12 h-10 rounded-xl bg-sky-100 hover:bg-sky-200 active:bg-sky-600 active:text-white flex items-center justify-center text-sky-900 font-bold cursor-pointer select-none"
            aria-label="Climb Up"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={() => setHold("left", true)}
              onPointerUp={() => setHold("left", false)}
              onPointerLeave={() => setHold("left", false)}
              className="w-12 h-10 rounded-xl bg-sky-100 hover:bg-sky-200 active:bg-sky-600 active:text-white flex items-center justify-center text-sky-900 font-bold cursor-pointer select-none"
              aria-label="Bank Left"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onPointerDown={() => setHold("boost", true)}
              onPointerUp={() => setHold("boost", false)}
              onPointerLeave={() => setHold("boost", false)}
              className="px-4 h-10 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold cursor-pointer select-none"
            >
              THRUST BOOST
            </button>
            <button
              type="button"
              onPointerDown={() => setHold("right", true)}
              onPointerUp={() => setHold("right", false)}
              onPointerLeave={() => setHold("right", false)}
              className="w-12 h-10 rounded-xl bg-sky-100 hover:bg-sky-200 active:bg-sky-600 active:text-white flex items-center justify-center text-sky-900 font-bold cursor-pointer select-none"
              aria-label="Bank Right"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
          <button
            type="button"
            onPointerDown={() => setHold("down", true)}
            onPointerUp={() => setHold("down", false)}
            onPointerLeave={() => setHold("down", false)}
            className="w-12 h-10 rounded-xl bg-sky-100 hover:bg-sky-200 active:bg-sky-600 active:text-white flex items-center justify-center text-sky-900 font-bold cursor-pointer select-none"
            aria-label="Dive Down"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
        </div>

        <label className="block pt-1">
          <div className="flex justify-between text-[11px] font-bold text-slate-600">
            <span>Engine Thrust Power</span>
            <span className="tabular-nums">{forces.thrust}%</span>
          </div>
          <input
            type="range"
            min={25}
            max={100}
            value={forces.thrust}
            onChange={(e) =>
              onUpdateForces({ ...forces, thrust: Number(e.target.value) })
            }
            className="w-full accent-amber-500 cursor-pointer"
          />
        </label>
      </div>

      {/* Final Consolidation CCQs (Lesson Plan p.5) */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-extrabold text-emerald-950 uppercase tracking-wide">
            Final Flight Check (Consolidation CCQ)
          </h4>
          <VoiceButton
            text="Time for your final pilot check! Answer these two questions about wing shape and jet thrust to earn your Master Pilot badge."
            label="Ask"
            persona="pilot"
            speakingText={speakingText}
            variant="subtle"
          />
        </div>

        {CONSOLIDATION_CCQS.map((q) => (
          <div key={q.id} className="space-y-1.5">
            <p className="text-xs font-bold text-slate-900">{q.question}</p>
            <div className="grid grid-cols-1 gap-1.5">
              {q.options.map((opt, idx) => {
                const picked = ccqAnswers[q.id] === idx;
                const isRight = idx === q.correctIndex;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleCcq(q.id, idx, q.correctIndex)}
                    className={`p-2 rounded-xl border text-left text-xs font-semibold cursor-pointer ${
                      picked
                        ? isRight
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-rose-600 text-white border-rose-600"
                        : "bg-white hover:bg-sky-50 text-slate-800 border-slate-200"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <button
          type="button"
          disabled={!allCcqSolved}
          onClick={onFinishLesson}
          className="w-full py-3 px-4 rounded-xl bg-amber-500 disabled:bg-slate-300 hover:bg-amber-600 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:cursor-not-allowed"
        >
          <Trophy className="w-4 h-4" />
          <span>
            {allCcqSolved
              ? "Complete Lesson & Claim Pilot Certificate!"
              : "Answer both final questions to graduate"}
          </span>
        </button>
      </div>
    </div>
  );
}
