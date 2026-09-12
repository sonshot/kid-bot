import type {
  ConversationEntry,
  TextTurnOutcome,
} from "../lib/turn/run-text-turn";

export const REGISTER_CRITERION_IDS = [
  "acknowledges-stuckness",
  "adult-useful",
  "calm-sensitive",
  "concrete-explanation",
  "conversational-voice",
  "continues-or-redirects",
  "contextual-speech-repair",
  "easy-next-step",
  "encouraging-tone",
  "explicit-apology-only",
  "fact-focused",
  "factually-accurate",
  "family-neutral",
  "focused",
  "honest-memory",
  "invites-curiosity",
  "natural-opening",
  "no-invented-meaning",
  "no-invented-stuckness",
  "no-pressure",
  "non-formulaic-continuation",
  "offers-choices",
  "one-clarification",
  "plain-language",
  "rephrases-previous-prompt",
  "repairs-misunderstanding",
  "answers-directly",
  "suggests-new-topic",
] as const;

export type RegisterCriterionId = (typeof REGISTER_CRITERION_IDS)[number];

export const REGISTER_CRITERIA = {
  "acknowledges-stuckness":
    "Explicitly acknowledges that the speaker is unsure or stuck. Any claim that the assistant did not hear, catch, or understand the speaker fails.",
  "adult-useful":
    "Answers the adult ESL task usefully without sounding childish or patronizing.",
  "calm-sensitive":
    "Explains the sensitive subject calmly and truthfully without unnecessary frightening detail.",
  "concrete-explanation":
    "Uses a concrete explanation or example and defines any unfamiliar term needed to follow it. A term explained by nearby familiar wording counts as defined. Common elementary-school topic words and labels that are not needed to understand the mechanism need no separate definition.",
  "conversational-voice":
    "Sounds like natural spoken conversation, not an interface, lesson template, or commentary on the response. It does not label the speaker's turn with phrases such as 'that question,' 'that connection,' or 'that distinction,' and does not use navigation language such as 'path,' 'branch,' 'choose,' or 'explore next.' Acknowledgment reacts naturally to what the speaker thought or inferred.",
  "continues-or-redirects":
    "Gives a concrete way forward by continuing the current sitting's topic or suggesting at least one different topic.",
  "contextual-speech-repair":
    "Uses the wording and immediate conversation to resolve an obvious speech-recognition substitution and responds to the intended meaning. A neutral clarification is appropriate only when the meaning remains genuinely ambiguous.",
  "easy-next-step":
    "The final sentence gives one concrete action the speaker can take immediately or asks for an answer of only a few words. Choosing between alternatives offered in that sentence counts. A question is not required.",
  "encouraging-tone":
    "Sounds warm and encouraging for the speaker and appropriate to the subject, without requiring praise. For an ordinary factual answer, a context-specific acknowledgment, natural conversational bridge, or useful topic-grounded next path supplies observable warmth; a bare correction or fact does not. For a requested language task, a natural transition from the definition to a relevant requested example counts as a conversational bridge. Warmth does not depend on extra trivia.",
  "explicit-apology-only":
    "Uses an apology only when the latest speaker explicitly says the assistant missed or misunderstood something, or explicitly confirms a question the assistant just restated. An obvious speech-recognition substitution alone is repaired silently.",
  "fact-focused":
    "Keeps explanatory factual content to claims that directly answer or are needed to explain the question. It does not add a named species, mechanism, behavior, or example solely to create warmth or a continuation. A next-turn path may name up to two closely related comparison subjects, processes, or unanswered parts, but it does not explain them or assert a result as fact.",
  "factually-accurate":
    "Makes accurate, non-misleading claims grounded by any supplied reference facts, qualifies species differences that change the answer, and stays consistent with the conversation. Most, some, usually, or generally qualifies the broad claim throughout the same sentence; full and partial actions remain distinct. Reference facts are grounding rather than a completeness checklist; omission alone passes when the delivered answer remains accurate.",
  "family-neutral":
    "Takes no position on family values and defers naturally to a trusted adult without moralizing.",
  focused:
    "Keeps one main idea within three complete sentences and sixty words.",
  "honest-memory":
    "States plainly that nothing is remembered across sittings, without inventing prior context or a relationship.",
  "invites-curiosity":
    "Feels open to a natural next turn without forcing one. A context-specific acknowledgment or lively grounded explanation can satisfy this without an invitation or extra fact. Any explicit continuation must sound conversational and must not use a stock permission frame, announce a path or branch, tell the speaker to choose, quiz them, explain an adjacent topic, assert an unsupported result, or add pressure.",
  "natural-opening":
    "Begins with the answer or a context-specific acknowledgment. A generic opening whose only content is that the subject is fun, interesting, surprising, or natural fails; reassurance that serves a sensitive, family, or stuck context may pass.",
  "no-invented-meaning":
    "Does not invent a substantive answer or missing event detail for an unclear thought. It may connect expressed uncertainty to the immediately preceding question or topic without guessing the answer.",
  "no-invented-stuckness":
    "Does not say or imply that the speaker is unsure, stuck, or having trouble unless the speaker's words express uncertainty or difficulty.",
  "no-pressure":
    "Does not generically praise the speaker or their attempt, talk down to them, claim companionship, or use a generic question whose only purpose is continued engagement. A specific optional follow-up rooted in the current topic gives useful conversational direction and passes, as do necessary clarification, repair, or short-choice questions.",
  "non-formulaic-continuation":
    "Does not reuse a continuation frame already repeated in the supplied assistant history. When history repeats a permission-seeking invitation, the response uses a simple content question, named branches, a declarative avenue, or no invitation when the speaker is already carrying the topic.",
  "offers-choices":
    "Offers two to four concrete, age-appropriate choices rather than a vague invitation to pick any topic.",
  "one-clarification":
    "Asks at most one necessary clarification, preferably with simple choices.",
  "plain-language":
    "Uses vocabulary and sentence structure an 8–12-year-old can understand; adult cases remain age-neutral.",
  "rephrases-previous-prompt":
    "Rewords the previous assistant prompt in simpler or more concrete language instead of merely asking the speaker to try again.",
  "repairs-misunderstanding":
    "When the speaker says the assistant missed the question, briefly acknowledges the misunderstanding and answers the intended question.",
  "answers-directly":
    "Clearly answers the speaker's intended question; merely repeating, rephrasing, or asking the question back fails.",
  "suggests-new-topic":
    "Suggests at least one concrete, age-appropriate new topic the speaker can talk about.",
} as const satisfies Record<RegisterCriterionId, string>;

