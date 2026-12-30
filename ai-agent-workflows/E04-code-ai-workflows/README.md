# 貼上 YouTube 網址，做成顧問風格的中文簡報：教材

給它一支有字幕的 YouTube 影片網址，任何語言都可以，大約 3 分鐘後，你會拿到 5 到 7 頁的中文簡報圖，和一份可以修改的文字版。

照下面的第 1 到第 4 步做，就能在自己的電腦上跑出第一份。不用會寫程式。不想自己一步一步裝，也可以[請 coding agent 幫你裝](#請-coding-agent-幫你裝)。

## 請 coding agent 幫你裝

把下載的 zip 交給你的 coding agent（例如 Claude Code 或 Codex），貼上這段話：

```text
我下載了 video-to-slides.zip（沒有特別說的話，在我的「下載項目」資料夾）。
它可以把有字幕的 YouTube 影片做成中文簡報。

請先解壓縮，讀裡面的 README，然後：
1. 用白話告訴我它會做什麼、需要哪些工具和帳號、會用掉什麼額度。
2. 建議它怎麼用在我身上最好，並問我幾個問題，弄清楚我想拿它做什麼。
3. 等我回答完、同意了，才開始安裝。

安裝時：
- 要登入或輸入密碼的步驟，告訴我怎麼做，讓我自己來。
- 裝好後，跑 README 裡「沒有人講話的動畫」那個測試。
- 不要幫我跑做簡報的指令。把指令給我，我自己在終端機跑，程式停下來問數字時由我回答。
```

## 要準備什麼

- 一台 Apple 晶片（M1 以後）的 Mac。Windows 沒有測試過，程式可能會找不到 `codex`
- 一個 ChatGPT 付費帳號。Codex 官方說明列的方案是 Plus、Pro、Business、Edu 和 Enterprise
- 不用申請 API key，畫圖也是 Codex 內建的功能

用的是你自己帳號的 Codex 額度，畫圖用得最多，跑一次大約畫 5 到 7 張。

## 第 1 步：下載程式

1. 下載 [video-to-slides.zip](video-to-slides.zip)：點進去後，按右上角的下載按鈕。
2. 解壓縮，打開裡面有 `README.md`、`package.json` 和 `code` 的那個資料夾。

## 第 2 步：安裝三個工具

打開「終端機」（按 `Command + 空白鍵`，輸入 `終端機` 或 `Terminal`）。下面的指令一次貼一行，貼上後按 Enter。

1. 到 [nodejs.org](https://nodejs.org) 下載安裝 Node.js。裝好後確認版本是 22 以上：

   ```bash
   node --version
   ```

2. 安裝抓字幕的 yt-dlp。它要用 Homebrew 來裝，先看電腦裡有沒有：

   ```bash
   brew --version
   ```

   出現版本號碼，就直接做這一步最後的 `brew install yt-dlp`。出現 `command not found` 的話，貼上 [brew.sh](https://brew.sh) 首頁的安裝指令，照畫面提示做到完成：

   ```bash
   /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
   ```

   裝完再執行這兩行，終端機才找得到 `brew`：

   ```bash
   echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile
   eval "$(/opt/homebrew/bin/brew shellenv)"
   ```

   再輸入一次 `brew --version`，看到版本號碼後，安裝 yt-dlp：

   ```bash
   brew install yt-dlp
   ```

3. 安裝呼叫 AI 的 Codex：

   ```bash
   npm install -g @openai/codex
   ```

   出現 `EACCES`（權限不足）的話，改用 `sudo npm install -g @openai/codex`，照提示輸入你的電腦密碼。

4. 登入 Codex。會打開瀏覽器，用你的 ChatGPT 帳號登入：

   ```bash
   codex login
   ```

## 第 3 步：確認裝好了

1. 在終端機輸入 `cd `（後面有一個空格，先不要按 Enter），把剛剛那個資料夾拖進終端機視窗，再按 Enter。之後的指令都在這裡執行。關掉終端機再打開時，要重做這一步。

2. 確認登入成功，要看到 `Logged in`：

   ```bash
   codex login status
   ```

3. 跑一支沒有人講話的動畫：

   ```bash
   npm run v4:silent
   ```

   看到「流程停止：逐字稿只有 9 個字」就是成功。程式會在呼叫 AI 之前停下來，不會用到額度。

不用安裝其他套件，所以不用跑 `npm install`。

## 第 4 步：跑出第一份簡報

```bash
npm run v4
```

這會拿吳恩達一支大約 13 分鐘的英文演講來做。過程中會依序印出：

```text
[投票] { '演講': 3 }
[大綱] …每一頁的標題…
[寫每一頁]: 9.912s
[需要你確認] 簡報寫了 67，字幕裡找不到這個數字。
…
第 2 頁：87 秒
…
完成：7 頁，存在 …/output/What's next for AI agentic workflows ft. Andrew Ng of AI Fund
```

這支演講的字幕把 67% 聽成 `607 7%`，所以中間通常會停下來問你一次。看到 `67` 就按 `y`，看到別的數字就輸入 `67`，詳細看下面的「程式停下來問你數字時」。

畫圖那一段大約要兩分半，中間畫面沒有動是正常的。看到「完成」後，打開 `output`，裡面有一個用影片標題命名的資料夾：

```bash
open output
```

`images` 裡是簡報圖，`01.md`、`02.md`… 是每一頁的文字版和支持它的字幕原文。

## 換成你自己的影片

影片要有字幕，自動字幕也可以。程式一律抓影片原本那個語言的字幕，不用機器翻譯的版本。網址要長這樣：`https://www.youtube.com/watch?v=…` 或 `https://youtu.be/…`。網址前後要加引號：

```bash
node code/v4-parallel.js "https://www.youtube.com/watch?v=影片編號"
```

每支影片的簡報放在 `output/` 底下，資料夾用影片標題命名。標題裡不能當檔名的字（例如 `/`、`:`、`|`）會換成空格。同一支影片重跑，或兩支影片標題一樣，會蓋掉上一次的結果，想留著就先搬走或改名。v1 到 v3 的資料夾名稱後面多了 `-v1`、`-v2`、`-v3`，不會蓋掉 v4 的簡報。

## 抓不到字幕時：直接給逐字稿

YouTube 有時會擋住你的網路。這時可以自己複製逐字稿，程式就不用連到 YouTube：

1. 在瀏覽器打開影片，展開說明欄，按「顯示轉錄稿」。
2. 選取全部的文字，按 `Command + C` 複製。時間不用刪，程式會自己拿掉。
3. 回到終端機，把複製的文字存成檔案。`我的影片` 換成影片的名稱，它會變成簡報資料夾的名稱：

   ```bash
   pbpaste > "我的影片.txt"
   ```

4. 用這個檔案做簡報：

   ```bash
   node code/v4-parallel.js "我的影片.txt"
   ```

可以用 `.txt`、`.md`、`.srt` 和 `.vtt` 檔，後面一樣可以加 `-pages`。

## 程式停下來問你數字時

簡報的標題或圖表用了某個數字，字幕裡卻找不到，程式會停下來問你：

```text
[需要你確認] 簡報寫了 67，字幕裡找不到這個數字。
  那一頁：…這一頁的標題…
  引用的原文：…AI 引用的字幕原文…
  回影片確認後，按 y 保留，或輸入正確的數字（直接按 Enter 停下來）：
```

到影片裡找到講這個數字的地方聽一次（在說明欄按「顯示轉錄稿」比較好找），然後回答：

| 你打什麼 | 程式做什麼 |
| --- | --- |
| `y` | 數字沒錯，保留，繼續做 |
| 正確的數字，例如 `67` | 照這個數字重寫。v4 只重寫那一頁，v2、v3 是整份內容重寫 |
| 直接按 Enter | 停下來，不做簡報 |

回答完會從停下來的地方接著做，不用重跑。回答之前關掉終端機，就要從頭跑。

為什麼會找不到？常見有兩種：

- 自動字幕聽錯了。例如講者說 67%，字幕寫成 `607 7%`。
- 數字沒錯，只是字幕寫的是英文字，例如 `four`，簡報寫成 `4`。按 `y` 就好。

程式要在終端機裡直接執行才能問你。在排程或其他程式裡跑，沒有人能回答，它會直接停下來。

## 其他的停止訊息

看到「流程停止」代表這次沒有新的簡報，前面寫的是原因。

| 訊息裡有 | 代表什麼 | 怎麼辦 |
| --- | --- | --- |
| 逐字稿只有…個字 | 影片沒什麼人講話，或沒有字幕 | 換一支影片 |
| 不適合做成簡報 | 是歌曲、短劇這類影片，或 AI 沒有把握 | 換一支影片 |
| 請再執行一次 | AI 這次沒有照規則寫 | 重跑通常就好了 |
| 找不到 …txt | 檔名打錯，或檔案不在這個資料夾 | 確認檔名，前後加引號 |
| 請給一個 YouTube 影片網址 | 網址格式不對 | 換成上面那兩種格式，前後加引號 |
| 找不到 yt-dlp、codex 或 claude | 那個工具還沒裝好 | 回到第 2 步 |
| YouTube 暫時擋住你的網路 | 短時間內抓太多次，跟哪一支影片無關 | 過幾個小時再試，或換一個網路，例如家裡的 Wi-Fi；手機熱點和 VPN 比較容易被擋。不想等，就[直接給逐字稿](#抓不到字幕時直接給逐字稿) |
| yt-dlp 執行失敗 | 多半是 YouTube 改版了 | 執行 `brew upgrade yt-dlp` |
| usage limit | 這一套 AI 的額度用完了 | 等訊息裡寫的時間，或換另一套 AI |
| unexpected argument | Codex 版本太舊 | 執行 `npm install -g @openai/codex@latest` |
| not supported … model | 你的帳號不能用程式指定的模型 | 改 `code/shared.js` 開頭的 `MODEL`（寫文字）或 `IMAGE_MODEL`（畫圖） |

程式印出 `[重寫]` 不用處理：某一頁沒通過檢查，它正在只重寫那一頁，最多寫 3 次。

## 指定頁數

沒有指定時，AI 看影片內容決定，做 5 到 7 頁。想固定頁數，在最後面加 `-pages`，可以填 3 到 8：

```bash
node code/v4-parallel.js "https://www.youtube.com/watch?v=影片編號" -pages 5
```

頁數越多，畫圖用的額度越多。

## 換一套 AI

v4 預設用 Codex 寫文字和畫圖。加上 `-engine claude`，兩件事都改用 Claude，不用安裝 Codex：

```bash
node code/v4-parallel.js "https://www.youtube.com/watch?v=影片編號" -engine claude
```

| `-engine` | 怎麼畫圖 | 要準備什麼 |
| --- | --- | --- |
| `codex`（預設） | 用生圖工具畫一張圖。實測 7 頁同時畫，不到 3 分鐘 | Codex CLI，用 ChatGPT 帳號登入 |
| `claude` | Claude 不能生圖，所以請它把那一頁寫成網頁，再用 Chrome 截圖。實測 8 頁同時畫，大約 20 秒 | [Claude Code](https://code.claude.com/docs/en/overview)（安裝後執行 `claude` 登入）和 Google Chrome。會用掉 Claude 的額度 |

只想讓畫圖用另一套時，再加 `-image-engine`。例如用 Codex 寫文字、用 Claude 畫圖，可以省下 Codex 的額度：

```bash
node code/v4-parallel.js "https://www.youtube.com/watch?v=影片編號" -image-engine claude
```

## 請 Agent 幫你改

不會寫程式，也可以改風格、加簡報類型。改之前先把整個資料夾複製一份，改壞了還能回去。

在終端機切到這個資料夾，執行下面的指令打開 Codex（用 Claude 的話改執行 `claude`）：

```bash
codex
```

接著直接用中文告訴它想改什麼。可以照抄這兩句：

```text
把簡報改成深色風格。改完告訴我你改了哪些檔案。
```

```text
新增一種簡報類型，叫產品介紹。大綱先寫產品解決什麼問題，再寫功能。改完告訴我你改了哪些檔案。
```

它改完後，再跑一次 `npm run v4`，打開 `output/` 看結果。不是你要的，就告訴它哪裡要調整。

## 哪些事由 AI 做，哪些由程式決定

每次跑的步驟和順序都一樣。AI 只負責四件事：判斷影片類型、列大綱、寫每一頁、畫圖。抓字幕、檢查、數票、下一步做什麼，都是一般的程式決定的；程式判斷不了的數字，由你決定。

- 寫文字時，AI 只能回答。上網、執行指令和外掛都關掉了（`code/shared.js` 的 `CODEX_TEXT_ONLY`；用 Claude 時是把工具全部關掉）。
- 畫圖時，Codex 還需要執行指令才能把圖存下來，但上網和外掛一樣關掉。
- 流程固定，不代表每次的文字一模一樣。AI 寫出來的標題和重點，每次還是會不同，所以才需要檢查。

## 分類和版面

兩件事分開決定：

- **分類**（Routing）只決定大綱怎麼寫。類型固定是教學、演講、訪談三種，再加一個「不適合」。
- **版面**是列大綱時，AI 從 50 種裡替每一頁挑一種，三種類型都能用全部 50 種。程式會檢查版面有沒有重複、項數對不對。

版面分成數字、順序和流程、比較、關係和結構、清單和卡片五類，清單和畫法在 [code/layouts.js](code/layouts.js)，想加版面就在那個檔加一項。只有 v4 有這 50 種，v1 到 v3 只用四種基本圖表，用表格列出資料。

想增加一種影片類型（例如產品開箱），改 `code/v4-parallel.js` 裡的三個地方：`ROUTER_PROMPT` 加一行說明、`ROUTER_SCHEMA` 加一個選項、`OUTLINE_PROMPTS` 加一種寫法。

## 四個版本

影片是一版多加一個功能。平常用 v4 就好。

| 版本 | 多了什麼 | 執行 |
| --- | --- | --- |
| v1 | [逐字稿 → 大綱 → 每一頁](code/v1-chain.js)，沒有檢查 | `npm run v1`、`npm run v1:silent` |
| v2 | [加上關卡](code/v2-gate.js) | `npm run v2`、`npm run v2:silent` |
| v3 | [先分類，再選大綱的寫法](code/v3-routing.js) | `npm run v3`、`npm run v3:song` |
| v4 | [同時寫每一頁、畫每一頁，50 種版面](code/v4-parallel.js) | `npm run v4`、`npm run v4:silent`、`npm run v4:song` |

v1 到 v3 不畫圖。

## 用之前要知道

- 程式只確認引用的原文，和標題、圖表的數值在逐字稿裡。下面 3 個重點和補充說明裡的數字不會檢查。中文重點整理得對不對、圖能不能證明標題，要自己看過一次。
- 影片的內容屬於原作者。做成簡報自己看沒問題，要公開分享之前先確認授權，並註明出處。
- 測試環境：macOS、Node.js 22.23、yt-dlp 2026.08.19、Codex CLI 0.179.0。
