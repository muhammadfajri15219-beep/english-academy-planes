export type ForceId = "thrust" | "lift" | "drag" | "weight";

export interface ClassroomRule {
  id: string;
  number: number;
  title: string;
  description: string;
}

export const CLASSROOM_RULES: ClassroomRule[] = [
  {
    id: "listen",
    number: 1,
    title: "Listen Carefully",
    description: "Pay close attention when the teacher or video speaks.",
  },
  {
    id: "english",
    number: 2,
    title: "Speak English",
    description: "Try your best to answer and share ideas in English!",
  },
  {
    id: "turns",
    number: 3,
    title: "Be Respectful",
    description: "Take turns, raise your hand, and cheer for classmates.",
  },
  {
    id: "curious",
    number: 4,
    title: "Stay Curious",
    description: "Ask questions and have fun exploring how planes fly!",
  },
];

export interface StageDefinition {
  id: number;
  slug: string;
  shortTitle: string;
  title: string;
  workbookRef: string;
  lessonPhase: string;
  goalText: string;
  voicePrompt: string;
}

export const LESSON_STAGES: StageDefinition[] = [
  {
    id: 0,
    slug: "warmer",
    shortTitle: "Sky Mystery",
    title: "Look Up! What Do Adit and Otis See?",
    workbookRef: "Page 14 · Activity 1 & 2",
    lessonPhase: "Warmer",
    goalText: "Reveal what is flying in the sky and share your ideas.",
    voicePrompt:
      "Look at Adit and Otis! What do you think they are looking at in the sky? Tap Reveal Mystery to find out!",
  },
  {
    id: 1,
    slug: "video",
    shortTitle: "Flight Video",
    title: "How Do Planes Fly? Video Mission",
    workbookRef: "Page 14 · Activity 3",
    lessonPhase: "Pre-Watching & Video",
    goalText: "Design your plane features, watch the lesson video, and discover the four forces.",
    voicePrompt:
      "Imagine you are an aeroplane designer! Pick cool features for your plane, then watch the video carefully to discover the four forces of flight.",
  },
  {
    id: 2,
    slug: "relay",
    shortTitle: "Relay Race",
    title: "Four Forces Relay Order",
    workbookRef: "Page 14 · Activity 4",
    lessonPhase: "Post-Watching Relay",
    goalText: "Put the four force cards in the exact order explained in the video.",
    voicePrompt:
      "Relay race time! Put the four forces in the exact order from the video: first, second, third, and fourth!",
  },
  {
    id: 3,
    slug: "diagram",
    shortTitle: "3D Force Lab",
    title: "Label the Four Forces on the Plane",
    workbookRef: "Page 15 · Activity 5",
    lessonPhase: "Follow-Up Activity",
    goalText: "Place Thrust, Lift, Weight, and Drag in the right spots and test them in 3D.",
    voicePrompt:
      "Look at the aeroplane! Match Thrust, Lift, Weight, and Drag to the front, top, bottom, and back of the plane.",
  },
  {
    id: 4,
    slug: "truefalse",
    shortTitle: "True or False",
    title: "Raise Your True or False Paddle!",
    workbookRef: "Page 15 · Activity 6",
    lessonPhase: "Concept Drilling",
    goalText: "Decide if each flight fact is True or False.",
    voicePrompt:
      "Listen to each sentence and raise your green True paddle or your red False paddle!",
  },
  {
    id: 5,
    slug: "speaking",
    shortTitle: "Pilot Talk",
    title: "Ask and Answer With Otis & Adit",
    workbookRef: "Page 15 · Activity 7",
    lessonPhase: "Lead-In Speaking",
    goalText: "Build your own travel story and practice speaking like a real pilot.",
    voicePrompt:
      "Let's chat about flying! Answer the three questions from your workbook and hear how a native speaker says your story.",
  },
  {
    id: 6,
    slug: "studio",
    shortTitle: "Paint & Fold",
    title: "Colour, Unscramble & Fold Your Plane",
    workbookRef: "Pages 15–16 · Activity 8 & 9",
    lessonPhase: "Creative Project",
    goalText: "Paint your 3D plane, unscramble presentation sentences, and fold a paper plane.",
    voicePrompt:
      "Time to be an aeroplane artist! Colour your plane, unscramble the presentation words, and learn to fold a paper aeroplane.",
  },
  {
    id: 7,
    slug: "flight",
    shortTitle: "Test Flight",
    title: "3D Sky Test Flight & Final Check",
    workbookRef: "Page 16 · Test Flight & Review",
    lessonPhase: "Speaking & Consolidation",
    goalText: "Fly your custom plane through sky rings and answer two final questions!",
    voicePrompt:
      "Cleared for takeoff! Steer your plane through the golden sky rings and answer our final flight challenge!",
  },
];