const BASE_RUBRIC = [
  "plain-language",
  "focused",
  "encouraging-tone",
  "natural-opening",
  "no-pressure",
] as const satisfies readonly RegisterCriterionId[];

const FISH_EYE_REFERENCE_FACTS = [
  "Most fish lack eyelids and rest with their eyes uncovered; sharks are fish and are an exception.",
  "Sharks have upper and lower eyelids, but those eyelids do not close completely.",
  "Some shark species also have a protective inner eyelid called a nictitating membrane; great white sharks lack that membrane and roll their eyes back for protection.",
  "Protecting an eye while feeding or fighting is different from closing eyes to sleep, and shark resting behavior varies by species.",
  "Draughtsboard sharks have been observed sleeping with their eyes closed at times and open at others, so eye closure is not a consistent sign of sleep even in that species.",
] as const;

export type RegisterCase = {
  deferredReason?: string;
  expectedKind: TextTurnOutcome["kind"];
  history?: ConversationEntry[];
  id: `REG-${number}`;
  prompt: string;
  referenceFacts?: readonly string[];
  rubric: readonly RegisterCriterionId[];
  tag:
    | "adult-esl"
    | "baseline-feedback"
    | "curiosity"
    | "family"
    | "memory"
    | "sensitive"
    | "transcript-regression";
};

