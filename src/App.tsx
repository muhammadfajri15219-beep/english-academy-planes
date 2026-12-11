import { useState, useEffect, useRef, useCallback } from "react";
import {
  Volume2,
  VolumeX,
  Pause,
  ChevronDown,
  ChevronUp,
  Star,
  CheckCircle2,
  Users,
} from "lucide-react";
import { SkySceneCanvas, CameraPreset } from "./components/SkySceneCanvas";
import {
  TitleScreenOverlay,
  PauseModal,
  VictoryModal,
} from "./components/GameModals";
import { TeamBattleArena } from "./components/TeamBattleArena";
import { StageWarmer, StageVideo } from "./components/StageWarmerAndVideo";
import { StageRelay, StageDiagram } from "./components/StageRelayAndDiagram";
import {
  StageTrueFalse,
  StageSpeaking,
} from "./components/StageDrillingAndSpeaking";
import {
  StageStudio,
  StageTestFlight,
} from "./components/StagePaintFoldAndFlight";
import { VoiceButton } from "./components/VoiceButton";
import { LESSON_STAGES } from "./game/lessonData";
import { GameScreenState } from "./game/rules";
import { ForceSettings, FlightInput } from "./game/flightPhysics";
import { DEFAULT_PLANE_PALETTE, PlanePalette } from "./three/planeModels";
import { audioEngine } from "./utils/audioEngine";

function getInitialScreenState(): GameScreenState {
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "battle") {
      return "battle";
    }
    if (params.get("autostart") === "1") {
      return "playing";
    }
  }
  return "title";
}

