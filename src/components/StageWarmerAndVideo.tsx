import { useState, useRef } from "react";
import { Sparkles, CheckCircle2, Play, RotateCcw, ArrowRight } from "lucide-react";
import { AditAndOtisIllustration } from "./WorkbookArtwork";
import { VoiceButton } from "./VoiceButton";
import { DESIGNER_FEATURES } from "../game/lessonData";
import { audioEngine } from "../utils/audioEngine";

interface StageWarmerProps {
  planeRevealed: boolean;
  onRevealPlane: () => void;
  speakingText: string | null;
  onCompleteStage: () => void;
  onNextStage: () => void;
}

const IMAGINATION_IDEAS = [
  "Flying high above fluffy white clouds!",
  "Looking down at tiny cars and houses!",
  "Soaring fast across the sky like an eagle!",
];

export function StageWarmer({
  planeRevealed,
  onRevealPlane,
  speakingText,
  onCompleteStage,
  onNextStage,
}: StageWarmerProps) {
  const [selectedIdea, setSelectedIdea] = useState<string | null>(null);

  const handleReveal = () => {
    audioEngine.playSfx("whoosh");
    onRevealPlane();
    onCompleteStage();
    void audioEngine.speak(
      "Adit, look at that! An aeroplane, so cool! I wonder how they can fly. It's like a giant piece of metal.",
      "otis"
    );
  };

  const handlePickIdea = (idea: string) => {
    setSelectedIdea(idea);
    audioEngine.playSfx("pop");
    void audioEngine.speak(
      `Awesome imagination! ${idea} Let's discover how planes really fly!`,
      "teacher"
    );
  };

  return (
    <div className="space-y-4">
      <AditAndOtisIllustration planeRevealed={planeRevealed} />

      {!planeRevealed ? (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3">
          <p className="text-sm font-semibold text-amber-950">
            What do you think Adit and Otis are looking at up in the sky?
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <VoiceButton
              text="What do you think Adit and Otis are looking at? Have you ever looked up at the sky and wondered about something amazing?"
              label="Hear Question"
              persona="teacher"
              speakingText={speakingText}
              variant="subtle"
            />
            <button
              type="button"
              onClick={handleReveal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold shadow-sm transition-transform active:scale-95 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Reveal What&apos;s in the Sky!</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 animate-pop-bounce">
          <div className="grid grid-cols-1 gap-2.5">
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-sky-700">Otis says:</p>
                <p className="text-sm text-slate-800">
                  &ldquo;Adit, look at that! An aeroplane, so cool! I wonder how they can fly. It&apos;s like a giant piece of metal.&rdquo;
                </p>
              </div>
              <VoiceButton
                text="Adit, look at that! An aeroplane, so cool! I wonder how they can fly. It's like a giant piece of metal."
                label="Otis"
                persona="otis"
                speakingText={speakingText}
                variant="subtle"
              />
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-emerald-700">Adit says:</p>
                <p className="text-sm text-slate-800">
                  &ldquo;Hmm, I&apos;m curious as well.&rdquo;
                </p>
              </div>
              <VoiceButton
                text="Hmm, I'm curious as well."
                label="Adit"
                persona="adit"
                speakingText={speakingText}
                variant="subtle"
              />
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-slate-900">
                Activity 2 · Have you ever wondered what flying up high feels like?
              </p>
              <VoiceButton
                text="How about you? Have you ever wondered how planes fly? What is it like to fly up high?"
                label="Ask"
                persona="teacher"
                speakingText={speakingText}
                variant="subtle"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {IMAGINATION_IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => handlePickIdea(idea)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    selectedIdea === idea
                      ? "bg-sky-600 text-white border-sky-600"
                      : "bg-white hover:bg-sky-50 text-slate-700 border-slate-200"
                  }`}
                >
                  {idea}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onNextStage}
            className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <span>Next: Design &amp; Watch the Flight Video</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

interface StageVideoProps {
  selectedFeatures: string[];
  onToggleFeature: (featureId: string) => void;
  speakingText: string | null;
  onCompleteStage: () => void;
  onNextStage: () => void;
}

export function StageVideo({
  selectedFeatures,
  onToggleFeature,
  speakingText,
  onCompleteStage,
  onNextStage,
}: StageVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [watchCount, setWatchCount] = useState(0);
  const [answerChoice, setAnswerChoice] = useState<string | null>(null);
  const [isAnswerChecked, setIsAnswerChecked] = useState(false);

  const handleVideoEnded = () => {
    setWatchCount((prev) => Math.min(2, prev + 1));
    audioEngine.playSfx("star");
  };

  const handlePlayVideo = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleCheckAnswer = (choice: string) => {
    setAnswerChoice(choice);
    setIsAnswerChecked(true);
    if (choice === "four-forces") {
      audioEngine.playSfx("success");
      onCompleteStage();
      void audioEngine.speak(
        "Spot on! For aeroplanes to stay in flight, four forces must work together: thrust, lift, weight, and drag!",
        "teacher"
      );
    } else {
      audioEngine.playSfx("error");
      void audioEngine.speak(
        "Almost! Listen closely to the video: planes need four invisible forces working together!",
        "teacher"
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Pre-watching Designer Prompt */}
      <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-sky-950">
            Pre-Watching · Imagine you&apos;re a plane designer! What helps it fly?
          </p>
          <VoiceButton
            text="Imagine you're an aeroplane designer! What features would it have to help your aeroplane fly?"
            label="Prompt"
            persona="teacher"
            speakingText={speakingText}
            variant="subtle"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {DESIGNER_FEATURES.map((feat) => {
            const active = selectedFeatures.includes(feat.id);
            return (
              <button
                key={feat.id}
                type="button"
                onClick={() => {
                  audioEngine.playSfx("pop");
                  onToggleFeature(feat.id);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? "bg-sky-600 text-white border-sky-600 shadow-sm"
                    : "bg-white hover:bg-sky-100/60 text-slate-800 border-slate-200"
                }`}
              >
                <div className="text-xs font-bold">{feat.label}</div>
                <div
                  className={`text-[11px] mt-0.5 leading-snug ${
                    active ? "text-sky-100" : "text-slate-500"
                  }`}
                >
                  {feat.description}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Activity 3 Video Player */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Activity 3 · How Do Planes Fly?
            </h3>
            <p className="text-xs text-slate-500">
              Lesson rule: Watch up to 2 times and listen carefully! · Watched {watchCount}/2
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePlayVideo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
            >
              {watchCount > 0 ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{watchCount === 0 ? "Play Watch 1" : "Play Watch 2"}</span>
            </button>
          </div>
        </div>

        <video
          ref={videoRef}
          controls
          playsInline
          preload="metadata"
          onEnded={handleVideoEnded}
          className="w-full rounded-xl bg-slate-900 aspect-video"
          src="/assets/aistudio/Runner_C_A.6_-_How_do_planes_fly_0bbe4001.mp4"
        />
      </div>

      {/* Quick Video Check */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
        <p className="text-sm font-bold text-slate-900">
          Can you find the answer? What keeps a 500-ton plane in flight?
        </p>
        <div className="grid grid-cols-1 gap-2">
          {[
            {
              id: "four-forces",
              label: "Four forces working together: thrust, lift, weight, and drag",
            },
            {
              id: "magic-wind",
              label: "Only giant balloons hidden inside the wings",
            },
            {
              id: "wheels-only",
              label: "Spinning landing wheels pushing off the clouds",
            },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleCheckAnswer(opt.id)}
              className={`p-2.5 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                answerChoice === opt.id
                  ? opt.id === "four-forces"
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-rose-600 text-white border-rose-600"
                  : "bg-white hover:bg-sky-50 text-slate-800 border-slate-200"
              }`}
            >
              <span>{opt.label}</span>
              {isAnswerChecked && answerChoice === opt.id && opt.id === "four-forces" && (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
            </button>
          ))}
        </div>
        {answerChoice === "four-forces" && (
          <button
            type="button"
            onClick={onNextStage}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <span>Next: Play the 4 Forces Relay Race!</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
