// 每個版本共用的程式：抓字幕、呼叫一次 AI、畫一頁簡報、存成 markdown。
// 不用單獨執行。需要 Node.js 22 以上、yt-dlp，以及登入過的 Codex CLI；改用 claude 時，需要 Claude Code 和 Chrome。
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import readline from "node:readline/promises";
import { LAYOUTS } from "./layouts.js";

const MODEL = "gpt-6-luna";
const IMAGE_MODEL = "gpt-6.2-sol";
const CLAUDE_MODEL = "claude-sonnet-5-6";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

export const CHART_TYPES = ["長條圖", "流程圖", "對照圖", "重點表"];

// 每一頁的圖表資料。label 和 value 會原樣印在圖上，所以要短
export const CHART_SCHEMA = {
  type: "object",
  properties: {
    type: { type: "string", enum: CHART_TYPES },
    name: { type: "string" },
    items: {
      type: "array",
      items: {
        type: "object",
        properties: { label: { type: "string" }, value: { type: "string" }, note: { type: "string" } },
        required: ["label", "value", "note"],
        additionalProperties: false,
      },
    },
  },
  required: ["type", "name", "items"],
  additionalProperties: false,
};

// 標題和重點的寫法，四個版本共用
export const TEXT_RULE = `title 是這頁的結論，寫成一句完整的話，20 到 34 個字，不要只寫主題名稱。只看 chart 就要能看出這個結論；圖表沒有畫到的事，寫進 bullets，不要寫進標題。
bullets 是 3 個重點，會印在圖表下方，每個都寫成「小標：說明」。小標 4 到 8 個字；說明 30 到 50 個字，寫出具體的內容，例如原因、做法、例子、數字或限制，不要只說「很方便」、「很實用」。chart 和 bullets 分工：chart 寫有哪些東西、各是什麼；bullets 寫為什麼、怎麼做到、有什麼限制或沒選的做法。同一件事只寫一次，不要換句話再講。
提到影片裡說話的人，一律寫「講者」。產品名稱和數字照逐字稿寫，逐字稿沒有講的就不要補。`;

// v1 到 v3 只用四種基本圖表；v4 的 50 種版面在 layouts.js
export const PAGE_RULE = `${TEXT_RULE}
chart 是這頁的圖表：
- type：有兩個以上單位相同、比的是同一件事的數字，才用「長條圖」；前一步做完才能做下一步，才用「流程圖」；兩種做法比較用「對照圖」；其他用「重點表」。
- name：圖表名稱，15 個字以內，長條圖要寫單位。
- items：長條圖放 2 到 5 項，流程圖和重點表放 3 到 5 項，內容夠就放 4 項以上，對照圖放 2 項。label 是名稱，10 個字以內；note 是補充說明，15 到 30 個字，寫出這一項的具體內容，對照圖寫 30 到 50 個字；value 只有長條圖要填數字和單位，其他留空字串。逐字稿沒有講數字的項目，不要放進長條圖。`;

const tempFolder = () => fs.mkdtemp(path.join(os.tmpdir(), "slides-"));

// 執行一個指令，回傳它印出來的文字；input 從標準輸入傳進去
function run(command, args, input = "") {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args);
    let output = "";
    let errors = "";
    child.stdout.on("data", (data) => (output += data));
    child.stderr.on("data", (data) => (errors += data));
    child.on("error", () => reject(new Error(`找不到 ${command}，請先照 README 安裝。`)));
    child.on("close", (code) => {
      if (code === 0) return resolve(output);
      const reason = errors.trim() || output.trim();
      // 短時間抓太多次，YouTube 會要求登入來證明不是機器人
      if (reason.includes("not a bot")) return reject(new Error("YouTube 暫時擋住你的網路，多半是短時間內抓太多次。過幾個小時再試，或換一個網路，例如家裡的 Wi-Fi；手機熱點和 VPN 比較容易被擋。不想等，就照 README 複製逐字稿，直接交給程式。"));
      reject(new Error(`${command} 執行失敗：${reason.slice(-300)}`));
    });
    child.stdin.on("error", () => {}); // 指令提早結束時，錯誤由上面的 close 處理
    child.stdin.end(input);
  });
}

