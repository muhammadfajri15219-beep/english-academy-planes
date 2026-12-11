export interface VoiceDescriptor {
  name: string;
  lang: string;
  localService?: boolean;
  default?: boolean;
}

const ROBOTIC_VOICE_PATTERN =
  /espeak|festival|mbrola|pico|flite|compact|whisper|albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|fred|good news|hysterical|junior|kathy|organ|princess|ralph|trinoids|zarvox|robot|microsoft david|microsoft mark|microsoft zira/i;

const NEURAL_VOICE_PATTERN =
  /online \(natural\)|neural|wavenet|chirp|studio|natural/i;

const HIGH_QUALITY_CHROME_PATTERN =
  /google us english|google uk english/i;

const APPLE_ENHANCED_PATTERN =
  /samantha|ava|allison|alex|nicky|aaron|daniel|serena|kate|karen|moira|tessa|oliver|victoria|arthur/i;

export function buildTtsGetUrl(
  text: string,
  voiceName: string,
  style: string
): string {
  const params = new URLSearchParams({
    text: text.trim().slice(0, 500),
    voiceName,
    style: style.trim().slice(0, 120),
  });
  return `/api/tts?${params.toString()}`;
}

export function scoreEnglishVoice(voice: VoiceDescriptor): number {
  const lang = (voice.lang || "").toLowerCase();
  if (!lang.startsWith("en")) {
    return -1000;
  }

  let score = 0;

  if (lang === "en-us") {
    score += 50;
  } else if (lang === "en-gb") {
    score += 20;
  } else {
    score += 15;
  }

  const name = voice.name || "";

  if (NEURAL_VOICE_PATTERN.test(name)) {
    score += 120;
  }
  if (HIGH_QUALITY_CHROME_PATTERN.test(name)) {
    score += 95;
  }
  if (APPLE_ENHANCED_PATTERN.test(name)) {
    score += 75;
  }
  if (voice.localService === false) {
    score += 20;
  }
  if (ROBOTIC_VOICE_PATTERN.test(name)) {
    score -= 150;
  }

  return score;
}

export function selectBestEnglishVoice<T extends VoiceDescriptor>(
  voices: readonly T[]
): T | undefined {
  if (!voices || voices.length === 0) {
    return undefined;
  }

  let bestVoice: T | undefined;
  let bestScore = -Infinity;

  for (const voice of voices) {
    const score = scoreEnglishVoice(voice);
    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
    }
  }

  if (bestScore <= -500) {
    return voices[0];
  }

  return bestVoice;
}