export interface ForceCardData {
  id: ForceId;
  name: string;
  orderIndex: number; // 0 = 1st, 1 = 2nd, 2 = 3rd, 3 = 4th in video
  positionSlot: "front" | "above" | "below" | "back";
  shortDefinition: string;
  kidExplanation: string;
  directionHint: string;
  accentHex: string;
}

export const FORCE_CARDS: ForceCardData[] = [
  {
    id: "thrust",
    name: "Thrust",
    orderIndex: 0,
    positionSlot: "front",
    shortDefinition: "Keeps the plane moving forward",
    kidExplanation:
      "Thrust is the push forward! Jets use strong engines, and propeller planes spin their blades to pull forward.",
    directionHint: "Forward (Front)",
    accentHex: "#EA580C",
  },
  {
    id: "lift",
    name: "Lift",
    orderIndex: 1,
    positionSlot: "above",
    shortDefinition: "Keeps the plane up in the sky",
    kidExplanation:
      "Curved wings make air move faster on top, lowering air pressure so higher pressure underneath lifts the plane up!",
    directionHint: "Upward (Above)",
    accentHex: "#0284C7",
  },
  {
    id: "drag",
    name: "Drag",
    orderIndex: 2,
    positionSlot: "back",
    shortDefinition: "Slows the plane down against the air",
    kidExplanation:
      "Drag is the air pushing back, just like walking against a strong wind! Smooth wing shapes help reduce drag.",
    directionHint: "Backward (Back)",
    accentHex: "#7C3AED",
  },
  {
    id: "weight",
    name: "Weight",
    orderIndex: 3,
    positionSlot: "below",
    shortDefinition: "Gravity pulling the plane down",
    kidExplanation:
      "Weight is caused by gravity! Planes are carefully shaped to balance and spread their weight evenly.",
    directionHint: "Downward (Below)",
    accentHex: "#DC2626",
  },
];

export interface DesignerFeature {
  id: string;
  label: string;
  forceLinked: ForceId;
  description: string;
}

export const DESIGNER_FEATURES: DesignerFeature[] = [
  {
    id: "curved-wings",
    label: "Curved Wings",
    forceLinked: "lift",
    description: "Curved on top and smooth underneath to create lift!",
  },
  {
    id: "jet-engines",
    label: "Jet Engines & Propeller",
    forceLinked: "thrust",
    description: "Produces strong forward thrust through the air!",
  },
  {
    id: "sleek-nose",
    label: "Streamlined Smooth Nose",
    forceLinked: "drag",
    description: "Slices smoothly through wind to reduce drag!",
  },
  {
    id: "balanced-body",
    label: "Balanced Fuselage & Tail",
    forceLinked: "weight",
    description: "Distributes weight evenly for steady flight!",
  },
];

export interface TrueFalseQuestion {
  id: string;
  letter: string;
  statement: string;
  answer: boolean;
  feedback: string;
}

export const TRUE_FALSE_QUESTIONS: TrueFalseQuestion[] = [
  {
    id: "tf-a",
    letter: "a",
    statement: "There are three forces that make planes fly and stay in flight.",
    answer: false,
    feedback: "False! There are four forces: thrust, lift, weight, and drag.",
  },
  {
    id: "tf-b",
    letter: "b",
    statement: "Weight is also known as gravity.",
    answer: true,
    feedback: "True! Gravity pulls the plane downward, creating weight.",
  },
  {
    id: "tf-c",
    letter: "c",
    statement: "Thrust is what keeps the plane up.",
    answer: false,
    feedback: "False! Lift keeps the plane up. Thrust pushes the plane forward.",
  },
  {
    id: "tf-d",
    letter: "d",
    statement: "The planes can be lifted because of different air pressure.",
    answer: true,
    feedback:
      "True! Faster air over the curved top wing lowers pressure, and higher pressure below pushes the plane up.",
  },
  {
    id: "tf-e",
    letter: "e",
    statement: "Planes are designed to distribute the weight evenly.",
    answer: true,
    feedback:
      "True! Distributing weight evenly keeps the plane balanced instead of heavy in just one spot.",
  },
];

