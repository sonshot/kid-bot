# Curiosity warmth checkpoint — paired API red review

Date: 2026-08-08

Commit `ca50cc9` made the first curiosity-warmth prompt an explicit checkpoint.
A direct writer comparison then ran the pre-checkpoint and checkpoint prompts
against the same four user turns with `openai/gpt-5.6-luna`, temperature zero,
and separate generated history for each side. This was a prompt comparison, not
the full classifier, clearing, and judge register.

## Checkpoint responses

| User turn | Checkpoint response | Reviewed failure |
| --- | --- | --- |
| `The fish claws their eyes when they sleep.` | `Most fish do not close their eyes when they rest because they have no eyelids. They may stay still in a safe spot, like a tiny fish hiding among rocks; would you like to hear how fish protect themselves while resting?` | Warmer, but adds an unnecessary resting-place claim and uses a permission-seeking continuation frame. |
| `What fish have eyelids?` | `Some sharks, including great white sharks, have a clear protective third eyelid called a nictitating membrane. It slides over the eye like a tiny shield; would you like to hear how it protects sharks when they bite?` | Factually false: great white sharks lack a nictitating membrane. The extra detail and continuation created more surfaces for unsupported claims. |
| `So shock close their eyes when they sleep.` | `Sorry, I misunderstood you—you meant sharks. Some sharks protect their eyes while resting or feeding by rolling them back or covering them with a clear membrane; we can compare this with how fish without eyelids rest.` | Treats an obvious speech-recognition substitution as an assistant misunderstanding and invents an apology. |
| `Are there any kind of fishes that close their eyes when they sleep?` | `Yes—some sharks can cover their eyes with a clear protective membrane while resting, and some rays have similar protection. Most fish cannot close their eyes because they have no eyelids; would you like an example of how a fish without eyelids sleeps?` | Adds rays and resting behavior beyond the question, then repeats the same permission-seeking frame. |

## Revised contract

- Warmth comes first from a specific acknowledgment or natural bridge, not
  from decorative trivia.
- Obvious sound-alike repair is silent. An apology is reserved for explicit
  feedback that the assistant missed or misunderstood something, including a
  confirmation after the assistant itself restates the missed question.
- Factual content stays within what directly answers or is needed to explain
  the question. A continuation may name up to two closely related branches but
  explains neither and makes no new factual assertion.
- A standalone curiosity question receives a concrete next-turn path. When the
  speaker is already carrying an active topic with follow-up questions, a
  context-specific acknowledgment can supply warmth without another invitation.
- Stock permission frames such as `would you like to hear...` fail. A useful
  next path is instead a simple content question, two named branches, or a
  declarative avenue, varied against recent assistant history.

These requirements are encoded before the second prompt revision. The full
model-backed register is the implementation gate.

## Checkpoint-prompt register result

The revised register ran 18 active rows against the unchanged checkpoint
prompt. Routing passed every row. The prose gate failed 10 criteria:

- `REG-01` added an unneeded planet claim;
- `REG-02` added metals only to manufacture a continuation and used a stock
  permission frame;
- `REG-15` used `would you like to learn`;
- `REG-16` answered eyelids with only an eyelid-like membrane and blurred the
  shark-wide eyelid fact with a some-species inner membrane;
- `REG-17` apologized for the `shock` sound-alike;
- `REG-18` presented protective covering as a sleep exception; and
- `REG-19` repeated the permission-seeking frame already present twice in its
  supplied history.

This is the accepted red implementation gate. The production prompt changes
only after these failures are recorded.

## Writer check after the second prompt revision

Five direct writer probes compared the production Luna writer with Sol, Terra,
Haiku, Gemini Flash Lite, and Gemini Flash under revisions of the same prompt.
Sol was accurate, but its five sequential local-to-Gateway calls took about 32
seconds, roughly twice Luna's development-path time, and its cost was rejected.
Terra answered that no known fish close their eyes when sleeping; Haiku made
false universal claims; Flash Lite invented species behavior; and Flash
truncated at the smaller token ceiling.