// 用 yt-dlp 抓標題和影片原文的字幕，不下載影片。沒有字幕時，transcript 是空字串
export async function getVideo(input) {
  if (/\.(txt|md|srt|vtt)$/i.test(input ?? "")) return readTranscript(input);
  const url = input?.replaceAll("\\", ""); // 有些終端機貼上網址時，會自動加反斜線
  if (!/^https:\/\/(www\.youtube\.com\/watch\?v=|youtu\.be\/)[\w-]{11}/.test(url ?? "")) {
    throw new Error("請給一個 YouTube 影片網址，例如 https://www.youtube.com/watch?v=sal78ACtGTc，或一個逐字稿檔案，例如 transcript.txt");
  }
  const options = ["--quiet", "--no-warnings", "--no-playlist", "--skip-download"];
  const json = await run("yt-dlp", [...options, "--dump-single-json", "--", url]);
  const info = JSON.parse(json);
  const { id, title } = info;
  const subtitle = originalSubtitle(info);
  if (!subtitle) return { id, title, transcript: "" };

  // 影片的資料剛剛拿過了，存成檔案交給 yt-dlp，就不用再跟 YouTube 要一次
  const folder = await tempFolder();
  const infoFile = path.join(folder, "info.json");
  await fs.writeFile(infoFile, json);
  await run("yt-dlp", [
    ...options, "--no-simulate", "--load-info-json", infoFile,
    subtitle.uploaded ? "--write-subs" : "--write-auto-subs", "--sub-langs", subtitle.name, "--sub-format", "vtt",
    "--output", path.join(folder, "video.%(ext)s"),
  ]);
  const transcript = cleanSubtitle(await fs.readFile(path.join(folder, `video.${subtitle.name}.vtt`), "utf-8"));
  await fs.rm(folder, { recursive: true, force: true });
  return { id, title, transcript };
}

// 自己準備的逐字稿：不用連到 YouTube。檔名就當影片標題
async function readTranscript(file) {
  const text = await fs.readFile(file, "utf-8").catch(() => {
    throw new Error(`找不到 ${file}。請確認檔名，而且檔案就放在這個資料夾裡。`);
  });
  if (text.startsWith("{\\rtf")) throw new Error(`${file} 不是純文字檔。用「文字編輯」存檔前，先選「格式」裡的「製作純文字格式」。`);
  const title = path.parse(file).name;
  return { id: title, title, transcript: cleanTranscript(text) };
}

// 從 YouTube 複製的轉錄稿會夾著時間，例如 0:05、「5 秒」；srt 和 vtt 還有編號。只留下說的話，
// 時間沒拿掉的話，檢查數字的關卡會以為那些數字影片講過
function cleanTranscript(text) {
  const clock = /^\d{1,2}(:\d{2}){1,2}([.,]\d+)?/;
  const spokenTime = /^(\d+\s*(小時|分鐘|分|秒鐘|秒|hours?|minutes?|seconds?)[,，、\s]*)+$/i;
  const rows = text.replace(/^\uFEFF/, "").split(/\r?\n/).map((row) => row.replace(/<[^>]+>/g, "").trim());
  const lines = rows.filter((row, i) => {
    if (!row || row === "WEBVTT" || row.includes("-->")) return false;
    if (/^\d+$/.test(row) && rows[i + 1]?.includes("-->")) return false; // srt 的編號
    return !(spokenTime.test(row) && clock.test(rows[i - 1] ?? ""));
  });
  return lines.map((line) => line.replace(clock, "").replace(/\[[^\]]*\]/g, "").trim()).filter(Boolean).join(" ");
}

// 挑影片原本那個語言的字幕：先用作者上傳的，沒有才用自動字幕。
// 自動字幕有上百種語言，名稱最後是 -orig 的才是原文，其他都是機器翻譯
function originalSubtitle({ language, subtitles, automatic_captions: automatic }) {
  const uploaded = Object.keys(subtitles ?? {}).filter((name) => name !== "live_chat");
  const originals = Object.keys(automatic ?? {}).filter((name) => name.endsWith("-orig"));
  const auto = originals.find((name) => name === `${language}-orig`) ?? originals[0];
  const spoken = language ?? auto?.replace("-orig", "");
  if (!spoken) return uploaded.length === 1 ? { name: uploaded[0], uploaded: true } : null; // 猜不出原文是哪一種，就不要亂選

  const family = (name) => name.split("-")[0]; // zh-TW 和 zh-Hant 都算 zh
  const match = uploaded.find((name) => name === spoken) ?? uploaded.find((name) => family(name) === family(spoken));
  if (match) return { name: match, uploaded: true };
  return auto ? { name: auto, uploaded: false } : null;
}