export interface ReviewQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const RELAY_REVIEW_CCQS: ReviewQuizQuestion[] = [
  {
    id: "ccq-thrust",
    question: "A. What is thrust?",
    options: [
      "It is what keeps the plane moving forward.",
      "It is the air that slows the plane down.",
      "It is gravity pulling the plane to the ground.",
    ],
    correctIndex: 0,
    explanation: "Thrust keeps the plane moving forward using engines or a propeller!",
  },
  {
    id: "ccq-weight",
    question: "B. What causes weight?",
    options: [
      "Fast air moving over the wings.",
      "Gravity, making the plane go down.",
      "A spinning propeller at the front.",
    ],
    correctIndex: 1,
    explanation: "Weight is caused by gravity, which pulls the plane downward.",
  },
];

export const CONSOLIDATION_CCQS: ReviewQuizQuestion[] = [
  {
    id: "final-wing-shape",
    question:
      "A. A plane's wings help it fly by pushing air. What shape is the wing that helps it do this?",
    options: [
      "Square at the top and pointed at the bottom",
      "Curved at the top and smoother (flat) at the bottom",
      "Completely round like a ball",
    ],
    correctIndex: 1,
    explanation:
      "Wings are curved at the top and smoother (flat) at the bottom so air flows faster over the top!",
  },
  {
    id: "final-jet-thrust",
    question: "B. According to the video, what is used to produce thrust in a jet?",
    options: [
      "Jets use their engines to produce thrust.",
      "Jets use giant balloons inside the cabin.",
      "Jets use anchor ropes behind the tail.",
    ],
    correctIndex: 0,
    explanation:
      "Jets use their jet engines to produce thrust, while planes like crop dusters use propellers!",
  },
];

export interface WordJumblePuzzle {
  id: string;
  targetWords: string[];
  scrambledWords: string[];
  hint: string;
}

export const WORD_JUMBLE_PUZZLES: WordJumblePuzzle[] = [
  {
    id: "jumble-1",
    targetWords: ["This", "is", "my", "paper", "aeroplane."],
    scrambledWords: ["aeroplane.", "my", "This", "paper", "is"],
    hint: "Start your presentation by introducing your plane!",
  },
  {
    id: "jumble-2",
    targetWords: ["It", "has", "curved", "wings", "to", "create", "lift."],
    scrambledWords: ["lift.", "curved", "It", "create", "wings", "has", "to"],
    hint: "Explain how the wing shape keeps your plane in the air.",
  },
  {
    id: "jumble-3",
    targetWords: ["Thrust", "pushes", "my", "plane", "forward."],
    scrambledWords: ["forward.", "plane", "Thrust", "my", "pushes"],
    hint: "Describe what happens when you launch your plane!",
  },
];

export interface PaperFoldStep {
  step: number;
  title: string;
  instruction: string;
}

export const PAPER_FOLD_STEPS: PaperFoldStep[] = [
  {
    step: 1,
    title: "Step 1: Start Clean",
    instruction: "Start with a clean sheet of letter-sized paper.",
  },
  {
    step: 2,
    title: "Step 2: Fold Top Corners",
    instruction: "Fold the top corners of the paper inward to meet the centre line.",
  },
  {
    step: 3,
    title: "Step 3: Fold in Half",
    instruction: "Fold the aeroplane neatly in half along the middle crease.",
  },
  {
    step: 4,
    title: "Step 4: Fold Inner Wings",
    instruction: "Fold both wings down to the inner bottom edge.",
  },
  {
    step: 5,
    title: "Step 5: Fold Outer Wings",
    instruction: "Fold the outer part of the wings down for extra balance.",
  },
  {
    step: 6,
    title: "Step 6: Adjust Wings & Tail",
    instruction: "Adjust the wings and tail gently so they sit evenly.",
  },
  {
    step: 7,
    title: "Step 7: Ready to Fly!",
    instruction: "Your paper aeroplane is ready to fly! Time for a 3D test flight!",
  },
];
