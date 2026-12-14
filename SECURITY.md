# Security policy

## Scope

This repository publishes a static professional portfolio. It has no backend, authentication system, production database, payment flow, analytics service, or connection to employer systems. Interactive scenario records are synthetic. Some demonstrations keep their state for the open session, while connected BI and purchasing, maintenance and work workflows can retain journals in browser-local storage across visits. Those journals and user-initiated local exports remain under browser/user control. [Journal ownership and recovery](README.md#saved-journal-ownership-and-recovery)

Each route declares its own HTML content policy. Business Trends permits a same-origin worker. Aster Works blocks workers. Executive evidence reads its six registered session journal keys only after an explicit capture and validates each with its native workflow. Its downloadable report contains scoped evidence and source references. Journal recovery stays in the native applications.

The local preview is loopback-only and excludes developer tools, Git metadata, temporary files and private inputs. GitHub Pages serves the tracked repository root on the production branch and can expose developer files such as `README.md` and `tools/validate-site.mjs`. Treat all tracked files and public refs as public. Keep private source and recovery materials outside public Git.

Security reports are welcome for issues in the published portfolio or its delivery workflow, including:

- script or content injection;
- unsafe external navigation;
- unintended disclosure of private or proprietary information;
- exposed credentials or secrets;
- workflow or repository configuration that could alter the published site unexpectedly; and
- bypasses of the documented browser-side restrictions.

The synthetic demonstrations are not production control systems. Reports about fictional records, unavailable production integrations, or intentionally simulated state changes are outside this policy unless they expose a real security weakness in the published site.

## Reporting

Send a private message through the [LinkedIn profile](https://www.linkedin.com/in/david-f-20b2121b3/) and identify it as a portfolio security report. Include the affected URL, the observed behavior, reproduction steps, and potential impact. Do not include employer information, real credentials, or confidential production data.

Please avoid destructive testing, denial-of-service activity, automated traffic that could disrupt GitHub Pages, or attempts to access accounts or systems outside this repository.

No bug-bounty program, payment, response-time guarantee, or authorization to test third-party systems is offered. Good-faith reports will be reviewed and addressed in proportion to their demonstrated risk.

## Aster Works rendering dependency

The Aster Works scene loads one same-origin, version-pinned Three.js build when the default spatial workspace becomes visible or when a visitor explicitly activates 3D. Explicit Plan/Angled, cancellation and unsupported-GPU fallbacks remain available. The area uses the existing static CSP with no network connections, workers, external textures or runtime package installs. The build checks registry tarball integrity before extraction and compares the generated bundle and MIT notice byte for byte. Review dependency advisories and [the scoped verification record](tools/immersive/VALIDATION.md) before updating the pin.

## Future computational and graphics capabilities

The [engineering admission policy](tools/immersive-experience/ENGINEERING-DIRECTION.md) requires explicit evaluation of WebAssembly, Workers, SIMD, WebGPU, host headers, MIME/loading, CSP, dependency integrity, resource limits, cancellation and recovery before any such capability is adopted. Existing route policies are authoritative; no new permission, host capability, cross-origin isolation, remote service or security-policy relaxation is implied by this direction. Material security-policy changes require separate owner review and authorization. The engineering roadmap does not establish any deployed capability.

## Supported version

Only the version currently published from the repository's default branch is supported.