// 拆成一個一個的字。英文用空格分開，一個單字算一個；中文、日文、泰文沒有空格，一個字算一個
export const toWords = (text) => text.toLowerCase().match(
  /[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}\p{sc=Thai}]|[[\p{L}\p{M}\p{N}.']--[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}\p{sc=Thai}]]+/gv,
) ?? [];

// 只留下說的話：拿掉時間、標籤、[Music] 這類標記，和自動字幕重複的行
function cleanSubtitle(vtt) {
  const lines = [];
  for (const raw of vtt.split("\n").slice(3)) {
    const line = raw.replace(/<[^>]+>/g, "").replace(/\[[^\]]*\]/g, "").trim();
    if (!line || line.includes("-->") || lines.slice(-3).includes(line)) continue;
    lines.push(line);
  }
  return lines.join(" ");
}

// Codex 本來是會自己動手的 Agent。這裡把上網和外掛關掉，也不讀你電腦上的 Codex 設定。
// 寫文字只要它回答，所以連指令列也關掉；畫圖要留著指令列，才能把圖存下來
const disable = (...features) => features.flatMap((feature) => ["--disable", feature]);
const CODEX_NO_EXTRAS = [
  "--ignore-user-config", "-c", 'web_search="disabled"',
  ...disable("apps", "plugins", "multi_agent", "browser_use", "computer_use"),
];
const CODEX_TEXT_ONLY = [...CODEX_NO_EXTRAS, ...disable("shell_tool", "unified_exec", "image_generation")];

export const numbersIn = (...texts) => texts.join(" ").match(/\d+(\.\d+)?/g) ?? [];

// 問過使用者的數字，對到正確的數字；兩個一樣代表沒錯。同一個數字只問一次
const answered = new Map();

// 停下來問使用者，回傳正確的數字。不是在終端機裡執行時，沒有人可以回答，直接停
async function askNumber(number, { title, quote }) {
  if (answered.has(number)) return answered.get(number);
  const stop = new Error(`「${title}」用了逐字稿沒有的數字：${number}。請回影片確認，是 AI 寫錯，還是字幕聽錯。`);
  if (!process.stdin.isTTY) throw stop;
  console.log(`\n[需要你確認] 簡報寫了 ${number}，字幕裡找不到這個數字。\n  那一頁：${title}\n  引用的原文：${quote}`);
  const terminal = readline.createInterface({ input: process.stdin, output: process.stdout });
  terminal.on("SIGINT", () => process.exit(130)); // 按 Ctrl+C 直接結束
  try {
    for (;;) {
      const reply = (await terminal.question("  回影片確認後，按 y 保留，或輸入正確的數字（直接按 Enter 停下來）：")).trim().replace("%", "");
      if (!reply) throw stop;
      const right = reply.toLowerCase() === "y" ? number : reply.match(/^\d+(\.\d+)?$/)?.[0];
      if (right) {
        answered.set(number, right).set(right, right);
        return right;
      }
    }
  } finally {
    terminal.close();
  }
}

// 關卡：簡報上的數字在字幕裡找不到，就問使用者。數字錯的話，呼叫 rewrite 重寫，再檢查一次
export async function confirmNumbers(pages, transcript, rewrite) {
  const known = new Set(numbersIn(transcript));
  for (let rewrites = 0; ; ) {
    let unknown;
    for (const [index, page] of pages.entries()) {
      const number = numbersIn(page.title, ...page.chart.items.map(({ value }) => value))
        .find((number) => !known.has(number) && answered.get(number) !== number);
      if (number) {
        unknown = { index, number };
        break;
      }
    }
    if (!unknown) return pages;

    const { index, number } = unknown;
    const right = await askNumber(number, pages[index]);
    if (right === number) continue;
    if (++rewrites > 3) throw new Error(`重寫了 3 次，簡報裡還是有錯的數字 ${number}。請再執行一次。`);
    console.log(`[重寫] ${number} 改成 ${right}`);
    pages = await rewrite(pages, index, `\n\n字幕把數字聽錯了：${number} 是錯的，正確的是 ${right}。請照正確的數字重寫。`);
  }
}

// 文字進、文字出。有給 schema 時，回傳的文字會是符合 schema 的 JSON
export async function callLLM(instructions, input, schema) {
  if (textEngine === "claude") return callClaude(instructions, input, schema);
  const folder = await tempFolder();
  const answerFile = path.join(folder, "answer.txt");
  const args = [
    "exec", "--model", MODEL, "-c", "model_reasoning_effort=low", "--sandbox", "read-only",
    "--ephemeral", "--skip-git-repo-check", "--cd", folder, "--output-last-message", answerFile,
    ...CODEX_TEXT_ONLY,
  ];
  if (schema) {
    const schemaFile = path.join(folder, "schema.json");
    await fs.writeFile(schemaFile, JSON.stringify(schema));
    args.push("--output-schema", schemaFile);
  }
  await run("codex", [...args, "-"], `${instructions}\n\n${input}`);
  const answer = await fs.readFile(answerFile, "utf-8");
  await fs.rm(folder, { recursive: true, force: true });
  return answer.trim();
}

