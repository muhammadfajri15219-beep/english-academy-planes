import { Volume2, Square } from "lucide-react";
import { audioEngine, VoicePersona } from "../utils/audioEngine";

interface VoiceButtonProps {
  text: string;
  label?: string;
  persona?: VoicePersona;
  speakingText?: string | null;
  variant?: "primary" | "subtle";
  className?: string;
}

export function VoiceButton({
  text,
  label = "Listen",
  persona = "teacher",
  speakingText,
  variant = "primary",
  className = "",
}: VoiceButtonProps) {
  const isThisSpeaking = speakingText === text;

  const handleClick = () => {
    if (isThisSpeaking) {
      audioEngine.stopSpeaking();
    } else {
      audioEngine.playSfx("pop");
      void audioEngine.speak(text, persona);
    }
  };

  const baseStyles =
    variant === "primary"
      ? "bg-sky-600 hover:bg-sky-700 text-white shadow-sm"
      : "bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200";

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`${label}: ${text}`}
      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${baseStyles} ${className}`}
    >
      {isThisSpeaking ? (
        <>
          <Square className="w-4 h-4 fill-current" />
          <span>Stop</span>
        </>
      ) : (
        <>
          <Volume2 className="w-4 h-4" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
