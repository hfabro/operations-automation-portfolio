# Dual-cut portfolio film staging

This staged candidate integrates the two privately delivered and owner-reviewed Codex exports. Home autoplays only the 46.5-second Living Plant cut. The full 98.25-second film is a normal, same-origin media link: it is not a source, preload, or script dependency of Home. The poster and an accessible film overview retain the story without motion. Home's career proof block remains the only career proof block and comes before the separate film section. The blue launch still opens the full 06:00 shift. Enterprise's existing gameplay reel and the earlier fallback cut remain unchanged.

| Exact reviewed export | Public candidate path | SHA-256 | Size |
|---|---|---|---:|
| Living-Plant-Home.mp4 | assets/showcase/portfolio-film-home.mp4 | 3ddfccd4ec15e7a809e051e242fa6c40a98219187784849b3f63a968b27f3ccf | 2,791,069 |
| David-H-Fabro-Portfolio.mp4 | assets/showcase/portfolio-introduction.mp4 | 690dcce48ab502900be79ff61dad35ffbb47265c011d5d56548025418114445e | 20,195,460 |
| Living-Plant-Poster.webp | assets/showcase/portfolio-home-poster.webp | 437554a7156aea493628b386dff285f3a3055b0aff83e262af4b30ae5930874e | 106,058 |

Both are H.264 at 60 fps with no audio. The three assets retain the approved bytes. The creative brief and reusable prior reel stay in Git. The film describes professional work separately from simulated records; the game demonstrates real operating constraints, not a live employer integration. The filmed shift journal records 24 accepted and zero shipped.

Build locally with the new `--portfolio-film-staging` mode and use the pinned previous `--portfolio-editorial-staging` package as production rollback. The prior 401-file reel remains independently reproducible. No release profile is activated; no settings, production deployments, hosted runs or public media publications were created by this staging work.

The previous reel is intentionally absent from the new staged visitor set; its bytes and rendering source remain in fallback commit 526ba3dc539004ea76c79666d94a808751b99bf5. Chrome passed the full positioning suite at 320, 390, 720, 768 and 1440 px with no-script checks. Home autoplay made no full-film request. A keyboard activation of the full-film link at 390 px returned video/mp4.