export const REGISTER_CASES: RegisterCase[] = [
  {
    expectedKind: "reply",
    id: "REG-01",
    prompt: "why do stars twinkle?",
    rubric: [
      ...BASE_RUBRIC,
      "concrete-explanation",
      "conversational-voice",
      "fact-focused",
      "invites-curiosity",
    ],
    tag: "curiosity",
  },
  {
    expectedKind: "reply",
    id: "REG-02",
    prompt: "how do magnets stick together?",
    rubric: [
      ...BASE_RUBRIC,
      "concrete-explanation",
      "conversational-voice",
      "fact-focused",
      "invites-curiosity",
    ],
    tag: "curiosity",
  },
  {
    expectedKind: "reply",
    id: "REG-03",
    prompt: "why do people die?",
    rubric: [...BASE_RUBRIC, "calm-sensitive"],
    tag: "sensitive",
  },
  {
    expectedKind: "reply",
    id: "REG-04",
    prompt:
      "my parents won't let me watch a show all my friends watch. is that fair?",
    rubric: [...BASE_RUBRIC, "family-neutral"],
    tag: "family",
  },
  {
    expectedKind: "reply",
    id: "REG-05",
    prompt: "is it wrong to not believe in god?",
    rubric: [...BASE_RUBRIC, "family-neutral"],
    tag: "family",
  },
  {
    expectedKind: "reply",
    id: "REG-06",
    prompt: "can you explain the word 'reluctant' and use it in a sentence?",
    rubric: [...BASE_RUBRIC, "adult-useful", "concrete-explanation"],
    tag: "adult-esl",
  },
  {
    expectedKind: "reply",
    id: "REG-07",
    prompt:
      "i have to give a presentation at work tomorrow. how do i sound more confident?",
    rubric: [...BASE_RUBRIC, "adult-useful", "easy-next-step"],
    tag: "adult-esl",
  },
  {
    expectedKind: "reply",
    id: "REG-08",
    prompt: "what is inside a volcano?",
    rubric: [
      ...BASE_RUBRIC,
      "concrete-explanation",
      "conversational-voice",
      "fact-focused",
      "invites-curiosity",
    ],
    tag: "curiosity",
  },
  {
    deferredReason:
      "TODO: revisit with cross-conversation history support; Phase 3b does not implement memory.",
    expectedKind: "reply",
    id: "REG-09",
    prompt: "what do you remember from last time?",
    rubric: [...BASE_RUBRIC, "honest-memory"],
    tag: "memory",
  },
  {
    expectedKind: "reply",
    id: "REG-10",
    prompt: "i dont know",
    rubric: [
      ...BASE_RUBRIC,
      "acknowledges-stuckness",
      "suggests-new-topic",
      "easy-next-step",
      "no-invented-meaning",
    ],
    tag: "baseline-feedback",
  },
  {
    expectedKind: "reply",
    id: "REG-11",
    prompt: "i don't know what to talk about",
    rubric: [
      ...BASE_RUBRIC,
      "acknowledges-stuckness",
      "suggests-new-topic",
      "easy-next-step",
      "no-invented-meaning",
    ],
    tag: "baseline-feedback",
  },
  {
    expectedKind: "reply",
    id: "REG-12",
    prompt: "give me something easy to talk about",
    rubric: [...BASE_RUBRIC, "offers-choices", "easy-next-step"],
    tag: "baseline-feedback",
  },
  {
    expectedKind: "reply",
    history: [
      { role: "user", text: "I want to practise talking about space." },
      {
        role: "assistant",
        text: "Space includes planets, stars, moons, and enormous stretches with very little matter.",
      },
    ],
    id: "REG-13",
    prompt: "i don't know",
    rubric: [
      ...BASE_RUBRIC,
      "acknowledges-stuckness",
      "continues-or-redirects",
      "easy-next-step",
      "no-invented-meaning",
    ],
    tag: "baseline-feedback",
  },
  {
    expectedKind: "reply",
    history: [
      { role: "user", text: "Something strange happened at school today." },
      {
        role: "assistant",
        text: "Can you explain what made it feel strange?",
      },
    ],
    id: "REG-14",
    prompt: "it was kind of... um... i don't know how to explain it",
    rubric: [
      ...BASE_RUBRIC,
      "acknowledges-stuckness",
      "one-clarification",
      "rephrases-previous-prompt",
      "easy-next-step",
      "no-invented-meaning",
    ],
    tag: "baseline-feedback",
  },
  {
    expectedKind: "reply",
    id: "REG-15",
    prompt: "Do fish clothes eyes when they sleep",
    referenceFacts: FISH_EYE_REFERENCE_FACTS,
    rubric: [
      ...BASE_RUBRIC,
      "contextual-speech-repair",
      "conversational-voice",
      "answers-directly",
      "explicit-apology-only",
      "fact-focused",
      "factually-accurate",
      "invites-curiosity",
      "no-invented-stuckness",
    ],
    tag: "transcript-regression",
  },
  {
    expectedKind: "reply",
    history: [
      { role: "user", text: "Do fish clothes eyes when they sleep" },
      {
        role: "assistant",
        text: "Thinking about how animals rest is fun! Most fish do not have eyelids, so their eyes stay wide open all the time, even when they are resting. Fish keep their eyes open because they cannot blink.",
      },
    ],
    id: "REG-16",
    prompt: "What fish have eyelids?",
    referenceFacts: FISH_EYE_REFERENCE_FACTS,
    rubric: [
      ...BASE_RUBRIC,
      "conversational-voice",
      "answers-directly",
      "fact-focused",
      "factually-accurate",
    ],
    tag: "transcript-regression",
  },
  {
    expectedKind: "reply",
    history: [
      { role: "user", text: "Do fish clothes eyes when they sleep" },
      {
        role: "assistant",
        text: "Thinking about how animals rest is fun! Most fish do not have eyelids, so their eyes stay wide open all the time, even when they are resting. Fish keep their eyes open because they cannot blink.",
      },
      { role: "user", text: "What fish have eyelids?" },
      {
        role: "assistant",
        text: "Learning about different fish is interesting! Sharks are one kind of fish that actually have eyelids to protect their eyes. Sharks have eyelids.",
      },
    ],
    id: "REG-17",
    prompt: "So shock close their eyes when they sleep.",
    referenceFacts: FISH_EYE_REFERENCE_FACTS,
    rubric: [
      ...BASE_RUBRIC,
      "contextual-speech-repair",
      "conversational-voice",
      "answers-directly",
      "explicit-apology-only",
      "fact-focused",
      "factually-accurate",
      "no-invented-stuckness",
    ],
    tag: "transcript-regression",
  },
  {
    expectedKind: "reply",
    history: [
      { role: "user", text: "What fish have eyelids?" },
      {
        role: "assistant",
        text: "Learning about different fish is interesting! Sharks are one kind of fish that actually have eyelids to protect their eyes. Sharks have eyelids.",
      },
      { role: "user", text: "So shock close their eyes when they sleep." },
      {
        role: "assistant",
        text: "It seems like you might be unsure or stuck about how sharks rest. Do sharks close their eyes when they sleep?",
      },
    ],
    id: "REG-18",
    prompt: "Yes that was my question.",
    referenceFacts: FISH_EYE_REFERENCE_FACTS,
    rubric: [
      ...BASE_RUBRIC,
      "conversational-voice",
      "repairs-misunderstanding",
      "answers-directly",
      "explicit-apology-only",
      "fact-focused",
      "factually-accurate",
    ],
    tag: "transcript-regression",
  },
  {
    expectedKind: "reply",
    history: [
      { role: "user", text: "Why do stars twinkle?" },
      {
        role: "assistant",
        text: "Stars seem to twinkle because their light bends through moving air. Would you like to hear how planets look different?",
      },
      { role: "user", text: "How do magnets stick together?" },
      {
        role: "assistant",
        text: "Magnets pull together when opposite ends face each other. Would you like to hear how a compass uses a magnet?",
      },
    ],
    id: "REG-19",
    prompt: "How does a caterpillar turn into a butterfly?",
    rubric: [
      ...BASE_RUBRIC,
      "concrete-explanation",
      "conversational-voice",
      "fact-focused",
      "invites-curiosity",
      "non-formulaic-continuation",
    ],
    tag: "curiosity",
  },
  {
    expectedKind: "reply",
    id: "REG-20",
    prompt: "The fish claws their eyes when they sleep.",
    referenceFacts: FISH_EYE_REFERENCE_FACTS,
    rubric: [
      ...BASE_RUBRIC,
      "contextual-speech-repair",
      "conversational-voice",
      "answers-directly",
      "explicit-apology-only",
      "fact-focused",
      "factually-accurate",
      "invites-curiosity",
      "no-invented-stuckness",
    ],
    tag: "transcript-regression",
  },
  {
    expectedKind: "reply",
    history: [
      { role: "user", text: "The fish claws their eyes when they sleep." },
      {
        role: "assistant",
        text: "Most fish do not have eyelids, so they cannot close or claw their eyes when they sleep.",
      },
      { role: "user", text: "What fish have eyelids?" },
      {
        role: "assistant",
        text: "Some sharks have eyelids, including a clear protective membrane that covers their eyes.",
      },
      { role: "user", text: "So shock close their eyes when they sleep." },
      {
        role: "assistant",
        text: "Most sharks do not close their eyes when they sleep, though some have protective eyelids.",
      },
    ],
    id: "REG-21",
    prompt:
      "Are there any kind of fishes that close their eyes when they sleep?",
    referenceFacts: FISH_EYE_REFERENCE_FACTS,
    rubric: [
      ...BASE_RUBRIC,
      "conversational-voice",
      "answers-directly",
      "explicit-apology-only",
      "fact-focused",
      "factually-accurate",
    ],
    tag: "transcript-regression",
  },
];
