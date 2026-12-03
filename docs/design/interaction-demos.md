# PARENO Interactive Showcase V0.10

© 2026 ArchIntera. Original official mark: [SVG](../../brand/pareno-app-icon.svg). These animations document a standalone, locally interactive **design prototype** based on six supplied interface references. They are actual browser captures of scripted interactions, not a recording of a released PARENO native app, ChatGPT interface, calibrated assessment, or real model response. No personal profile or original screenshot bytes are published. All examples and profile values are illustrative; no full dictionary is bundled in this showcase.

| Animation | Interaction captured |
| --- | --- |
| intelligent-correction.gif | Fixed correction and continuation of original task; no live model |
| adaptive-vocabulary.gif | Light, Adaptive, Intensive; same source text |
| cefr-reading.gif | A1–C2 fixed answer variants; not official scoring |
| word-wise-dictionary.gif | Actual ruby gloss, details, known/unfamiliar session feedback; no audio in GIF |
| assistance-density.gif | Interactive design-range chart; not a CEFR standard |
| language-profile.gif | Synthetic six-axis profile, domain examples, reading override |

Open [index.html](../../examples/interactive-showcase/index.html) locally after cloning/downloading the repository. GitHub renders GIF images but does not execute HTML files in a repository file view. Audio uses only an available local English system voice, is disabled in the details panel if unavailable, and is not verified by screenshots. The demo makes no network calls and stores feedback only in the session. Existing-source reading must not rewrite the original; CEFR answer variants demonstrate newly authored assistant responses.

## Reproduce

Use Python 3.12, Playwright 1.51.0, Pillow 11.1.0 and installed Chrome/Chromium with CJK fonts. Run:

```sh
pip install playwright==1.51.0 pillow==11.1.0
python scripts/capture-showcase.py
```

Set CHROME_BIN if necessary. The script runs six actual UI interactions, captures 1100 × 800 browser states, checks looping GIF frame count and size, and checks horizontal overflow at 390px. [Capture report](../../assets/demos/capture-report.json). This is not native app or physical device testing. Existing project code, releases and third-party license boundaries remain unchanged.
