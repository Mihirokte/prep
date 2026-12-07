# agents-b3

| lesson | checked | changed | removed |
|---|---|---|---|
| scratch-14-43-frame-the-task-before-code | 4 | 0 | 0 |
| scratch-14-44-plan-from-evidence | 4 | 0 | 0 |
| scratch-14-45-delegate-with-isolation | 4 | 0 | 0 |
| scratch-14-46-turn-feedback-into-system | 5 | 0 | 0 |
| scratch-14-47-outcomes-before-output | 4 | 0 | 0 |
| scratch-14-48-discover-the-real-workflow | 4 | 0 | 0 |
| scratch-14-49-map-assumptions-and-risk | 4 | 0 | 0 |
| scratch-14-50-choose-the-smallest-testable-slice | 4 | 1 | 0 |
| scratch-14-51-write-specifications-that-preserve-judgment | 5 | 0 | 0 |
| scratch-14-52-design-success-metrics | 4 | 0 | 0 |
| scratch-14-53-prototype-pilot-or-production | 4 | 1 | 0 |
| scratch-14-54-build-the-feedback-ratchet | 6 | 1 | 0 |
TOTALS checked=52 changed=3 removed=0

## Corrections
- scratch-14-50-choose-the-smallest-testable-slice: "Lenarduzzi and Taibi, MVP Explained -> arxiv.org/abs/1609.07592" (that arXiv id is an unrelated robotics paper on dexterous grasps) -> "https://doi.org/10.1109/SEAA.2016.56 (Euromicro SEAA 2016)". Source: https://api.crossref.org/works/10.1109/SEAA.2016.56 and https://arxiv.org/abs/1609.07592
- scratch-14-53-prototype-pilot-or-production: "Fagerholm et al., Building Blocks for Continuous Experimentation -> doi 10.1145/2601248.2601276" (that DOI is Salah, Paige and Cairns, an EASE 2014 review of agile/UCD integration) -> "doi 10.1145/2593812.2593816" (Fagerholm, Sanchez Guinea, Mäenpää, Münch, RCoSE 2014). Source: https://api.crossref.org/works/10.1145/2593812.2593816
- scratch-14-54-build-the-feedback-ratchet: same wrong Fagerholm DOI 10.1145/2601248.2601276 -> 10.1145/2593812.2593816. Source: https://api.crossref.org/works/10.1145/2593812.2593816

## Removed
- None.

## Left unverified or notes
- These lessons contain no prices, model names, versions, benchmark figures or attributed statistics. Numbers such as "eight of ten on-call engineers", "120 seconds", "0.9" and "0.75" are clearly hypothetical lab examples; the 120 / 0.9 thresholds and the risk formula (impact x uncertainty + irreversibility) match the upstream lab code at commit 3f9715c.
- All 12 "Source: AI Engineering from Scratch" links resolve at commit 3f9715c62a3bedcffb68a260f1a65ee2dd9cc10a (checked with the GitHub contents API), and each lesson's named `outputs/` file exists there. The lesson 44 claim of three waves (contract; docs + implementation; integration) matches the checked-in evidence-plan.json.
- The career-delivery-evidence.md template link in lesson 54 points at `main` and resolves today; it is not pinned to a commit. The internal link to scratch-17-27-finops-llms exists.
- Verified citations (metadata via Crossref or the paper itself): Nuseibeh and Easterbrook ICSE 2000 PDF; Basili, Caldiera and Rombach GQM PDF; Basili CS-TR-2956 (1992) on DRUM; SWE-agent arXiv 2405.15793 (abstract supports the "interface changes effectiveness" framing); Reflexion arXiv 2303.11366 ("not by updating weights" is in the abstract); Self-Refine arXiv 2303.17651; Smith Contract Net Protocol, IEEE TC 1980; Horvitz CHI 1999; Boehm spiral model, ACM SIGSOFT SEN 1986; Dardenne, van Lamsweerde and Fickas, Sci. Comput. Program. 1993; Gotel and Finkelstein ICRE 1994; Zave and Jackson TOSEM 1997.
- The build-content --check run showed no errors for these 12 lessons.
