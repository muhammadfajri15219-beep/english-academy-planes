import { useState } from "react";
import { ForceId } from "../game/lessonData";
import { PlanePalette } from "../three/planeModels";

const REAL_IMAGES = {
  aditOtisSky: "/src/assets/images/adit_otis_looking_up_1796991777424.jpg",
  airlinerFlying: "/src/assets/images/real_airliner_flying_1796991777961.jpg",
  thrust: "/src/assets/images/force_thrust_real_1796991777846.jpg",
  lift: "/src/assets/images/force_lift_real_1796991778124.jpg",
  drag: "/src/assets/images/force_drag_real_1796991778474.jpg",
  weight: "/src/assets/images/force_weight_real_1796991778327.jpg",
};

export function TitleCrestSvg() {
  return (
    <svg
      viewBox="0 0 88 88"
      className="w-14 h-14 shrink-0"
      aria-hidden="true"
    >
      <circle cx="44" cy="44" r="40" fill="#0284C7" stroke="#FFFFFF" strokeWidth="4" />
      <circle cx="44" cy="44" r="32" fill="#0EA5E9" />
      <path
        d="M20 50 Q44 40 68 32 L54 46 L60 56 L46 50 L36 60 L34 48 Z"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="26" cy="28" r="3" fill="#FDE047" />
      <circle cx="64" cy="60" r="2.5" fill="#FDE047" />
    </svg>
  );
}

export function AditAndOtisIllustration({
  planeRevealed,
}: {
  planeRevealed: boolean;
}) {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <div className="w-full h-48 rounded-2xl border border-sky-200 bg-sky-100 flex items-center justify-center p-4 text-center text-sm font-bold text-sky-900">
        {planeRevealed
          ? "Adit and Otis see a giant passenger aeroplane soaring in the sky!"
          : "Adit and Otis are looking up at the sky! What do they see?"}
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-sky-200 bg-sky-100 shadow-sm">
      <img
        src={planeRevealed ? REAL_IMAGES.airlinerFlying : REAL_IMAGES.aditOtisSky}
        alt={
          planeRevealed
            ? "A sleek passenger aeroplane flying high through sunlit clouds"
            : "Adit and Otis looking up in wonder at the bright sky"
        }
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover transition-transform duration-500"
      />
      {!planeRevealed ? (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-amber-300/95 border-2 border-amber-500 flex items-center justify-center text-2xl font-extrabold text-amber-950 shadow-md animate-float-gentle">
          ?
        </div>
      ) : (
        <div className="absolute bottom-2.5 left-2.5 w-24 aspect-video rounded-xl overflow-hidden border-2 border-white shadow-md">
          <img
            src={REAL_IMAGES.aditOtisSky}
            alt="Adit and Otis watching the plane"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      )}
    </div>
  );
}

