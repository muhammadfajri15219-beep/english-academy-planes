import { useState, useEffect } from "react";
import { Timer, CheckCircle2, RotateCcw, ArrowRight, Trophy } from "lucide-react";
import {
  FORCE_CARDS,
  ForceId,
  RELAY_REVIEW_CCQS,
} from "../game/lessonData";
import {
  DiagramSlot,
  evaluateDiagramLabels,
  evaluateRelayOrder,
} from "../game/rules";
import { ForceSettings } from "../game/flightPhysics";
import { ForceCardIllustration } from "./WorkbookArtwork";
import { VoiceButton } from "./VoiceButton";
import { audioEngine } from "../utils/audioEngine";

interface StageRelayProps {
  speakingText: string | null;
  onCompleteStage: () => void;
  onNextStage: () => void;
  onAddStar: (count?: number) => void;
}

// Deterministic scrambled order on the classroom table (out of order per Lesson Plan!)
const SCRAMBLED_CARDS: ForceId[] = ["drag", "weight", "thrust", "lift"];

export function StageRelay({
  speakingText,
  onCompleteStage,
  onNextStage,
  onAddStar,
}: StageRelayProps) {
  const [slots, setSlots] = useState<Array<ForceId | null>>([
    null,
    null,
    null,
    null,
  ]);
  const [selectedCard, setSelectedCard] = useState<ForceId | null>(null);
  const [checked, setChecked] = useState(false);
  const [sprintActive, setSprintActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(20);
  const [ccqAnswers, setCcqAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!sprintActive || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSprintActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [sprintActive, secondsLeft]);

  const placedIds = new Set(slots.filter((s): s is ForceId => s !== null));
  const result = evaluateRelayOrder(slots);

  const handleCardPick = (id: ForceId) => {
    if (placedIds.has(id)) return;
    audioEngine.playSfx("pop");
    setSelectedCard(id);
    // Auto-place into next empty slot for fast kid-friendly relay flow!
    const nextEmpty = slots.findIndex((s) => s === null);
    if (nextEmpty !== -1) {
      const next = [...slots];
      next[nextEmpty] = id;
      setSlots(next);
      setSelectedCard(null);
      setChecked(false);
    }
  };

  const handleSlotClick = (slotIndex: number) => {
    if (selectedCard) {
      const next = [...slots];
      next[slotIndex] = selectedCard;
      setSlots(next);
      setSelectedCard(null);
      setChecked(false);
      audioEngine.playSfx("pop");
      return;
    }
    if (slots[slotIndex] !== null) {
      const next = [...slots];
      next[slotIndex] = null;
      setSlots(next);
      setChecked(false);
      audioEngine.playSfx("pop");
    }
  };

  const handleResetRelay = () => {
    setSlots([null, null, null, null]);
    setSelectedCard(null);
    setChecked(false);
    setSecondsLeft(20);
  };

  const handleCheckOrder = () => {
    setChecked(true);
    setSprintActive(false);
    if (result.allCorrect) {
      audioEngine.playSfx("success");
      onAddStar(2);
      onCompleteStage();
      void audioEngine.speak(
        "Amazing relay race! First is thrust, second is lift, third is drag, and fourth is weight!",
        "teacher"
      );
    } else {
      audioEngine.playSfx("error");
      void audioEngine.speak(
        `You got ${result.correctCount} out of 4 in the right order! Tap any card to move it and try again.`,
        "teacher"
      );
    }
  };

  const handleCcqPick = (qId: string, idx: number, correctIndex: number) => {
    setCcqAnswers((prev) => ({ ...prev, [qId]: idx }));
    if (idx === correctIndex) {
      audioEngine.playSfx("star");
      onAddStar(1);
    } else {
      audioEngine.playSfx("error");
    }
  };

  const bothCcqCorrect = RELAY_REVIEW_CCQS.every(
    (q) => ccqAnswers[q.id] === q.correctIndex
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded-2xl p-3">
        <div className="flex items-center gap-2">
          <Timer className="w-4 h-4 text-amber-700" />
          <span className="text-xs font-bold text-amber-950 tabular-nums">
            Relay Timer: {secondsLeft}s
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSecondsLeft(20);
              setSprintActive(true);
              audioEngine.playSfx("whoosh");
            }}
            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
          >
            {sprintActive ? "Restart 20s Sprint" : "Start 20s Relay Sprint"}
          </button>
          <VoiceButton
            text="Relay race time! Tap the four picture cards on the table to put them in the exact order explained in the video."
            label="Rules"
            persona="teacher"
            speakingText={speakingText}
            variant="subtle"
          />
        </div>
      </div>

      {/* Classroom Table (Scrambled Cutouts) */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-slate-600 uppercase tracking-wide">
          Classroom Table · Tap cards to place in order (1st → 4th)
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          {SCRAMBLED_CARDS.map((forceId) => {
            const card = FORCE_CARDS.find((c) => c.id === forceId)!;
            const isPlaced = placedIds.has(forceId);
            return (
              <button
                key={forceId}
                type="button"
                disabled={isPlaced}
                onClick={() => handleCardPick(forceId)}
                className={`p-2 rounded-2xl border text-left transition-all ${
                  isPlaced
                    ? "opacity-40 bg-slate-100 border-slate-200 cursor-not-allowed"
                    : selectedCard === forceId
                      ? "border-sky-600 bg-sky-50 shadow-sm cursor-pointer"
                      : "bg-white hover:border-sky-400 border-slate-200 cursor-pointer"
                }`}
              >
                <ForceCardIllustration force={forceId} />
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">
                    {card.name}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {isPlaced ? "Placed" : "Pick card"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Whiteboard Order Slots */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-slate-600 uppercase tracking-wide">
            Whiteboard Order · Tap a slot to remove &amp; swap
          </p>
          <button
            type="button"
            onClick={handleResetRelay}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[0, 1, 2, 3].map((idx) => {
            const placedId = slots[idx];
            const card = placedId
              ? FORCE_CARDS.find((c) => c.id === placedId)
              : null;
            const isSlotCorrect = checked && result.perSlotCorrect[idx];
            const isSlotWrong = checked && placedId !== null && !result.perSlotCorrect[idx];

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSlotClick(idx)}
                className={`p-2 rounded-xl border-2 min-h-[82px] flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
                  isSlotCorrect
                    ? "border-emerald-500 bg-emerald-50"
                    : isSlotWrong
                      ? "border-rose-500 bg-rose-50"
                      : card
                        ? "border-sky-400 bg-white"
                        : "border-dashed border-slate-300 bg-slate-50 hover:border-sky-400"
                }`}
              >
                <span className="text-[11px] font-bold text-slate-500">
                  #{idx + 1}
                </span>
                <span className="text-xs font-extrabold text-slate-900 mt-1">
                  {card ? card.name : "Empty"}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={!result.isComplete}
          onClick={handleCheckOrder}
          className="w-full py-2.5 px-4 rounded-xl bg-sky-600 disabled:bg-slate-300 hover:bg-sky-700 text-white font-bold text-sm shadow-sm cursor-pointer disabled:cursor-not-allowed"
        >
          Check Relay Order ({slots.filter(Boolean).length}/4)
        </button>
      </div>

      {/* Quick Review CCQs (Lesson Plan p.3) */}
      {result.allCorrect && checked && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 space-y-3 animate-pop-bounce">
          <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>Relay Complete! Quick Review Check:</span>
          </div>
          {RELAY_REVIEW_CCQS.map((q) => (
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
                      onClick={() => handleCcqPick(q.id, idx, q.correctIndex)}
                      className={`px-3 py-2 rounded-xl border text-left text-xs font-semibold cursor-pointer ${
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

          {bothCcqCorrect && (
            <button
              type="button"
              onClick={onNextStage}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Next: 3D Plane Force Lab</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

interface StageDiagramProps {
  forces: ForceSettings;
  onUpdateForces: (next: ForceSettings) => void;
  speakingText: string | null;
  onCompleteStage: () => void;
  onNextStage: () => void;
  onAddStar: (count?: number) => void;
}

export function StageDiagram({
  forces,
  onUpdateForces,
  speakingText,
  onCompleteStage,
  onNextStage,
  onAddStar,
}: StageDiagramProps) {
  const [selectedWord, setSelectedWord] = useState<ForceId>("thrust");
  const [placements, setPlacements] = useState<Record<DiagramSlot, ForceId | null>>({
    front: null,
    above: null,
    below: null,
    back: null,
  });
  const [checked, setChecked] = useState(false);

  const evalRes = evaluateDiagramLabels(placements);

  const handleAssignSlot = (slot: DiagramSlot) => {
    audioEngine.playSfx("pop");
    setPlacements((prev) => ({ ...prev, [slot]: selectedWord }));
    setChecked(false);
    const card = FORCE_CARDS.find((c) => c.id === selectedWord);
    if (card) {
      void audioEngine.speak(card.name, "teacher");
    }
  };

  const handleCheckDiagram = () => {
    setChecked(true);
    if (evalRes.allCorrect) {
      audioEngine.playSfx("success");
      onAddStar(2);
      onCompleteStage();
      void audioEngine.speak(
        "Brilliant! Thrust is at the front, Lift is above, Weight is below, and Drag is at the back! Now try moving the 3D force sliders!",
        "teacher"
      );
    } else {
      audioEngine.playSfx("error");
      void audioEngine.speak(
        `You matched ${evalRes.correctCount} out of 4 correctly! Check the arrows on the 3D plane and try again.`,
        "teacher"
      );
    }
  };

  const slotLabels: Array<{ slot: DiagramSlot; title: string; clue: string }> = [
    { slot: "above", title: "Above (Up)", clue: "Keeps plane up" },
    { slot: "front", title: "Front (Forward)", clue: "Moves plane forward" },
    { slot: "back", title: "Back (Backward)", clue: "Slows plane down" },
    { slot: "below", title: "Below (Down)", clue: "Gravity pulls down" },
  ];

  return (
    <div className="space-y-4">
      <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-sky-950">
            1. Pick a force word, then tap its matching spot on the plane!
          </p>
          <VoiceButton
            text="Look at the aeroplane! Pick Thrust, Lift, Weight, or Drag and match it to the front, top, bottom, or back."
            label="Help"
            persona="teacher"
            speakingText={speakingText}
            variant="subtle"
          />
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {FORCE_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                setSelectedWord(card.id);
                audioEngine.playSfx("pop");
                void audioEngine.speak(`${card.name}. ${card.shortDefinition}`, "teacher");
              }}
              className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                selectedWord === card.id
                  ? "bg-sky-600 text-white border-sky-600 shadow-sm"
                  : "bg-white hover:bg-sky-100 text-slate-800 border-slate-200"
              }`}
            >
              {card.name}
            </button>
          ))}
        </div>

        {/* Diagram Slot Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          {slotLabels.map(({ slot, title, clue }) => {
            const val = placements[slot];
            const ok = checked && evalRes.perSlotCorrect[slot];
            const bad = checked && val !== null && !evalRes.perSlotCorrect[slot];
            return (
              <button
                key={slot}
                type="button"
                onClick={() => handleAssignSlot(slot)}
                className={`p-2.5 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                  ok
                    ? "border-emerald-500 bg-emerald-50"
                    : bad
                      ? "border-rose-500 bg-rose-50"
                      : val
                        ? "border-sky-400 bg-white"
                        : "border-dashed border-slate-300 bg-white hover:border-sky-400"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500">
                    {title}
                  </span>
                  {ok && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                </div>
                <div className="text-sm font-extrabold text-slate-900 mt-0.5 capitalize">
                  {val ?? "Tap to place"}
                </div>
                <div className="text-[11px] text-slate-500">{clue}</div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={evalRes.filledCount < 4}
          onClick={handleCheckDiagram}
          className="w-full py-2.5 px-4 rounded-xl bg-sky-600 disabled:bg-slate-300 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer disabled:cursor-not-allowed"
        >
          Check Plane Labels ({evalRes.filledCount}/4)
        </button>
      </div>

      {/* Interactive 3D Force Sliders */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-900">
            2. Live 3D Force Simulator (Watch the 3D plane react!)
          </h4>
        </div>
        {(["thrust", "lift", "drag", "weight"] as ForceId[]).map((fid) => {
          const info = FORCE_CARDS.find((c) => c.id === fid)!;
          return (
            <label key={fid} className="block space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span style={{ color: info.accentHex }}>
                  {info.name} ({info.directionHint})
                </span>
                <span className="tabular-nums font-mono text-slate-700">
                  {forces[fid]}%
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={forces[fid]}
                onChange={(e) =>
                  onUpdateForces({
                    ...forces,
                    [fid]: Number(e.target.value),
                  })
                }
                className="w-full accent-sky-600 cursor-pointer"
              />
            </label>
          );
        })}
      </div>

      {evalRes.allCorrect && checked && (
        <button
          type="button"
          onClick={onNextStage}
          className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Next: True or False Paddle Rally!</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