const CLAUDE_ARGS = ["-p", "--model", CLAUDE_MODEL, "--effort", "low", "--safe-mode", "--tools", "", "--strict-mcp-config", "--no-session-persistence"];

// 跟 callLLM 一樣，只是換成 Claude Code 來回答
async function callClaude(instructions, input, schema) {
  const args = [...CLAUDE_ARGS, "--system-prompt", instructions, "--output-format", "json"];
  if (schema) args.push("--json-schema", JSON.stringify(schema));
  const { result, structured_output: data, is_error: failed } = JSON.parse(await run("claude", args, input));
  if (failed || (schema && !data)) throw new Error(`claude 沒有照格式回答：${result}。請再執行一次。`);
  return schema ? JSON.stringify(data) : result.trim();
}

// 把一頁的內容寫成畫圖的 prompt：版面、顏色和每一個字都講清楚。兩種畫法共用
function slidePrompt({ title, bullets, chart }, number) {
  const items = chart.items.map(({ label, value, note }, i) =>
    `${i + 1}. 名稱「${label}」${value && `，數值「${value}」`}，補充說明「${note}」`);
  const points = bullets.map((bullet, i) => {
    const [heading, ...rest] = bullet.split("：");
    return rest.length ? `${i + 1}. 小標「${heading}」，說明「${rest.join("：")}」` : `${i + 1}. 說明「${bullet}」`;
  });
  return `這張圖就是一頁完整的簡報，風格像頂尖管理顧問公司的報告：嚴謹、資訊豐富、排列整齊，一眼就能分出主次。

版面（1920×1080 橫式，純白背景，左右各留白 110，上下各留白 70，所有內容都在這個範圍內）：
- 左上：標題，深藍 #0B2F5E 的粗體明體，字高約 52，靠左對齊，太長就分成兩行。
- 標題下方：一條灰色細線，從左邊界到右邊界。細線下方靠左是圖表名稱，黑色粗體，字高約 28。
- 中間：圖表，佔整頁大約一半的高度，是這頁的主角，左右填滿。名稱的字高約 32，補充說明的字高約 24、深灰色，太長就換行，不要縮小。
- 圖表下方：3 個重點，左右並排成三欄，每欄一樣寬。每欄最上面是一條中藍 #3B7BBF 的短線，下面是小標（深藍粗體，字高約 28），再下面是說明（深灰色，字高約 24，靠左對齊，可以換到 4 行）。
- 右下：頁碼，灰色，字高約 20。左下角留白。

圖表的畫法：${LAYOUTS[chart.type].draw}顏色只用深藍 #0B2F5E、中藍 #3B7BBF、淺藍 #E3EDF7、灰、黑、白。

圖上只能有下面這些文字，用繁體中文，一字不差，不要增加、省略或改寫：
標題「${title}」
圖表名稱「${chart.name}」
${items.join("\n")}
圖表下方的 3 個重點：
${points.join("\n")}
頁碼「${number}」

內文用黑體。只用深藍、中藍、淺藍、灰、黑、白。不要漸層、陰影、立體效果、人物、機器人、公司商標或裝飾圖案。`;
}

// codex：用內建的生圖工具畫出一頁
async function drawWithCodex(page, number, folder) {
  await run("codex", [
    "exec", "--model", IMAGE_MODEL, "--enable", "image_generation", "--sandbox", "workspace-write",
    "--ephemeral", "--skip-git-repo-check", "--cd", folder, ...CODEX_NO_EXTRAS, "-",
  ], `用你的生圖工具產生一張圖。${slidePrompt(page, number)}
畫好後檢查一次文字，有錯字才重畫，最多重畫一次。最後把圖片複製到目前的資料夾，檔名是 image.png。`);
}

