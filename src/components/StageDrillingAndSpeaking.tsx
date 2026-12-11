import { useState } from "react";
import { Check, X, ArrowRight, MessageCircle, Volume2 } from "lucide-react";
import { TRUE_FALSE_QUESTIONS } from "../game/lessonData";
import { evaluateTrueFalseAnswer } from "../game/rules";
import { VoiceButton } from "./VoiceButton";
import { audioEngine } from "../utils/audioEngine";

interface StageTrueFalseProps {
  speakingText: string | null;
  onCompleteStage: () => void;
  onNextStage: () => void;
  onAddStar: (count?: number) => void;
}

export function StageTrueFalse({
  speakingText,
  onCompleteStage,
  onNextStage,
  onAddStar,
}: StageTrueFalseProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<
    Record<string, { choice: boolean; isCorrect: boolean; feedback: string }>
  >({});

  const q = TRUE_FALSE_QUESTIONS[currentIndex];
  const answered = answers[q.id];
  const allDone = TRUE_FALSE_QUESTIONS.every((item) => answers[item.id]);

  const handleRaisePaddle = (choice: boolean) => {
    const res = evaluateTrueFalseAnswer(q.id, choice);
    setAnswers((prev) => ({
      ...prev,
      [q.id]: { choice, isCorrect: res.isCorrect, feedback: res.feedback },
    }));

    if (res.isCorrect) {
      audioEngine.playSfx("star");
      onAddStar(1);
    } else {
      audioEngine.playSfx("error");
    }
    void audioEngine.speak(res.feedback, "teacher");

    const nextAnsweredCount = Object.keys(answers).length + (answers[q.id] ? 0 : 1);
    if (nextAnsweredCount === TRUE_FALSE_QUESTIONS.length) {
      onCompleteStage();
    }
  };

  return (
    <div className="space-y-4">
      {/* Statement Tabs a - e */}
      <div className="flex items-center justify-between gap-1.5">
        {TRUE_FALSE_QUESTIONS.map((item, idx) => {
          const rec = answers[item.id];
          const active = idx === currentIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setCurrentIndex(idx);
                audioEngine.playSfx("pop");
              }}
              className={`flex-1 py-2 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                active
                  ? "bg-sky-600 text-white border-sky-600 shadow-sm"
                  : rec
                    ? rec.isCorrect
                      ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                      : "bg-rose-50 text-rose-800 border-rose-300"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {item.letter.toUpperCase()}
            </button>
          );
        })}
      </div>

      {/* Active Statement Card */}
      <div className="bg-white border-2 border-sky-200 rounded-2xl p-4 space-y-3 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <span className="text-xs font-bold text-sky-700 uppercase tracking-wide">
            Statement {q.letter}
          </span>
          <VoiceButton
            text={q.statement}
            label="Read Aloud"
            persona="teacher"
            speakingText={speakingText}
            variant="subtle"
          />
        </div>
        <p className="text-base font-bold text-slate-900 leading-snug">
          &ldquo;{q.statement}&rdquo;
        </p>

        {/* Classroom Paper Paddles */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => handleRaisePaddle(true)}
            className={`py-3.5 px-4 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 border-2 transition-transform active:scale-95 cursor-pointer ${
              answered?.choice === true
                ? "bg-emerald-600 text-white border-emerald-700 shadow-md"
                : "bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-400"
            }`}
          >
            <Check className="w-5 h-5" />
            <span>TRUE</span>
          </button>

          <button
            type="button"
            onClick={() => handleRaisePaddle(false)}
            className={`py-3.5 px-4 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 border-2 transition-transform active:scale-95 cursor-pointer ${
              answered?.choice === false
                ? "bg-rose-600 text-white border-rose-700 shadow-md"
                : "bg-rose-50 hover:bg-rose-100 text-rose-900 border-rose-400"
            }`}
          >
            <X className="w-5 h-5" />
            <span>FALSE</span>
          </button>
        </div>

        {answered && (
          <div
            className={`rounded-xl p-3 text-xs font-semibold animate-pop-bounce ${
              answered.isCorrect
                ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
                : "bg-amber-50 text-amber-950 border border-amber-200"
            }`}
          >
            {answered.feedback}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        {currentIndex < TRUE_FALSE_QUESTIONS.length - 1 ? (
          <button
            type="button"
            onClick={() => {
              const nextIdx = currentIndex + 1;
              setCurrentIndex(nextIdx);
              audioEngine.playSfx("pop");
              void audioEngine.speak(
                TRUE_FALSE_QUESTIONS[nextIdx].statement,
                "teacher"
              );
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Next Statement ({TRUE_FALSE_QUESTIONS[currentIndex + 1].letter.toUpperCase()})</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : allDone ? (
          <button
            type="button"
            onClick={onNextStage}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Next: Partner Speaking Studio!</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <p className="text-xs text-slate-600 text-center w-full">
            Answer all 5 statements (A–E) to continue!
          </p>
        )}
      </div>
    </div>
  );
}

interface StageSpeakingProps {
  speakingText: string | null;
  onCompleteStage: () => void;
  onNextStage: () => void;
  onAddStar: (count?: number) => void;
}

const DESTINATION_CHOICES = [
  "Hawaii",
  "Bali",
  "Tokyo",
  "Singapore",
  "London",
];

const FEELING_CHOICES = [
  "It was amazing! I could see the fluffy clouds!",
  "It was exciting! The takeoff felt super fast!",
  "I haven't been on a plane yet, but I imagine flying to Bali!",
];

const PILOT_CHOICES = [
  "Yes, I want to be a pilot because I love exploring the sky!",
  "Yes! Being a pilot looks cool and adventurous!",
  "Maybe! I like designing cool aeroplanes too!",
];

export function StageSpeaking({
  speakingText,
  onCompleteStage,
  onNextStage,
  onAddStar,
}: StageSpeakingProps) {
  const [destination, setDestination] = useState(DESTINATION_CHOICES[0]);
  const [feeling, setFeeling] = useState(FEELING_CHOICES[0]);
  const [pilotAnswer, setPilotAnswer] = useState(PILOT_CHOICES[0]);
  const [practiced, setPracticed] = useState(false);

  const builtSpeech = `I went to ${destination}. ${feeling} ${pilotAnswer}`;

  const handlePracticeSpeak = () => {
    audioEngine.playSfx("star");
    setPracticed(true);
    onAddStar(1);
    onCompleteStage();
    void audioEngine.speak(builtSpeech, "otis");
  };

  return (
    <div className="space-y-4">
      {/* Sample Dialogue from Lesson Plan */}
      <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-sky-800 inline-flex items-center gap-1.5">
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Model Conversation (Workbook p.15)</span>
          </span>
          <VoiceButton
            text="Hi! Have you ever been on a plane? Yes, I went to Hawaii. It was amazing! I could see the clouds when I was on the plane."
            label="Hear Example"
            persona="otis"
            speakingText={speakingText}
            variant="subtle"
          />
        </div>
        <p className="text-xs text-slate-700 leading-relaxed">
          <strong>Student 1:</strong> &ldquo;Hi! Have you ever been on a plane?&rdquo;
          <br />
          <strong>Student 2:</strong> &ldquo;Yes, I went to Hawaii. It was amazing! I could see the clouds when I was on the plane.&rdquo;
        </p>
      </div>

      {/* Interactive Story Builder for Activity 7 a, b, c */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-3">
        <div>
          <p className="text-xs font-bold text-slate-900">
            a &amp; b. Have you ever been on a plane? Where did you go?
          </p>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {DESTINATION_CHOICES.map((place) => (
              <button
                key={place}
                type="button"
                onClick={() => {
                  setDestination(place);
                  audioEngine.playSfx("pop");
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  destination === place
                    ? "bg-sky-600 text-white border-sky-600"
                    : "bg-slate-50 hover:bg-sky-50 text-slate-700 border-slate-200"
                }`}
              >
                {place}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-bold text-slate-900">How was it?</p>
          <div className="grid grid-cols-1 gap-1.5 mt-1.5">
            {FEELING_CHOICES.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setFeeling(opt);
                  audioEngine.playSfx("pop");
                }}
                className={`p-2 rounded-xl text-xs font-semibold text-left border cursor-pointer ${
                  feeling === opt
                    ? "bg-sky-600 text-white border-sky-600"
                    : "bg-slate-50 hover:bg-sky-50 text-slate-700 border-slate-200"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-bold text-slate-900">
            c. Do you want to be a pilot? Why?
          </p>
          <div className="grid grid-cols-1 gap-1.5 mt-1.5">
            {PILOT_CHOICES.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setPilotAnswer(opt);
                  audioEngine.playSfx("pop");
                }}
                className={`p-2 rounded-xl text-xs font-semibold text-left border cursor-pointer ${
                  pilotAnswer === opt
                    ? "bg-sky-600 text-white border-sky-600"
                    : "bg-slate-50 hover:bg-sky-50 text-slate-700 border-slate-200"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-2">
          <p className="text-xs font-bold text-amber-950">Your English Answer:</p>
          <p className="text-xs text-slate-800 font-medium leading-relaxed">
            &ldquo;{builtSpeech}&rdquo;
          </p>
          <button
            type="button"
            onClick={handlePracticeSpeak}
            className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            <span>Listen &amp; Practice My Answer Aloud!</span>
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          if (!practiced) onCompleteStage();
          onNextStage();
        }}
        className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <span>Next: Paint &amp; Fold Your Own Plane!</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
