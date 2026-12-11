import { useState } from "react";
import {
  Play,
  RotateCcw,
  Award,
  Star,
  Plane,
  Compass,
  Volume2,
  CheckSquare,
  Square,
  Users,
} from "lucide-react";
import { TitleCrestSvg } from "./WorkbookArtwork";
import { calculateStarReward } from "../game/rules";
import { CLASSROOM_RULES } from "../game/lessonData";
import { audioEngine } from "../utils/audioEngine";

interface TitleScreenOverlayProps {
  onStart: () => void;
  onStartBattle: () => void;
}

export function TitleScreenOverlay({
  onStart,
  onStartBattle,
}: TitleScreenOverlayProps) {
  const [checkedRules, setCheckedRules] = useState<string[]>([]);

  const toggleRule = (id: string) => {
    audioEngine.playSfx("pop");
    setCheckedRules((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleHearRules = () => {
    audioEngine.playSfx("pop");
    const script =
      "Welcome to English Academy! Here are our four classroom rules. Number 1: Listen carefully. Number 2: Speak English. Number 3: Be respectful and take turns. Number 4: Stay curious and have fun!";
    void audioEngine.speak(script, "teacher");
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-8 pointer-events-none">
      {/* Top-Left Editorial Lockup + Classroom Rules over calm sky negative space */}
      <div className="max-w-xl bg-white/95 border-2 border-sky-200 rounded-3xl p-5 md:p-6 shadow-xl pointer-events-auto max-h-[82vh] overflow-y-auto mission-scroll">
        <div className="flex items-center gap-3.5">
          <TitleCrestSvg />
          <div>
            <p className="text-xs font-bold text-sky-700 tracking-wide">
              English Academy · Runner C · Unit A6
            </p>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 leading-tight text-balance mt-0.5">
              How Do Planes Fly?
            </h1>
          </div>
        </div>

        <p className="text-xs md:text-sm text-slate-700 mt-3 leading-relaxed">
          Join Adit and Otis on an interactive 3D sky adventure! Master{" "}
          <strong>Thrust</strong>, <strong>Lift</strong>,{" "}
          <strong>Weight</strong>, and <strong>Drag</strong> with native speaker
          voices, workbook missions, and your own 3D test flight.
        </p>

        {/* Classroom Rules Section */}
        <div className="mt-4 bg-sky-50 border border-sky-200 rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-sky-950">
              Classroom Rules (Before Takeoff!)
            </h2>
            <button
              type="button"
              onClick={handleHearRules}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-sky-100 border border-sky-200 text-sky-800 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Hear Rules</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {CLASSROOM_RULES.map((rule) => {
              const checked = checkedRules.includes(rule.id);
              return (
                <button
                  key={rule.id}
                  type="button"
                  onClick={() => toggleRule(rule.id)}
                  className={`p-2.5 rounded-xl border text-left transition-colors flex items-start gap-2 cursor-pointer ${
                    checked
                      ? "bg-emerald-50 border-emerald-300 text-emerald-950"
                      : "bg-white hover:bg-sky-100/50 border-slate-200 text-slate-800"
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="text-xs font-extrabold">
                      {rule.number}. {rule.title}
                    </div>
                    <div className="text-[11px] text-slate-600 leading-snug mt-0.5">
                      {rule.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm md:text-base shadow-md transition-transform active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Start Sky Mission</span>
            </button>

            <button
              type="button"
              data-start-battle="true"
              onClick={onStartBattle}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-sm md:text-base shadow-md transition-transform active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 whitespace-nowrap"
            >
              <Users className="w-5 h-5" />
              <span>2-Team Tablet Battle</span>
            </button>
          </div>

          <span className="text-xs font-semibold text-slate-500 tabular-nums">
            Rules ready: {checkedRules.length}/{CLASSROOM_RULES.length}
          </span>
        </div>
      </div>

      {/* Bottom Safe-Margin Control Hint Line (flat borderless) */}
      <div className="text-xs font-semibold text-slate-800 bg-white/85 self-start px-3.5 py-1.5 rounded-xl border border-sky-200/80">
        Enter / Space Start · WASD / Arrows Steer 3D Plane · Esc Pause
      </div>
    </div>
  );
}

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onBackToTitle: () => void;
}

export function PauseModal({
  onResume,
  onRestart,
  onBackToTitle,
}: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-40 bg-slate-950/55 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl space-y-5 animate-pop-bounce">
        <div>
          <p className="text-xs font-bold text-sky-700 uppercase">Flight Hold</p>
          <h2 id="pause-title" className="text-2xl font-extrabold text-slate-900">
            Mission Paused
          </h2>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer"
          >
            Resume Lesson
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm cursor-pointer"
          >
            Restart From Activity 1
          </button>
          <button
            type="button"
            onClick={onBackToTitle}
            className="w-full py-3 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm cursor-pointer"
          >
            Return to Title Screen
          </button>
        </div>
      </div>
    </div>
  );
}

interface VictoryModalProps {
  completedStagesCount: number;
  stars: number;
  ringsCollected: number;
  onPlayAgain: () => void;
  onReviewStages: () => void;
}

export function VictoryModal({
  completedStagesCount,
  stars,
  ringsCollected,
  onPlayAgain,
  onReviewStages,
}: VictoryModalProps) {
  const { totalScore, pilotRank } = calculateStarReward(
    completedStagesCount,
    stars,
    ringsCollected
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
      className="fixed inset-0 z-40 bg-slate-950/55 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg bg-white border-2 border-amber-300 rounded-3xl p-6 md:p-8 shadow-2xl space-y-5 animate-pop-bounce">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <Award className="w-8 h-8" />
          </div>
          <div>
            <p className="text-xs font-bold text-amber-700 uppercase">
              Runner C Unit A6 Complete
            </p>
            <h2
              id="victory-title"
              className="text-2xl font-extrabold text-slate-900"
            >
              {pilotRank} Certificate!
            </h2>
          </div>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed">
          Congratulations! You mastered all four forces of flight —{" "}
          <strong>Thrust</strong>, <strong>Lift</strong>,{" "}
          <strong>Weight</strong>, and <strong>Drag</strong> — and completed your
          3D sky test flight!
        </p>

        <div className="grid grid-cols-3 gap-3">
          <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3 text-center">
            <Star className="w-5 h-5 text-amber-500 mx-auto" />
            <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
              {stars}
            </div>
            <div className="text-[11px] font-semibold text-slate-600">
              Stars Earned
            </div>
          </div>
          <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3 text-center">
            <Plane className="w-5 h-5 text-sky-600 mx-auto" />
            <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
              {ringsCollected}
            </div>
            <div className="text-[11px] font-semibold text-slate-600">
              Sky Rings
            </div>
          </div>
          <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3 text-center">
            <Compass className="w-5 h-5 text-emerald-600 mx-auto" />
            <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
              {totalScore}
            </div>
            <div className="text-[11px] font-semibold text-slate-600">
              Flight Points
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="flex-1 py-3 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again</span>
          </button>
          <button
            type="button"
            onClick={onReviewStages}
            className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm cursor-pointer"
          >
            Free 3D Flight
          </button>
        </div>
      </div>
    </div>
  );
}
