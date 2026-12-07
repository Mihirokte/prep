---
id: ops-feature-flags
chapter: ops-release
title: Feature flags: decoupling deploy from release
minutes: 4
---
A feature flag is a runtime switch that decides whether a piece of behaviour is active — without a redeploy. Its deepest value is **separating deployment from release**: you can ship code to production with the feature turned off, then turn it on for users when you (or product) choose. Deploy becomes a low-risk technical event; release becomes a business decision.

1. **Deploy code, flag off.** Ship it.
2. **In production, dark.** The flag is evaluated at runtime.
3. **Feature flag.** Turn it on, 1% to 100%, to release to users.
4. **Release to users.** If the feature misbehaves, flip the kill switch.
5. **Flip off, kill switch.** The feature is dark again in production (back to step 2).

What that unlocks:

- **Progressive rollout** — enable a feature for 1% → 10% → 100% of users, or for internal staff first, watching metrics as you widen.
- **A kill switch** — if a new feature misbehaves, flip it off in seconds instead of rushing an emergency rollback.
- **Trunk-based development** — merge incomplete work behind an off flag, avoiding long-lived branches and painful merges.

The discipline flags demand: they are **temporary debt**. Every flag is a branch in your code and a state to test. Remove a flag once its feature is fully rolled out and stable, or you accumulate a maze of dead conditionals and combinatorial test paths that nobody dares delete.

```check
Q: Engineering finishes building an experimental checkout flow, but product managers want to test it with 5% of users first and retain the ability to shut it off in seconds without redeploying. How should this be implemented?
* Deploy with the flag off, then enable it for a small percentage at runtime
- Keep the feature on a long-lived branch and merge once marketing sets the launch date
- Deploy the code directly to production and initiate an emergency container rollback if customers encounter bugs
- Hardcode the new payment gateway in the codebase and rely on scheduled redeployments to activate it
Why: Feature flags decouple deployment from release, enabling runtime progressive rollouts and providing an instant kill switch without redeploying. Relying on an emergency container rollback is tempting for safety, but rollbacks require redeployments and are slower and riskier under pressure.
```

```recall
Q: What is the core thing a feature flag decouples, and why does it matter?
A: It decouples deployment from release. Code can ship to production turned off, so deploy is a low-risk technical event while turning the feature on becomes a business decision made when ready.
Q: Why is a kill switch preferable to an emergency rollback?
A: Flipping a flag off disables the bad behavior in seconds without a redeploy, whereas an emergency rollback is slower and riskier under pressure.
Q: How do flags enable trunk-based development?
A: Incomplete work can be merged behind an off flag, so there are no long-lived branches and the painful merges they cause are avoided.
Q: Why are flags described as temporary debt?
A: Each flag is a branch in the code and extra state to test, multiplying combinatorial test paths. Left in after rollout they become dead conditionals nobody dares delete, so they must be removed once stable.
```
