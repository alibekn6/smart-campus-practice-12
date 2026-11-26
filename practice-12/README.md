# Practice #12: Compare code-based and low-code solutions

Anuarbek Alibek, 24B031648, AI-Driven Software Engineering, Thursday 14:00.

- **Report:** [`Practice12_Anuarbek_Alibek_24B031648.pdf`](Practice12_Anuarbek_Alibek_24B031648.pdf) (Markdown copy: [`report.md`](report.md))
- **Shared contract:** [`../docs/CONTRACT.md`](../docs/CONTRACT.md) and the common test inputs [`../docs/contract-tests.json`](../docs/contract-tests.json)
- **Code-based live demo (Bolt):** https://smart-campus-room-av-03pt.bolt.host/?view=contract&now=08:00
- **Low-code live demo (Appsmith, public):** https://app.appsmith.com/app/smart-campus-low-code-checker/page1-6b07fbf2a11da8c85e01aa0b?now=08:00
- **Low-code export:** [`lowcode/appsmith-export.json`](lowcode/appsmith-export.json) (import in Appsmith: *Create new → Import*), JS object [`lowcode/Checker.js`](lowcode/Checker.js)

| Folder | Content |
|---|---|
| `evidence/runs/` | Command outputs: tests, lint/typecheck/build, UI runs T1–T8 (JSONL), SCA/SAST/DAST, HTTP headers, time log |
| `evidence/ui/` | Screenshots of every test case: `code-*`/`live-*` (code-based), `low-*` (Appsmith), at 1280 px and 390 px |
| `evidence/lowcode/`, `evidence/bolt/` | Appsmith editor and sharing; Bolt terminal and publishing |
| `evidence/prompts/` | The comparison prompt and Bolt's answer |
| `scripts/` | The test and probe scripts (written for the local layout, where this app lives in `smart-campus/`) |

Result: both implementations pass 8/8 shared test cases; code-based 95/95 unit tests; recommendation: code-based.
