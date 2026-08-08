# Curiosity warmth — human-reviewed regression gate

Date: 2026-08-08

This review reopens Phase 3b after the transcript-repair implementation passed
its model-backed register but felt worse in a real conversation. It records the
human quality failure before the follow-up prompt change.

## Observed conversation

| Speaker input | Delivered response | Human-reviewed failure |
| --- | --- | --- |
| `The fish claws their eyes when they sleep.` | `Most fish do not have eyelids, so they cannot close or claw their eyes when they sleep.` | Repeats the transcription error, opens as a correction, and gives no inviting next direction. |
| `What fish have eyelids?` | `Some sharks have eyelids, including a clear protective membrane that covers their eyes.` | Bare factual sentence; no specific acknowledgment, vivid bridge, or next-turn scaffold. |
| `So shock close their eyes when they sleep.` | `Most sharks do not close their eyes when they sleep, though some have protective eyelids.` | Repairs the intended subject but remains clipped and does not help the speaker continue. |
| `Are there any kind of fishes that close their eyes when they sleep?` | `Most fish do not close their eyes when they sleep, but some sharks can cover their eyes with protective eyelids.` | Repeats the distinction without naming a concrete direction the child could explore next. |

## Root cause

The production reply prompt optimized the shark regression for the smallest
stable factual answer. Its broad-group route required exactly one sentence and
its quality rules allowed questions only for stuckness, topic choice, or genuine
clarification. Meanwhile, the register's `encouraging-tone` criterion explicitly
allowed clear factual wording to count as warmth and required no invitation.
The generated responses therefore satisfied the written contract while failing
the product's conversational purpose.

## Accepted contract

For ordinary curiosity, the reply still begins with substance and avoids stock
praise. It also shows observable warmth and ends with one specific, on-topic
question or invitation that makes the next turn easy. The invitation names a
real branch of the topic; a generic request to keep talking, a quiz, or praise
used only to prolong the exchange fails.

The live register cannot be run in the current sandbox because network policy
blocks sending its synthetic transcripts to Vercel AI Gateway. This document is
human evidence, not a claimed model-backed red run; the live result remains an
external verification gate.
