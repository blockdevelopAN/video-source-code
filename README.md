# video-source-code

這份儲存庫存放 YouTube 頻道 [Block Develop](https://www.youtube.com/@blockdevelop6106) 影片中使用的原始碼、範例檔案與 AI 技能（Skills）設定。影片裡示範的提示詞、設定檔和專案，都會整理在這個儲存庫，方便觀眾對照練習。

## 內容

| 資料夾 | 說明 |
| --- | --- |
| `course/E03-ai-skills/` | AI Skills 課程範例：`meeting-notes` 技能示範如何把會議逐字稿整理成固定格式的會議紀錄，內含 `SKILL.md`、範例輸入與輸出截圖。 |

<!-- 教材目錄：開始（自動更新） -->

### active-recall-prompt

| 集數 | 內容 | 影片 |
| --- | --- | --- |
| [E01](active-recall-prompt/E01-ai-retrieval-coach/) | 主動提取：讓 AI 出題考你 | 還沒公開 |

### ai-agent-workflows

| 集數 | 內容 | 影片 |
| --- | --- | --- |
| [E01](ai-agent-workflows/E01-what-is-an-agent/) | AI agent 跟 ChatGPT 到底差在哪？ | [YouTube](https://www.youtube.com/watch?v=apPKiELHb2g) |
| [E02](ai-agent-workflows/E02-basic-ai-workflows/) | 三種最基本的 AI 工作流程 | [YouTube](https://www.youtube.com/watch?v=EFCbfVttEb8) |
| [E04](ai-agent-workflows/E04-code-ai-workflows/) | 貼上 YouTube 網址，做成顧問風格的中文簡報 | 還沒公開 |

### context-engineering

| 集數 | 內容 | 影片 |
| --- | --- | --- |
| [E02](context-engineering/E02-context-engineering-methods/) | Context Engineering 的四大核心方法 | [YouTube](https://www.youtube.com/watch?v=wFf7Fy_Hl4o) |
| [E03](context-engineering/E03-context-management/) | AGENTS.md 與進度筆記 | [YouTube](https://www.youtube.com/watch?v=IOArPwAGuT4) |
| [E04](context-engineering/E04-agents-md-guide/) | 精通 AGENTS.md | [YouTube](https://www.youtube.com/watch?v=zg0C7oFbNYQ) |

<!-- 教材目錄：結束 -->

## 使用方式

1. 將儲存庫 clone 到本機：

   ```bash
   git clone https://github.com/blockdevelopAN/video-source-code.git
   ```

2. 依照各資料夾內的說明檔使用對應的提示詞與技能。

3. 若技能放在 `.agents/skills/` 目錄下，支援該結構的 AI 工具會自動載入。

## 相關連結

- YouTube 頻道：<https://www.youtube.com/@blockdevelop6106>
- 問題或建議：歡迎在 YouTube 影片下方留言，或於 GitHub 開 Issue。
