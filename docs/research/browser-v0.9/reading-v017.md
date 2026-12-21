# V0.17 installed reading validation

Revision 902352bd18e4e74a3c753521d03500a6b1722a28 passed [HUD QA](https://github.com/Jorgut/pareno/actions/runs/50822126904) and [WXT package smoke](https://github.com/Jorgut/pareno/actions/runs/50822129495).

Both installed builds processed a controlled English article of 360 paragraphs and 42,766 characters with annotations. Toolbar position stayed within one CSS pixel at 25%, 50% and 95% scroll. Pausing restored full article text equality. This checks the whole text after pause and presence of hints near the beginning. Coverage at the end was not measured.

Replacing the article without manual rescan yielded ja/JLPT, ko/TOPIK, ru/TORFL and es/CEFR-DELE in sequence. Observed changes took 307–312 ms including 100 ms polling. These passages carried lang attributes. Framework routing does not validate word difficulty.

A separate untagged replay used prose extracted at run time from MDN translated-content, HTML anchor element reference, in a local article. Both logs show ja 2044 characters (script), ko 1925 (Chrome i18n), ru 1658 (Cyrillic cues), es 4000 (Chrome i18n). All four matched and text remained unchanged. The public sample check is observational. Review reading-v017.json for skips and mismatches on future runs. Upstream main changes over time. No remote markup or scripts were injected. No publication or host grants changed.

Still open are live site layout, physical macOS performance, independent proficiency validation and full dictionary audits.