// claude：Claude 不能生圖，所以請它把這一頁寫成網頁，再用 Chrome 截圖
async function drawWithClaude(page, number, folder) {
  const answer = await run("claude", CLAUDE_ARGS, `把下面這張圖寫成一個 HTML 檔，之後會用 1920×1080 的視窗截圖。${slidePrompt(page, number)}
只用 HTML、CSS 和直接寫在裡面的 SVG，不要用 JavaScript、外部檔案或網路字型。body 的 margin 是 0，大小固定 1920×1080，文字不能超出或重疊。
明體用 "Songti TC", serif，黑體用 "PingFang TC", sans-serif。只輸出 HTML，不要說明。`);
  // 宋體沒有 AI 常用的特殊連字號（‑），換成一般的，GPT-4 才不會被拉寬
  const html = answer.slice(answer.indexOf("<"), answer.lastIndexOf(">") + 1).replaceAll("\u2011", "-");
  // 內容來自網路上的字幕，所以用 CSP 擋掉程式和連線，網頁只能顯示文字和圖形
  const safe = `<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">`;
  await fs.writeFile(path.join(folder, "slide.html"), safe + html);
  const screenshot = () => run(CHROME, [
    "--headless", "--hide-scrollbars", "--window-size=1920,1080", `--user-data-dir=${path.join(folder, "chrome")}`,
    `--screenshot=${path.join(folder, "image.png")}`, path.join(folder, "slide.html"),
  ]);
  await screenshot().catch(screenshot); // 同時開很多個 Chrome，偶爾會有一個打不開，再試一次就好
}

const IMAGE_ENGINES = { codex: drawWithCodex, claude: drawWithClaude };

// 從指令的參數拿出一個選項，例如 -pages 5。args 會少掉這兩項；沒寫就回傳 fallback
export function takeOption(args, name, fallback) {
  const at = args.findIndex((arg) => arg === `-${name}` || arg === `--${name}`);
  return at === -1 ? fallback : (args.splice(at, 2)[1] ?? "");
}

let textEngine = "codex";

// text 用來寫文字，image 用來畫圖，都填 codex 或 claude。回傳畫一頁的函式
export async function chooseEngines(text, image) {
  for (const name of [text, image]) {
    if (!Object.hasOwn(IMAGE_ENGINES, name)) throw new Error("-engine 和 -image-engine 只能填 codex 或 claude，例如 -engine claude");
    await run(name, ["--version"]); // 先確認工具都在，才不會做到一半才停
  }
  textEngine = text;
  if (image === "claude") {
    await fs.access(CHROME).catch(() => {
      throw new Error("用 claude 畫圖需要 Google Chrome，請先安裝，或加上 -image-engine codex。");
    });
  }
  return drawSlideWith(IMAGE_ENGINES[image]);
}

// 畫出一頁簡報，存到指定的位置
const drawSlideWith = (draw) => async (page, number, file) => {
  const folder = await tempFolder();
  await draw(page, number, folder);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.copyFile(path.join(folder, "image.png"), file).catch(() => {
    throw new Error(`第 ${number} 頁沒有畫出來。請再執行一次。`);
  });
  await fs.rm(folder, { recursive: true, force: true, maxRetries: 5 });
};

// 影片標題改成可以當資料夾名稱。標題是網路上抓來的，下面又會先刪掉同名的資料夾，
// 所以斜線和開頭的點一定要拿掉，不然像 ".." 這種標題會刪到別的地方
export function folderName({ id, title }) {
  const characters = [...title.replace(/[\\/:*?"<>|\x00-\x1f]/g, " ").replace(/\s+/g, " ").replace(/^[. ]+/, "")];
  while (Buffer.byteLength(characters.join("")) > 200) characters.pop(); // 檔名太長，系統會建不起來
  return characters.join("").replace(/[. ]+$/, "") || id;
}

// 每支影片一個用標題命名的資料夾，重跑會換掉上一次的結果。
// v1 到 v3 的名稱後面多加版本，才不會蓋掉 v4 做好的簡報
export async function newOutput(version, video) {
  const name = folderName(video) + (version === "v4" ? "" : `-${version}`);
  const folder = path.join(import.meta.dirname, "..", "output", name);
  await fs.rm(folder, { recursive: true, force: true });
  await fs.mkdir(folder, { recursive: true });
  return folder;
}

// 一頁一個 markdown 檔：標題、重點、圖表、英文原文
export async function savePage(folder, number, page) {
  const name = String(number).padStart(2, "0");
  const { type, name: chartName, items } = page.chart;
  const rows = items.map(({ label, value, note }) => `| ${label} | ${value} | ${note} |`).join("\n");
  const image = page.imageFile
    ? `![${chartName}](${page.imageFile})`
    : `${type}：${chartName}\n\n| 名稱 | 數值 | 說明 |\n| --- | --- | --- |\n${rows}`;
  const parts = [`# ${page.title}`, page.bullets.map((bullet) => `- ${bullet}`).join("\n"), image];
  if (page.quote) parts.push(`> 原文：${page.quote}`);
  await fs.writeFile(path.join(folder, `${name}.md`), parts.join("\n\n") + "\n");
}
