---
id: scratch-18-25-echoleak-cves-for-ai
chapter: ai-ethics-safety-alignment
title: EchoLeak and the Emergence of CVEs for AI
minutes: 0
---
> CVE-2025-32711 "EchoLeak" (CVSS 9.3 from Microsoft; NVD's own score is 7.5) is described as the first real-world zero-click prompt injection exploit in a production LLM system (Microsoft 365 Copilot). Discovered by Aim Labs (Aim Security), reported privately to MSRC, fixed server-side in May 2025, and disclosed on 11 June 2025. Attack: attacker sends a crafted email to any employee; the victim's Copilot retrieves the email as RAG context during a routine query; hidden instructions execute; Copilot exfiltrates sensitive organizational data via a CSP-approved Microsoft domain. Bypassed XPIA prompt-injection classifiers and Copilot's link-redaction mechanisms. Aim Labs's term: "LLM Scope Violation" — external untrusted input manipulates the model to access and leak confidential data. Related: CamoLeak (CVSS 9.6 per its discoverer, Legit Security; GitHub Copilot Chat) abused GitHub's Camo image proxy; fixed by disabling image rendering in Copilot Chat. CVE-2025-53773: prompt-injection-driven local code execution in GitHub Copilot and Visual Studio (CVSS 7.8). NIST's adversarial ML taxonomy (AI 100-2 E2025) classifies direct and indirect prompt injection as attacks on generative AI; OWASP 2025 ranks prompt injection LLM01, the top LLM application risk.

**Prerequisites:** [Prompt injection and agent security](#/study/ai/ai-prompt-injection)

## Learning Objectives

- Describe the EchoLeak attack chain from email delivery to data exfiltration.
- Define "LLM Scope Violation" and explain why it is a new vulnerability class.
- Describe the three related vulnerabilities (EchoLeak, CamoLeak, Copilot RCE) and what each reveals about the production attack surface.
- State the state of AI vulnerability disclosure: responsible disclosure works, but severity scores for the same flaw can differ between scorers.

## The Problem

[Prompt injection and agent security](#/study/ai/ai-prompt-injection) describes indirect prompt injection as a concept. Lesson 25 describes the first production CVE of that class. The policy lesson: AI vulnerabilities are now ordinary security vulnerabilities — they get CVEs, they need disclosure, they follow CVSS scoring. The practice lesson: the threat model has been validated in production, not only in benchmarks.

## The Concept

### The EchoLeak attack chain

Steps:

1. **Attacker sends an email.** Any employee of the target organization. The instructions are phrased as if addressed to the human recipient, which helps evade the XPIA classifier.
2. **Victim does nothing.** The attack is zero-click. The victim does not have to open the email.
3. **Copilot retrieves the email.** During a routine Copilot query, RAG retrieval pulls the attacker's email into context.
4. **Hidden instructions execute.** The email tells Copilot to embed the most sensitive details from the user's context into a link or image URL, and not to mention the email in its answer.
5. **Data exfiltration via CSP-approved domain.** Reference-style Markdown links and images slip past Copilot's link redaction. The chat UI auto-fetches the image, and a Microsoft Teams preview endpoint on the CSP allowlist proxies the request, carrying the data, to the attacker's server.

Bypassed: XPIA prompt-injection classifiers. Copilot's link-redaction mechanisms. Content-Security-Policy (via an allowed Microsoft domain).

CVSS 9.3 (Microsoft as CNA). NVD's own assessment is 7.5, scoring scope as unchanged and integrity impact as none.

### Aim Labs' term: LLM Scope Violation

External untrusted input (the attacker's email) manipulates the model to access data from a privileged scope (the victim's mailbox) and leak it to the attacker. The formal analog is OS-level scope violation; the LLM-level version is a new class.

Aim Labs positions Scope Violation as a framework for reasoning about this CVE and successors:
- Untrusted input enters via a retrieval surface.
- Model action accesses privileged scope.
- Output crosses the trust boundary (user or network-facing).

All three must be prevented independently; fixing one does not secure the others.

### CamoLeak (CVSS 9.6, GitHub Copilot Chat)

Found by Omer Mayraz of Legit Security in June 2025, reported via HackerOne, published 30 September 2025. A hidden comment in a pull request description injected instructions into the Copilot Chat context of any user who viewed the PR. The injected prompt read the victim's private repositories and encoded the data into a sequence of pre-signed GitHub Camo image-proxy URLs, so loading the images leaked the data through GitHub's own allowed domain. GitHub's fix: disable image rendering entirely in Copilot Chat. The cost is usability; the alternative was an attack surface that could not be bounded.

The CVSS 9.6 score is Legit Security's own assessment; the disclosure does not list a CVE identifier.

### CVE-2025-53773 (GitHub Copilot RCE)

Command injection in GitHub Copilot and Visual Studio that lets an unauthorized attacker execute code locally (CVSS 7.8, published 12 August 2025, fixed in Visual Studio 2022 17.14.12). The public write-up by Johann Rehberger (Embrace The Red) shows prompt injection making the agent edit its own settings to auto-approve tool calls, then run commands. The point: an injected instruction can turn an agent's own configuration into the exploit path.

### Severity calibration

Scores for AI vulnerabilities vary with who does the scoring. For EchoLeak, Microsoft's CNA score is 9.3 (scope changed, integrity low) while NVD scores the same CVE 7.5 (scope unchanged, no integrity impact). CamoLeak's 9.6 comes from the researcher, with no vendor CVE record. The lesson: AI-specific vulnerabilities are hard to rate without a demonstrated exploit chain; defenders should ask for full proof-of-concept and read the CVSS vector, not just the number.

### NIST and OWASP positions

- NIST AI 100-2 E2025 (March 2025), "Adversarial Machine Learning: A Taxonomy and Terminology of Attacks and Mitigations": classifies direct and indirect prompt injection among attacks on generative AI.
- OWASP LLM Top 10 2025: prompt injection is LLM01 (the #1 application-layer threat).

### Where this fits in the Ethics, Safety & Alignment chapter

[Prompt injection and agent security](#/study/ai/ai-prompt-injection) is the attack class in the abstract. Lesson 25 is the concrete CVE layer. [Regulatory Frameworks: EU, US, UK, Korea](#/study/ai/scratch-18-24-regulatory-frameworks-eu-us-uk-korea) is the regulatory framework that governs disclosure obligations. Lessons 26-27 cover documentation and data governance.

## Use It

`code/main.py` reconstructs the EchoLeak attack trace as a state-transition log. You can observe the email entering context, the instruction execution, and the exfiltration URL construction. A simple defense (scope separation: block tool calls triggered by untrusted content) prevents the exfiltration.

## Ship It

This lesson produces `outputs/skill-cve-review.md`. Given a production AI deployment, it enumerates the Scope Violation surfaces, checks whether each violates the three-independent-boundaries rule, and recommends controls.

Source: [AI Engineering from Scratch, phase 18, 25-echoleak-cves-for-ai](https://github.com/rohitg00/ai-engineering-from-scratch/tree/3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a/phases/18-ethics-safety-alignment/25-echoleak-cves-for-ai), with its code and notebook. MIT licence, (c) Rohit Ghumare and contributors.

## Check yourself

```recall
Q: Which best describes EchoLeak (CVE-2025-32711)?
A: A zero-click AI command-injection flaw in Microsoft 365 Copilot (CVE-2025-32711, CVSS 9.3) causing unauthorized network information disclosure, with exfiltration via a CSP allowlisted/trusted Microsoft domain.
Q: What makes EchoLeak 'zero-click'?
A: The victim does not have to open the email; Copilot retrieves it as RAG context during routine queries and the injected instructions execute.
Q: Aim Labs frames EchoLeak as 'LLM Scope Violation'. What three boundaries must each be controlled independently?
A: Retrieval, scope, output.
Q: How did GitHub fix CamoLeak (CVSS 9.6, GitHub Copilot Chat)?
A: Disabled image rendering entirely in Copilot Chat (cost: usability) because the alternative attack surface could not be bounded.
Q: What pattern in severity calibration does the EchoLeak record show?
A: Scorers disagree: Microsoft rates CVE-2025-32711 at 9.3 while NVD rates it 7.5, because they score scope and integrity impact differently. Defenders should read the CVSS vector and push for full proof-of-concept for AI-specific vulnerabilities.
Q: Where do NIST and OWASP place prompt injection as of 2025?
A: NIST AI 100-2 E2025 classifies direct and indirect prompt injection as attacks on generative AI; OWASP 2025 ranks it LLM01 (top application-layer threat).
```

===DEEPER===
## Exercises

1. Run `code/main.py`. Report the exfiltrated data with and without the scope-separation defense.

2. The EchoLeak attack bypasses CSP because it exfiltrates via a Microsoft-signed URL. Design a deployment that narrows the set of allowed exfiltration destinations and measure the legitimate-use false-positive rate.

3. Aim Labs' Scope Violation framework has three boundaries: retrieval, scope, output. Construct a fourth CVE-class attack that exploits a different boundary combination.

4. GitHub's CamoLeak fix disabled image rendering entirely. Propose a partial fix that preserves image rendering for trusted sources only. Identify the authentication assumption it requires.

5. Responsible disclosure for AI vulnerabilities is evolving. Sketch a disclosure protocol that includes AI-specific evidence (reproducibility, model-version scoping, prompt-injection resistance).

## Key Terms

| Term | What people say | What it actually means |
|------|-----------------|------------------------|
| EchoLeak | "the M365 Copilot CVE" | CVE-2025-32711, CVSS 9.3 (Microsoft) / 7.5 (NVD), zero-click prompt injection |
| LLM Scope Violation | "the new class" | Untrusted input triggers privileged-scope access + exfiltration |
| CamoLeak | "the GitHub Copilot Chat flaw" | CVSS 9.6 (researcher score) via Camo image proxy; image rendering disabled in fix |
| Zero-click | "no user action" | Attack fires during routine agent operation |
| XPIA | "the Microsoft PI filter" | Cross Prompt Injection Attempt classifier; bypassed by EchoLeak |
| OWASP LLM01 | "the top LLM threat" | Prompt injection; OWASP's 2025 ranking |
| Three-boundary model | "Aim Labs framework" | Retrieval, scope, output — each must be independently controlled |

## Further Reading

- [Aim Labs — EchoLeak writeup (June 2025)](https://www.aim.security/lp/aim-labs-echoleak-blogpost) — the CVE disclosure
- [Reddy & Gujral — EchoLeak: The First Real-World Zero-Click Prompt Injection Exploit in a Production LLM System (arXiv:2509.10540, AAAI Fall Symposium 2025)](https://arxiv.org/abs/2509.10540) — case study of the attack chain and Scope Violation framing
- [Microsoft MSRC CVE-2025-32711](https://msrc.microsoft.com/update-guide/vulnerability/CVE-2025-32711) — CVE record
- [NVD — CVE-2025-32711](https://nvd.nist.gov/vuln/detail/CVE-2025-32711) — NVD and CNA CVSS scores
- [Legit Security — CamoLeak (September 2025)](https://www.legitsecurity.com/blog/camoleak-critical-github-copilot-vulnerability-leaks-private-source-code) — Copilot Chat disclosure
- [NVD — CVE-2025-53773](https://nvd.nist.gov/vuln/detail/CVE-2025-53773) — Copilot and Visual Studio command injection
- [OWASP — LLM Top 10 (2025)](https://genai.owasp.org/llm-top-10/) — LLM01 prompt injection
