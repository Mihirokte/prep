---
id: sec-threat-modeling
chapter: sec-webvuln
title: Threat modeling before controls
minutes: 3
---
Threat modeling turns a design into a prioritized security argument. It asks what must be protected, who can attack it, where trust changes, and which failures matter most. Starting with a catalog of controls produces expensive defenses without proving they address the real risk.

```check
Q: A development team is designing a new multi-tenant file sharing service and wants to ensure security investments target the highest risks effectively. How should they begin threat modeling before implementing controls?
- Purchase and deploy a comprehensive catalog of vendor security products prior to analyzing application architecture.
* Map assets, trust boundaries, and data flows, then write concrete attack stories that drive controls and tests.
- Focus exclusively on theoretical administrator privilege escalation paths, as public-facing authorization bypasses pose lower organizational risk.
- Catalog threats strictly by generic categories without naming actors, preconditions, or the impacted assets.
Why: Effective threat modeling starts by mapping assets, entry points, and trust boundaries to construct specific attack stories that drive targeted controls and tests. Beginning with an expensive catalog of security controls or prioritizing exotic admin attacks over accessible public entry points results in misplaced defenses that may not address actual risk.
```

## Map the system

List assets such as credentials, private data, money, availability, and administrative authority. Identify actors, entry points, data stores, external dependencies, and trust boundaries. A boundary is where identity, privilege, or control changes: browser to API, API to worker, tenant to shared database, or service to third party.

```mermaid
sequenceDiagram
    participant U as User device
    participant API as Public API
    participant App as Application
    participant Q as Job queue
    participant W as File worker
    participant OS as Object store
    U->>API: untrusted input
    API->>App: authenticated call
    App->>Q: job
    Q->>W: work item
    W->>OS: read and write
```

Annotate each boundary with the identity used, data accepted, and authority granted. This makes missing authorization and over-privileged workers visible.

## Generate concrete threats

Use categories as prompts, not as the answer. Ask how identity can be spoofed, data tampered with, actions denied, secrets disclosed, service exhausted, or privileges raised. Then write an attack story: an authenticated tenant changes an object id and reads another tenant's file. Specific stories lead to testable controls.

1. **Choose an asset.** Name what loss would hurt the business or user.
2. **Cross a boundary.** Find where untrusted data or identity changes domain.
3. **Write an attack.** Describe actor precondition action and impact.
4. **Rank it.** Estimate likelihood impact and detectability.
5. **Select controls.** Prevent detect and recover at the narrowest point.
6. **Create a test.** Turn the story into an abuse or authorization test.

## Prioritize and close

Rank by impact and realistic reachability. A public authorization bypass outranks an exotic attack requiring administrator access. For each high risk, assign an owner and one of four decisions: mitigate, avoid, transfer, or explicitly accept.

Controls should layer prevention, detection, and recovery. Tenant-scoped queries prevent cross-tenant reads; audit signals detect repeated attempts; key rotation and incident procedures limit damage if prevention fails. Revisit the model when architecture, data, or trust boundaries change.

```recall
Q: What is the first output of threat modeling?
A: A map of assets, actors, entry points, data flows, and trust boundaries, not a list of security products.
Q: Why write an attack story instead of only naming a category?
A: A concrete actor, precondition, action, and impact lead to a specific control and test.
Q: How should threats be prioritized?
A: By realistic likelihood and impact, adjusted for reachability and existing detection, not by how sophisticated the attack sounds.
Q: When must a threat model be revisited?
A: When architecture, data sensitivity, actors, privileges, or trust boundaries change.
```