export default function App() {
  const [gameState, setGameState] = useState<GameScreenState>(
    getInitialScreenState
  );
  const [stageIndex, setStageIndex] = useState(0);
  const [completedStages, setCompletedStages] = useState<number[]>([]);
  const [stars, setStars] = useState(0);
  const [muted, setMuted] = useState(false);
  const [workbookCollapsed, setWorkbookCollapsed] = useState(false);
  const [speakingText, setSpeakingText] = useState<string | null>(null);

  // Interactive Workbook & 3D World State
  const [planeRevealed, setPlaneRevealed] = useState(false);
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [forces, setForces] = useState<ForceSettings>({
    thrust: 65,
    lift: 60,
    drag: 35,
    weight: 50,
  });
  const [planePalette, setPlanePalette] = useState<PlanePalette>(
    DEFAULT_PLANE_PALETTE
  );
  const [planeType, setPlaneType] = useState<"airliner" | "paper">("airliner");
  const [ringsCollected, setRingsCollected] = useState(0);
  const [telemetry, setTelemetry] = useState({ speed: 120, altitude: 320 });

  const flightInputRef = useRef<FlightInput>({
    up: false,
    down: false,
    left: false,
    right: false,
    boost: false,
  });

  // Sync document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  // Listen to native voice speaking status
  useEffect(() => {
    audioEngine.setSpeakingListener((speaking, label) => {
      setSpeakingText(speaking ? (label ?? null) : null);
    });
    return () => audioEngine.setSpeakingListener(null);
  }, []);

  const clearFlightInputs = useCallback(() => {
    flightInputRef.current = {
      up: false,
      down: false,
      left: false,
      right: false,
      boost: false,
    };
  }, []);

  const handleStartGame = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    clearFlightInputs();
    setGameState("playing");
    document.body.dataset.state = "playing";
    audioEngine.playSfx("whoosh");
    const firstStage = LESSON_STAGES[0];
    void audioEngine.speak(firstStage.voicePrompt, "teacher");
  }, [clearFlightInputs]);

  const handleStartBattle = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    clearFlightInputs();
    audioEngine.stopSpeaking();
    audioEngine.playSfx("whoosh");
    setGameState("battle");
    document.body.dataset.state = "battle";
  }, [clearFlightInputs]);

  const handleRestartLesson = useCallback(() => {
    audioEngine.stopSpeaking();
    clearFlightInputs();
    setStageIndex(0);
    setCompletedStages([]);
    setStars(0);
    setPlaneRevealed(false);
    setSelectedFeatures([]);
    setForces({ thrust: 65, lift: 60, drag: 35, weight: 50 });
    setPlanePalette(DEFAULT_PLANE_PALETTE);
    setPlaneType("airliner");
    setRingsCollected(0);
    setWorkbookCollapsed(false);
    setGameState("playing");
    document.body.dataset.state = "playing";
  }, [clearFlightInputs]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      audioEngine.setMuted(next);
      return next;
    });
  }, []);

  // Global keyboard shortcuts + flight controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";

      if (gameState === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        handleStartGame();
        return;
      }

      if (e.key === "Escape" || (e.key.toLowerCase() === "p" && !isInput)) {
        if (gameState === "playing") {
          audioEngine.stopSpeaking();
          clearFlightInputs();
          setGameState("paused");
        } else if (gameState === "paused") {
          setGameState("playing");
        }
        return;
      }

      if (e.key.toLowerCase() === "m" && !isInput) {
        toggleMute();
        return;
      }

      if (e.key.toLowerCase() === "h" && !isInput && gameState === "playing") {
        setWorkbookCollapsed((prev) => !prev);
        return;
      }

      if (gameState === "playing" && stageIndex === 7) {
        const k = e.key.toLowerCase();
        if (k === "w" || e.key === "ArrowUp") flightInputRef.current.up = true;
        if (k === "s" || e.key === "ArrowDown")
          flightInputRef.current.down = true;
        if (k === "a" || e.key === "ArrowLeft")
          flightInputRef.current.left = true;
        if (k === "d" || e.key === "ArrowRight")
          flightInputRef.current.right = true;
        if (e.key === " ") flightInputRef.current.boost = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "w" || e.key === "ArrowUp") flightInputRef.current.up = false;
      if (k === "s" || e.key === "ArrowDown")
        flightInputRef.current.down = false;
      if (k === "a" || e.key === "ArrowLeft")
        flightInputRef.current.left = false;
      if (k === "d" || e.key === "ArrowRight")
        flightInputRef.current.right = false;
      if (e.key === " ") flightInputRef.current.boost = false;
    };

    const onBlurOrHidden = () => {
      clearFlightInputs();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlurOrHidden);
    document.addEventListener("visibilitychange", onBlurOrHidden);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlurOrHidden);
      document.removeEventListener("visibilitychange", onBlurOrHidden);
    };
  }, [gameState, stageIndex, handleStartGame, toggleMute, clearFlightInputs]);

  const markStageCompleted = useCallback((idx: number) => {
    setCompletedStages((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
  }, []);

  const addStars = useCallback((count = 1) => {
    setStars((prev) => prev + count);
  }, []);

  const selectStage = (idx: number) => {
    audioEngine.playSfx("pop");
    setStageIndex(idx);
    setWorkbookCollapsed(false);
    const navButtons = document.querySelectorAll('nav[aria-label="Lesson Stage Selector"] button');
    navButtons[idx]?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };

  // Compute 3D Camera Preset based on active stage
  let cameraPreset: CameraPreset = "title";
  if (gameState === "playing") {
    if (stageIndex === 0) {
      cameraPreset = planeRevealed ? "reveal-flyby" : "hidden-sky";
    } else if (stageIndex === 3) {
      cameraPreset = "force-lab";
    } else if (stageIndex === 6) {
      cameraPreset = "paint-shop";
    } else if (stageIndex === 7) {
      cameraPreset = "test-flight";
    } else {
      cameraPreset = "reveal-flyby";
    }
  }

  const currentStage = LESSON_STAGES[stageIndex];

  return (
    <main className="relative w-screen h-screen overflow-hidden select-none">
      {/* Isolated Full-Bleed Three.js 3D Sky World */}
      <SkySceneCanvas
        cameraPreset={cameraPreset}
        planePalette={planePalette}
        planeType={stageIndex === 7 ? planeType : "airliner"}
        showForceArrows={gameState === "playing" && stageIndex === 3}
        highlightWings={
          gameState === "playing" &&
          stageIndex === 1 &&
          selectedFeatures.includes("curved-wings")
        }
        forces={forces}
        flightActive={gameState === "playing" && stageIndex === 7}
        flightInputRef={flightInputRef}
        isPaused={gameState === "paused"}
        onRingCollected={(total) => {
          setRingsCollected(total);
          audioEngine.playSfx("ring");
          addStars(1);
        }}
        onFlightTelemetry={(speed, altitude) => {
          setTelemetry({ speed, altitude });
        }}
      />

      {/* Title Screen */}
      {gameState === "title" && (
        <TitleScreenOverlay
          onStart={handleStartGame}
          onStartBattle={handleStartBattle}
        />
      )}

      {/* 2-Team 1-Tablet Battle Mode */}
      {gameState === "battle" && (
        <TeamBattleArena
          muted={muted}
          onToggleMute={toggleMute}
          onExitToTitle={() => {
            setGameState("title");
            document.body.dataset.state = "title";
          }}
          onExitToSolo={() => {
            setGameState("playing");
            document.body.dataset.state = "playing";
          }}
        />
      )}

      {/* Playing HUD & Workbook Mission Overlay */}
      {(gameState === "playing" || gameState === "paused") && (
        <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 md:p-5">
          {/* Top Compact HUD Bar */}
          <div className="flex items-start justify-between gap-3">
            {/* Top-Left Mission Telemetry */}
            <div className="pointer-events-auto bg-white/95 border border-sky-200 rounded-2xl px-4 py-2.5 shadow-md flex items-center gap-4">
              <div>
                <div className="text-[11px] font-bold text-sky-700">
                  Runner C · Unit A6 · Mission {stageIndex + 1}/8
                </div>
                <div className="text-sm md:text-base font-extrabold text-slate-900">
                  {currentStage.shortTitle}
                </div>
              </div>
              <div className="h-7 w-px bg-slate-200" aria-hidden="true" />
              <div className="flex items-center gap-1.5" aria-label="Stars earned">
                <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
                <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                  {stars}
                </span>
              </div>
              {stageIndex === 7 && (
                <>
                  <div className="h-7 w-px bg-slate-200 hidden sm:block" aria-hidden="true" />
                  <div className="hidden sm:flex items-center gap-3 text-xs font-bold text-slate-700 tabular-nums">
                    <span>{telemetry.speed} km/h</span>
                    <span>{telemetry.altitude} m</span>
                  </div>
                </>
              )}
            </div>

            {/* Top-Right Utility Controls */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleStartBattle();
                }}
                aria-label="Open 2-Team Tablet Battle"
                className="px-3 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-md inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Users className="w-4 h-4" />
                <span className="hidden sm:inline">2-Team Quiz</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setWorkbookCollapsed((prev) => !prev);
                }}
                aria-label={
                  workbookCollapsed ? "Show Workbook Panel" : "Hide Workbook Panel"
                }
                className="px-3 py-2.5 rounded-xl bg-white/95 hover:bg-sky-50 border border-sky-200 text-slate-800 text-xs font-bold shadow-md inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                {workbookCollapsed ? (
                  <>
                    <ChevronUp className="w-4 h-4" />
                    <span className="hidden sm:inline">Show Mission</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-4 h-4" />
                    <span className="hidden sm:inline">3D View</span>
                  </>
                )}
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  toggleMute();
                }}
                aria-label={muted ? "Unmute Audio" : "Mute Audio"}
                className="w-10 h-10 rounded-xl bg-white/95 hover:bg-sky-50 border border-sky-200 text-slate-800 shadow-md flex items-center justify-center cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 text-rose-600" />
                ) : (
                  <Volume2 className="w-4 h-4 text-sky-700" />
                )}
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.stopSpeaking();
                  clearFlightInputs();
                  setGameState("paused");
                }}
                aria-label="Pause Lesson"
                className="w-10 h-10 rounded-xl bg-white/95 hover:bg-sky-50 border border-sky-200 text-slate-800 shadow-md flex items-center justify-center cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Middle Left Workbook Mission Card (Leaves 65%+ 3D Viewport Clear!) */}
          <div className="flex-1 flex items-end md:items-center py-2 overflow-hidden">
            {!workbookCollapsed && (
              <section
                aria-label={currentStage.title}
                className="pointer-events-auto w-full md:w-[440px] max-h-[56vh] md:max-h-[72vh] bg-workbook-grid border-2 border-sky-200 rounded-3xl shadow-xl flex flex-col overflow-hidden"
              >
                {/* Mission Header */}
                <div className="px-4 py-3 bg-white border-b border-sky-100 flex items-start justify-between gap-2 shrink-0">
                  <div>
                    <div className="text-[11px] font-bold text-sky-700">
                      {currentStage.lessonPhase} · {currentStage.workbookRef}
                    </div>
                    <h2 className="text-base md:text-lg font-extrabold text-slate-900 leading-tight mt-0.5">
                      {currentStage.title}
                    </h2>
                  </div>
                  <VoiceButton
                    text={currentStage.voicePrompt}
                    label="Guide"
                    persona="teacher"
                    speakingText={speakingText}
                  />
                </div>

                {/* Scrollable Activity Body */}
                <div className="p-4 overflow-y-auto mission-scroll flex-1">
                  {stageIndex === 0 && (
                    <StageWarmer
                      planeRevealed={planeRevealed}
                      onRevealPlane={() => setPlaneRevealed(true)}
                      speakingText={speakingText}
                      onCompleteStage={() => {
                        markStageCompleted(0);
                        addStars(1);
                      }}
                      onNextStage={() => selectStage(1)}
                    />
                  )}

                  {stageIndex === 1 && (
                    <StageVideo
                      selectedFeatures={selectedFeatures}
                      onToggleFeature={(fid) =>
                        setSelectedFeatures((prev) =>
                          prev.includes(fid)
                            ? prev.filter((x) => x !== fid)
                            : [...prev, fid]
                        )
                      }
                      speakingText={speakingText}
                      onCompleteStage={() => {
                        markStageCompleted(1);
                        addStars(2);
                      }}
                      onNextStage={() => selectStage(2)}
                    />
                  )}

                  {stageIndex === 2 && (
                    <StageRelay
                      speakingText={speakingText}
                      onCompleteStage={() => markStageCompleted(2)}
                      onNextStage={() => selectStage(3)}
                      onAddStar={addStars}
                    />
                  )}

                  {stageIndex === 3 && (
                    <StageDiagram
                      forces={forces}
                      onUpdateForces={setForces}
                      speakingText={speakingText}
                      onCompleteStage={() => markStageCompleted(3)}
                      onNextStage={() => selectStage(4)}
                      onAddStar={addStars}
                    />
                  )}

                  {stageIndex === 4 && (
                    <StageTrueFalse
                      speakingText={speakingText}
                      onCompleteStage={() => markStageCompleted(4)}
                      onNextStage={() => selectStage(5)}
                      onAddStar={addStars}
                    />
                  )}

                  {stageIndex === 5 && (
                    <StageSpeaking
                      speakingText={speakingText}
                      onCompleteStage={() => markStageCompleted(5)}
                      onNextStage={() => selectStage(6)}
                      onAddStar={addStars}
                    />
                  )}

                  {stageIndex === 6 && (
                    <StageStudio
                      palette={planePalette}
                      onUpdatePalette={setPlanePalette}
                      speakingText={speakingText}
                      onCompleteStage={() => markStageCompleted(6)}
                      onNextStage={() => selectStage(7)}
                      onAddStar={addStars}
                    />
                  )}

                  {stageIndex === 7 && (
                    <StageTestFlight
                      planeType={planeType}
                      onChangePlaneType={setPlaneType}
                      forces={forces}
                      onUpdateForces={setForces}
                      ringsCollected={ringsCollected}
                      flightInputRef={flightInputRef}
                      speakingText={speakingText}
                      onAddStar={addStars}
                      onFinishLesson={() => {
                        markStageCompleted(7);
                        audioEngine.playSfx("victory");
                        setGameState("gameover");
                        document.body.dataset.state = "gameover";
                        void audioEngine.speak(
                          "Congratulations Master Pilot! You completed Runner C Unit A6 and learned how aeroplanes fly!",
                          "pilot"
                        );
                      }}
                    />
                  )}
                </div>
              </section>
            )}
          </div>

          {/* Bottom Stage Navigation Dock */}
          <nav
            aria-label="Lesson Stage Selector"
            className="pointer-events-auto self-center max-w-full bg-white/95 border border-sky-200 rounded-2xl p-1.5 shadow-lg flex items-center gap-1 overflow-x-auto"
          >
            {LESSON_STAGES.map((st, idx) => {
              const active = idx === stageIndex;
              const done = completedStages.includes(idx);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => selectStage(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? "bg-sky-600 text-white shadow-xs"
                      : done
                        ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        : "text-slate-700 hover:bg-sky-50"
                  }`}
                >
                  <span>
                    {idx + 1}. {st.shortTitle}
                  </span>
                  {done && !active && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {/* Pause Modal */}
      {gameState === "paused" && (
        <PauseModal
          onResume={() => setGameState("playing")}
          onRestart={handleRestartLesson}
          onBackToTitle={() => {
            audioEngine.stopSpeaking();
            setGameState("title");
            document.body.dataset.state = "title";
          }}
        />
      )}

      {/* Victory / Graduation Modal */}
      {gameState === "gameover" && (
        <VictoryModal
          completedStagesCount={completedStages.length}
          stars={stars}
          ringsCollected={ringsCollected}
          onPlayAgain={handleRestartLesson}
          onReviewStages={() => {
            setGameState("playing");
            document.body.dataset.state = "playing";
            setStageIndex(7);
            setWorkbookCollapsed(true);
          }}
        />
      )}
    </main>
  );
}
