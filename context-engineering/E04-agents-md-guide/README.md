# 精通 AGENTS.md：教材

讓 AGENTS.md 短而且有用，讓 Agent 更快找到對的檔案。

| 要做什麼 | prompt | 實際跑的結果 |
| --- | --- | --- |
| 請 Agent 提資料夾整理方案 | [01 整理資料夾](prompts/01-tidy-folder.md) | [結果](results/01-tidy-folder.md) |
| 請 Agent 逐條健檢 AGENTS.md | [02 健檢 AGENTS.md](prompts/02-audit-agents-md.md) | [結果](results/02-audit-agents-md.md) |
| 測自己的資料夾好不好找 | [03 測試問題](prompts/03-folder-question.md) | [結果](results/03-folder-question.md) |
| 用 Claude Code 內建的健檢 | 在資料夾裡輸入 `/doctor prompt-audit` | [結果](results/04-doctor-prompt-audit.md) |
| 看「含稅」那條規矩有沒有差，搬進 docs 還讀不讀得到 | [05 寫報價信](prompts/05-quote-letter.md) | [結果](results/05-quote-letter.md) |

## 練習資料夾

影片用的案例，內容都是虛構的：你在一間賣辦公家具的公司，負責幫客戶報價。

- [健檢前](practice/健檢前/辦公家具報價/AGENTS.md)：愈補愈長的 AGENTS.md，10 條。
- [健檢後](practice/健檢後/辦公家具報價/AGENTS.md)：精簡版 AGENTS.md，只有 4 條，詳細的規矩放在 [報價規則](practice/健檢後/辦公家具報價/docs/報價規則.md) 和 [寫作規則](practice/健檢後/辦公家具報價/docs/寫作規則.md)。健檢找到的矛盾也改好了：報價有效期限統一成 14 天，報價信換成現在的含稅價。原本寄報價單前的 5 個檢查步驟，適合另外做成 Skill。

怎麼用：

1. 把「健檢前」裡的「辦公家具報價」複製到桌面。放在別的專案裡面跑，上層專案的規矩會一起被讀進去。
2. 用 Claude Code 打開桌面上的那一份，輸入 `/doctor prompt-audit`（需要 2.1.283 以上），或貼上 02 的 prompt。用 Codex 就貼 02。
3. 看完建議，再跟「健檢後」比一比。

## 用在自己的工作

1. 先把工作資料夾複製一份，用複製的那一份練習。
2. 用 Claude Code 或 Codex 打開它，貼上 01。看過方案、回答它分不出的地方，同意了再請它搬。
3. 打開 AGENTS.md，每一條問三個問題：它自己找得到、而且會去找嗎？大部分工作用得到嗎？幾個月後還成立嗎？
4. 貼上 02，跟自己的判斷比一比，再決定改哪幾條。
5. 開新的對話，問一個你知道答案的問題，看它找不找得對。

這集沒有程式。
