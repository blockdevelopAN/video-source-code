# AGENTS.md 與進度筆記：教材

讓 Agent 每次打開你的工作資料夾，都知道規矩，也接得上進度。

| 要做什麼 | prompt | 實際跑的結果 |
| --- | --- | --- |
| 請 Agent 讀完資料夾，建立 AGENTS.md 和進度筆記 | [01 建立兩個檔案](prompts/01-create-two-files.md) | [結果](results/01-create-two-files.md) |
| 請 Agent 拿資料夾裡的檔案，逐條查證進度筆記 | [02 查證進度筆記](prompts/02-check-notes.md) | [結果](results/02-check-notes.md) |

照這個順序做：

1. 先把工作資料夾複製一份，用複製的那一份練習。
2. 用 Claude Code 或 Codex 打開這個資料夾，貼上 01，把「我的規矩」換成你自己的。
3. 自己讀過兩個檔案，刪掉多的、改掉錯的。
4. 開新的對話，說「繼續準備」，看它接不接得上。
5. 階段做完，或決定有改的時候，貼上 02，再決定哪幾條要改。

檔名：Codex 讀 `AGENTS.md`。Claude Code 讀 `CLAUDE.md`，資料夾裡沒有 `CLAUDE.md` 時，新版也會讀 `AGENTS.md`。這集沒有程式。