function ForceSvgFallback({ force }: { force: ForceId }) {
  if (force === "thrust") {
    return (
      <svg viewBox="0 0 180 110" className="w-full h-24 rounded-xl bg-slate-50 border border-slate-200" aria-hidden="true">
        <rect x="22" y="24" width="136" height="12" rx="5" fill="#DC2626" stroke="#0F172A" strokeWidth="2.5" />
        <rect x="30" y="64" width="120" height="11" rx="5" fill="#DC2626" stroke="#0F172A" strokeWidth="2.5" />
        <circle cx="90" cy="52" r="18" fill="#EF4444" stroke="#0F172A" strokeWidth="2.5" />
        <path d="M90 52 L114 26 M90 52 L66 78" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
      </svg>
    );
  }
  if (force === "lift") {
    return (
      <svg viewBox="0 0 180 110" className="w-full h-24 rounded-xl bg-sky-50 border border-sky-200" aria-hidden="true">
        <path d="M18 52 Q90 38 162 52" fill="none" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="90" cy="46" rx="14" ry="18" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
        {[40, 90, 140].map((x) => (
          <g key={x} transform={`translate(${x}, 72)`}>
            <polygon points="0,0 -11,13 -5,13 -5,28 5,28 5,13 11,13" fill="#DC2626" />
          </g>
        ))}
      </svg>
    );
  }
  if (force === "drag") {
    return (
      <svg viewBox="0 0 180 110" className="w-full h-24 rounded-xl bg-violet-50 border border-violet-200" aria-hidden="true">
        <path d="M18 28 L58 28 M12 46 L50 46 M22 66 L54 66" stroke="#7C3AED" strokeWidth="3" strokeLinecap="round" />
        <circle cx="108" cy="42" r="18" fill="#F3C6A5" stroke="#0F172A" strokeWidth="2.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 180 110" className="w-full h-24 rounded-xl bg-rose-50 border border-rose-200" aria-hidden="true">
      <path d="M28 42 L130 34 L152 16 L158 18 L148 42 L152 50 L48 52 Q26 52 28 42 Z" fill="#EF4444" stroke="#0F172A" strokeWidth="2.5" />
    </svg>
  );
}

export function ForceCardIllustration({ force }: { force: ForceId }) {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return <ForceSvgFallback force={force} />;
  }

  const altMap: Record<ForceId, string> = {
    thrust: "Red biplane moving forward with spinning propeller",
    lift: "Front view of aeroplane lifting upward with air streams over wings",
    drag: "Child walking against a strong gusty headwind",
    weight: "Red single-engine plane flying above green fields",
  };

  return (
    <div className="w-full h-28 rounded-xl overflow-hidden border border-slate-200 bg-sky-50">
      <img
        src={REAL_IMAGES[force]}
        alt={altMap[force]}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

export function ColouringPlaneSvg({
  palette,
  activeZone,
  onSelectZone,
}: {
  palette: PlanePalette;
  activeZone: keyof PlanePalette;
  onSelectZone: (zone: keyof PlanePalette) => void;
}) {
  const zoneStroke = (z: keyof PlanePalette) =>
    activeZone === z ? "#0284C7" : "#0F172A";
  const zoneWidth = (z: keyof PlanePalette) => (activeZone === z ? 4 : 2.5);

  return (
    <svg
      viewBox="0 0 420 250"
      className="w-full h-auto rounded-2xl bg-white border-2 border-slate-200 shadow-sm"
      role="img"
      aria-label="Colouring plane canvas matching workbook page 15"
    >
      {/* Back Tail Fin */}
      <path
        d="M84 134 L48 76 L72 72 L116 120 Z"
        fill={palette.tail}
        stroke={zoneStroke("tail")}
        strokeWidth={zoneWidth("tail")}
        strokeLinejoin="round"
        className="cursor-pointer transition-opacity hover:opacity-90"
        onClick={() => onSelectZone("tail")}
      />
      {/* Top Back Wing */}
      <path
        d="M174 114 L126 52 L162 46 L236 102 Z"
        fill={palette.wings}
        stroke={zoneStroke("wings")}
        strokeWidth={zoneWidth("wings")}
        strokeLinejoin="round"
        className="cursor-pointer transition-opacity hover:opacity-90"
        onClick={() => onSelectZone("wings")}
      />
      {/* Fuselage Body */}
      <path
        d="M82 146 Q92 126 150 112 L308 82 Q358 76 374 96 Q380 114 334 130 L132 168 Q88 172 82 146 Z"
        fill={palette.fuselage}
        stroke={zoneStroke("fuselage")}
        strokeWidth={zoneWidth("fuselage")}
        strokeLinejoin="round"
        className="cursor-pointer transition-opacity hover:opacity-90"
        onClick={() => onSelectZone("fuselage")}
      />
      {/* Nose Cone */}
      <path
        d="M342 82 Q372 82 374 96 Q374 108 354 120 L336 92 Z"
        fill={palette.nose}
        stroke={zoneStroke("nose")}
        strokeWidth={zoneWidth("nose")}
        strokeLinejoin="round"
        className="cursor-pointer transition-opacity hover:opacity-90"
        onClick={() => onSelectZone("nose")}
      />
      {/* Decorative Side Stripe */}
      <path
        d="M108 150 L318 106 L312 118 L114 160 Z"
        fill={palette.stripe}
        stroke={zoneStroke("stripe")}
        strokeWidth={zoneWidth("stripe")}
        strokeLinejoin="round"
        className="cursor-pointer transition-opacity hover:opacity-90"
        onClick={() => onSelectZone("stripe")}
      />
      {/* Cockpit Window */}
      <path
        d="M306 88 L334 85 L344 96 L314 102 Z"
        fill="#BAE6FD"
        stroke="#0F172A"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Passenger Windows */}
      {[155, 180, 205, 230, 255, 280].map((cx, i) => (
        <ellipse
          key={cx}
          cx={cx}
          cy={127 - i * 4.5}
          rx="6"
          ry="7.5"
          fill="#E0F2FE"
          stroke="#0F172A"
          strokeWidth="2"
        />
      ))}
      {/* Front Lower Wing */}
      <path
        d="M214 134 L132 214 L168 220 L272 128 Z"
        fill={palette.wings}
        stroke={zoneStroke("wings")}
        strokeWidth={zoneWidth("wings")}
        strokeLinejoin="round"
        className="cursor-pointer transition-opacity hover:opacity-90"
        onClick={() => onSelectZone("wings")}
      />
      {/* Jet Engine under wing */}
      <ellipse
        cx="210"
        cy="176"
        rx="22"
        ry="12"
        transform="rotate(-18 210 176)"
        fill={palette.nose}
        stroke={zoneStroke("nose")}
        strokeWidth={zoneWidth("nose")}
        className="cursor-pointer"
        onClick={() => onSelectZone("nose")}
      />
    </svg>
  );
}

export function PaperFoldStepSvg({ step }: { step: number }) {
  return (
    <svg
      viewBox="0 0 220 170"
      className="w-full h-40 rounded-2xl bg-sky-50 border border-sky-200"
      role="img"
      aria-label={`Paper aeroplane folding step ${step}`}
    >
      {step === 1 && (
        <g transform="translate(65, 20)">
          <rect x="0" y="0" width="90" height="130" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
          <line x1="45" y1="0" x2="45" y2="130" stroke="#94A3B8" strokeWidth="2" strokeDasharray="5 5" />
        </g>
      )}
      {step === 2 && (
        <g transform="translate(65, 20)">
          <polygon points="45,0 90,42 90,130 0,130 0,42" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
          <polygon points="45,0 45,42 0,42" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
          <polygon points="45,0 45,42 90,42" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
          <line x1="45" y1="0" x2="45" y2="130" stroke="#94A3B8" strokeWidth="2" strokeDasharray="5 5" />
        </g>
      )}
      {step === 3 && (
        <g transform="translate(65, 20)">
          <polygon points="45,0 90,42 90,130 0,130 0,42" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
          <polygon points="45,84 90,130 0,130" fill="#93C5FD" stroke="#0284C7" strokeWidth="2" />
          <path d="M55 110 Q75 95 68 78" fill="none" stroke="#EA580C" strokeWidth="2.5" markerEnd="url(#arrow)" />
        </g>
      )}
      {step === 4 && (
        <g transform="translate(65, 20)">
          <rect x="0" y="18" width="90" height="104" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
          <polygon points="0,18 45,122 90,18" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
          <line x1="45" y1="18" x2="45" y2="122" stroke="#64748B" strokeWidth="2" strokeDasharray="4 4" />
        </g>
      )}
      {step === 5 && (
        <g transform="translate(75, 22)">
          <polygon points="35,128 0,14 35,14" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.5" />
          <polygon points="35,128 35,14 55,14" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
          <line x1="15" y1="14" x2="35" y2="128" stroke="#EA580C" strokeWidth="2" strokeDasharray="4 4" />
        </g>
      )}
      {step === 6 && (
        <g transform="translate(45, 32)">
          <polygon points="10,20 130,30 60,96" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
          <polygon points="10,20 60,96 42,68" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
          <polygon points="10,20 130,30 42,68" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
        </g>
      )}
      {step === 7 && (
        <g transform="translate(40, 26)">
          <path d="M12 42 L138 20 L82 96 L64 62 Z" fill="#FFFFFF" stroke="#0284C7" strokeWidth="3" strokeLinejoin="round" />
          <path d="M12 42 L138 20 L64 62 Z" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
          <path d="M12 42 L82 96 L64 62 Z" fill="#93C5FD" stroke="#0284C7" strokeWidth="2" />
          <line x1="-10" y1="56" x2="6" y2="50" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <line x1="-14" y1="68" x2="10" y2="60" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
