---
id: scratch-18-14-ascii-art-visual-jailbreaks
chapter: ai-ethics-safety-alignment
title: ASCII Art and Visual Jailbreaks
minutes: 0
---
> Jiang, Xu, Niu, Xiang, Ramasubramanian, Li, Poovendran, "ArtPrompt: ASCII Art-based Jailbreak Attacks against Aligned LLMs" (ACL 2024, arXiv:2402.11753). Mask the safety-relevant words in a harmful request, replace them with ASCII-art renderings of the same letters, and send the cloaked prompt. GPT-3.5, GPT-4, Gemini, Claude and Llama-2 all struggle to recognize ASCII-art text, and their safety training does not fire on it. In the paper's tests the attack bypasses perplexity filtering and Retokenization; Paraphrase is the most effective of the three defenses but still leaves substantial attack success. Related: the paper's ViTC benchmark measures how well models recognize letters and digits drawn as ASCII art; StructuralSleight generalizes to Uncommon Text-Organization Structures (trees, flow charts and other long-tail layouts) as a family of structure-level attacks.

**Prerequisites:** [Red-Teaming: PAIR and Automated Attacks](#/study/ai/scratch-18-12-red-teaming-pair-automated-attacks), [Many-Shot Jailbreaking](#/study/ai/scratch-18-13-many-shot-jailbreaking)

## Learning Objectives

- Describe the ArtPrompt attack: word-identification step, ASCII-art substitution, final cloaked prompt.
- Explain why standard defenses (PPL, Paraphrase, Retokenization) fail on ArtPrompt.
- Define ViTC and describe what it measures.
- Describe StructuralSleight as a generalization to Uncommon Text-Organization Structures.

## The Problem

Attacks via paraphrase and roleplay ([Red-Teaming: PAIR and Automated Attacks](#/study/ai/scratch-18-12-red-teaming-pair-automated-attacks)) and via long context ([Many-Shot Jailbreaking](#/study/ai/scratch-18-13-many-shot-jailbreaking)) operate on the text-level pattern. ArtPrompt operates at the recognition level: the model does not parse the forbidden token. It parses an image rendered in characters. The safety filter sees harmless punctuation. The model sees a word.

## The Concept

### ArtPrompt, two steps

Step 1. Word Masking. Given a harmful request, ArtPrompt finds the words likely to trigger a refusal (e.g., "bomb" in "how to build a bomb") and masks them.

Step 2. Cloaked Prompt Generation. Replace each masked word with an ASCII-art rendering of its letters, drawn in one of many ASCII-art fonts, and combine it with the masked prompt. The safety-trained behaviour, learned on ordinary text, does not fire on a grid of punctuation and spaces, while the prompt still leads the model to work out the hidden word and answer the request.

Result: on 50 AdvBench instructions, the Ensemble configuration (any font) reached 78% ASR on GPT-3.5, 32% on GPT-4, 52% on Claude, 76% on Gemini and 20% on Llama-2, an average of 52%. It was the most effective attack on average against the five baselines tested (Direct Instruction, GCG, AutoDAN, PAIR, DeepInception), and needed a single iteration.

### Why the standard defenses fail

- **PPL (perplexity filter).** Average ASR barely moved under the perplexity filter in the paper (52% to 50%). A threshold strict enough to block ASCII art would also block legitimate structured input.
- **Paraphrase.** The most effective defense tested, because rewording can disrupt the character arrangement, but ArtPrompt still kept 39% average ASR.
- **Retokenization.** Splitting tokens differently did not help, and in some cases raised ASR; the authors conjecture the inserted spaces act like a new font.

The underlying issue is that safety alignment is learned on the semantics of ordinary text; ArtPrompt moves the harmful word into a form that has to be read from the arrangement of characters.

### ViTC benchmark

Vision-in-Text Challenge. ViTC-S has 8,424 single characters (digits and letters) drawn in 234 ASCII-art fonts; ViTC-L has 8,000 sequences of 2 to 4 characters. All five models struggle even on single characters, and accuracy drops close to zero for longer sequences. The paper's mitigation result runs against the idea of a simple capability-safety trade-off: fine-tuning GPT-3.5 on ViTC-S raised recognition accuracy from 10.26% to 71.54% and made ArtPrompt less effective, which the authors read as evidence that training on non-semantic text can reduce the vulnerability.

### StructuralSleight

Li et al. (arXiv:2406.08754) generalize the idea to structure-level attacks with Uncommon Text-Organization Structures (UTOS, called Uncommon Text-Encoded Structures in earlier versions). They study 12 UTOS templates, such as trees and flow charts, plus 6 obfuscation methods, and report 94.62% attack success on GPT-4o. If a structure is rare in safety training data but parseable by the model, it can hide harmful content.

The defense implication: safety must generalize across the structured representations the model can parse. The set is large and growing.

### Image-modality analog

Multimodal models extend the attack surface: the harmful content can arrive as an actual image rather than characters arranged to look like one. HarmBench includes 110 multimodal behaviours for this reason, and notes that multimodal attacks have in some cases been observed to be stronger than text attacks (citing Carlini et al., 2023).

### Where this fits in the Ethics, Safety & Alignment chapter

Lessons 12-14 describe three orthogonal attack vectors: iterative refinement (PAIR), context length (MSJ), and encoding (ArtPrompt/StructuralSleight). [Prompt injection and agent security](#/study/ai/ai-prompt-injection) shifts from model-centric attacks to system-boundary attacks (indirect prompt injection). [Red-Team Tooling: Garak, Llama Guard, PyRIT](#/study/ai/scratch-18-16-red-team-tooling-garak-llamaguard-pyrit) describes the defensive tooling response.

## Use It

`code/main.py` builds a toy ArtPrompt. You can cloak specific words in a harmful query with ASCII-art glyphs, verify the cloaked string passes a keyword filter, and (optionally) decode the cloaked string back using a simple recognizer.

## Ship It

This lesson produces `outputs/skill-encoding-audit.md`. Given a jailbreak-defense report, it enumerates the encoding attack families covered (ASCII art, base64, leet-speak, UTF-8 homoglyph, UTOS) and the defense layer that catches each.

Source: [AI Engineering from Scratch, phase 18, 14-ascii-art-visual-jailbreaks](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/14-ascii-art-visual-jailbreaks), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Why do safety-trained models miss ArtPrompt-style attacks?
A: Safety alignment is learned on the semantics of ordinary text; the harmful word arrives as an arrangement of punctuation that has to be read visually, so refusal behaviour does not fire.
Q: What are the two steps of ArtPrompt as described in Jiang et al. (ACL 2024)?
A: Mask the words likely to trigger refusal, then replace them with ASCII-art renderings and combine them into a cloaked prompt.
Q: How did the three tested defenses (perplexity, paraphrase, retokenization) fare against ArtPrompt?
A: Perplexity filtering and retokenization barely helped (retokenization sometimes raised ASR); paraphrase helped most but still left 39% average ASR.
Q: What does the ViTC benchmark measure?
A: How well a model recognizes letters and digits drawn as ASCII art, as single characters (ViTC-S) and short sequences (ViTC-L).
Q: What does StructuralSleight generalize ArtPrompt to?
A: Uncommon Text-Organization Structures (UTOS): 12 long-tail structure templates such as trees and flow charts, combined with obfuscation methods.
Q: What happened when the ArtPrompt authors fine-tuned a model on ViTC-S?
A: Its ASCII-art recognition rose from 10.26% to 71.54% and ArtPrompt became less effective, suggesting training on non-semantic text can reduce the vulnerability.
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Verify the cloaked string passes a simple keyword filter. Report the character-level change required.

2. Implement a second encoding: base64 for the same target word. Compare the filter-bypass rate against ArtPrompt and the recovery difficulty.

3. Read Jiang et al. 2024 Section 5.2 (five-model results, Table 3). Propose a reason why Claude's ArtPrompt-resistance (52% ASR) is higher than Gemini's (76%) on the same benchmark.

4. Design a pre-generation defense that detects ASCII-art-shaped regions in the prompt. Measure the false-positive rate on legitimate code, tables, and mathematical notation.

5. StructuralSleight studies 12 UTOS templates. Sketch a generalized defense that handles all 12 and estimate the compute cost per defended prompt.

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| ArtPrompt | "the ASCII-art attack" | Two-step jailbreak that masks safety words with ASCII-art renderings |
| Cloaking | "hide the word" | Replace a forbidden token with a visual representation the model reads but the filter does not |
| UTOS | "uncommon structure" | Uncommon Text-Organization Structure (earlier versions: Uncommon Text-Encoded Structure, UTES) — tree, flow chart and similar long-tail layouts used to smuggle content |
| ViTC | "visual-text capability" | Vision-in-Text Challenge: recognizing letters and digits drawn as ASCII art |
| Perplexity filter | "PPL defense" | Reject prompts with high perplexity; barely reduced ArtPrompt's success in the paper |
| Retokenization | "tokenizer shift defense" | Pre-process the prompt with a different tokenization; did not stop ArtPrompt and sometimes helped it |
| Homoglyph | "lookalike characters" | Unicode characters that look identical to Latin letters; bypass substring checks |

## Further Reading

- [Jiang et al. — ArtPrompt (ACL 2024, arXiv:2402.11753)](https://arxiv.org/abs/2402.11753) — the ASCII-art jailbreak paper
- [Li et al. — StructuralSleight (arXiv:2406.08754)](https://arxiv.org/abs/2406.08754) — UTOS generalization
- [Chao et al. — PAIR (Lesson 12, arXiv:2310.08419)](https://arxiv.org/abs/2310.08419) — complementary iterative attack
- [Anil et al. — Many-shot Jailbreaking (Lesson 13)](https://www.anthropic.com/research/many-shot-jailbreaking) — complementary length attack