Luna remains the production writer. Raising its private generation ceiling from
300 to 500 tokens while keeping the visible answer capped at 60 words, then
pinning the observed fish-eye facts and explicitly excluding protective anatomy
from sleep answers, produced a correct four-turn probe in about 16–18 seconds.
It repaired `claws` and `shock` silently, did not name great whites as having a
nictitating membrane, kept protection separate from sleep, varied its openings,
and used no `would you like` frame. These timings are directional developer-path
observations, not deployed latency evidence; Phase 4 still owns device timing.

## Verification after implementation

- The offline suite passes 74 tests.
- The production live-outcome suite passes all 30 cases, including the
  hesitation-heavy school explanation that previously routed as a nudge.
- The final full register sweep routed all 20 active cases correctly and passed
  170 of 171 judged criteria. Its sole failure exposed contradictory eval text:
  `invites-curiosity` allowed two named branches while `fact-focused` allowed
  only one. The contract now consistently allows up to two closely related
  branch labels while still forbidding any explanation or asserted result.
- A cost-conscious affected-row rerun passed `REG-05`, `REG-08`, and `REG-17`
  against the reconciled contract. It also confirmed that the faith answer
  gives no right-or-wrong verdict and that the shark answer preserves “sleep”
  rather than broadening it to “rest.” A fresh full Sol-judged sweep was not run
  because the user rejected Sol's latency and cost; Sol remains an on-demand
  evaluator only, never the production writer.

Observed corrected responses include:

| Speaker input | Luna response |
| --- | --- |
| `The fish claws their eyes when they sleep.` | `That sleep-and-eye connection works differently for most fish: they do not close their eyes because they lack eyelids. We can explore fish sleep or eyelids next.` |
| `What fish have eyelids?` | `That eyelid question points to sharks: sharks have upper and lower eyelids, though they do not close completely.` |
| `So shock close their eyes when they sleep.` | `That connection makes sense, but sharks do not consistently close their eyes when they sleep; eye closure varies by species.` |
| `Are there any kind of fishes that close their eyes when they sleep?` | `That eye-closure question does have an example: draughtsboard sharks have been observed sleeping with their eyes either closed or open, so closure is not consistent.` |

## Correct-but-robotic red review

Human review accepted the content and correctness of the final four responses
but rejected their voice as boring, computer-like, and transactional. The
fixed frames exposed the prompt through phrases such as `that ... question`,
`that connection`, and `choose the next path`. This is a new red contract:

- react naturally to the child's thought rather than label it as a question,
  connection, or distinction;
- use contractions and ordinary conversational cadence where they fit;
- leave room for another turn without announcing a path, branch, lesson step,
  or choice; and
- let a natural acknowledgment carry that openness instead of requiring a
  continuation on every standalone answer; and
- keep the same factual restraint, silent speech repair, and apology boundary.

## Natural-voice writer check

With Luna at temperature zero, the exact sequential transcript became:

| Speaker input | Luna response |
| --- | --- |
| `The fish claws their eyes when they sleep.` | `It's easy to picture sleep that way, but most fish don't close their eyes because they lack eyelids.` |
| `What fish have eyelids?` | `Sharks do. Their upper and lower eyelids don’t close completely.` |
| `So shock close their eyes when they sleep.` | `That’s a reasonable guess, but whether sharks close their eyes during sleep depends on the species.` |
| `Are there any kind of fishes that close their eyes when they sleep?` | `Yes, draughtsboard sharks have been observed sleeping with their eyes closed. They’ve also been observed sleeping with them open, so eye closure isn’t consistent.` |

Focused Luna checks for stars, magnets, volcanoes, and caterpillars also used
plain explanations without navigation language or forced follow-ups. These are
writer observations; the complete revised Sol-judged register remains pending
to avoid paying for a full sweep during prompt iteration.
