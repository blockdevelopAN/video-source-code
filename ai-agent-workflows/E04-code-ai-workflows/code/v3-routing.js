// v3：Routing。先請 AI 判斷影片類型，再由程式選那一類的大綱寫法。
// 執行：npm run v3 或 npm run v3:song（在 materials/ 執行，需要 Node.js 22 以上）
import { CHART_SCHEMA, PAGE_RULE, callLLM, confirmNumbers, getVideo, newOutput, numbersIn, savePage } from "./shared.js";

const MIN_WORDS = 200;
const MIN_PAGES = 5;
const MATCH_RATE = 0.6;

const ROUTER_PROMPT = `判斷這支影片屬於哪一類，不要整理內容：
- 教學：一步一步教觀眾做一件事
- 演講：一個人說明觀點或知識
- 訪談：兩個人以上一問一答
- 不適合：歌曲、短劇、生活紀錄這類做成簡報沒有意義的影片，或你沒有把握`;

const ROUTER_SCHEMA = {
  type: "object",
  properties: { type: { type: "string", enum: ["教學", "演講", "訪談", "不適合"] } },
  required: ["type"],
  additionalProperties: false,
};

const OUTLINE_RULE = `你是簡報編輯。根據英文影片的逐字稿，列出 5 到 7 頁繁體中文簡報的大綱，每頁一行：標題，和這頁要講什麼。`;

// 分類的結果對到哪一種大綱寫法。「不適合」故意不放進來
const OUTLINE_PROMPTS = {
  教學: `${OUTLINE_RULE}照操作順序，一個步驟一頁，第一頁寫要準備什麼。`,
  演講: `${OUTLINE_RULE}一個論點一頁，第一頁寫講者最想說的結論。`,
  訪談: `${OUTLINE_RULE}一個問題一頁，標題寫問題，內容寫受訪者的回答。`,
};

const PAGES_PROMPT = `你是簡報編輯。根據大綱和逐字稿寫出每一頁的繁體中文內容，只寫逐字稿講過的事。
${PAGE_RULE}
quote 從逐字稿照抄一段連續的英文原文，8 到 25 個英文單字，要能支持這頁的重點。`;

const PAGES_SCHEMA = {
  type: "object",
  properties: {
    pages: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          bullets: { type: "array", items: { type: "string" } },
          chart: CHART_SCHEMA,
          quote: { type: "string" },
        },
        required: ["title", "bullets", "chart", "quote"],
        additionalProperties: false,
      },
    },
  },
  required: ["pages"],
  additionalProperties: false,
};

// 關卡 1：逐字稿太短，代表沒什麼人在講話，一次都不用呼叫 AI
function checkTranscript({ transcript }) {
  const count = toWords(transcript).length;
  if (count < MIN_WORDS) throw new Error(`逐字稿只有 ${count} 個字，不夠做成簡報。請換一支有人講話的英文影片。`);
}

// 關卡 2：每一頁都要寫完整，附的原文和圖表的數字也要在逐字稿裡找得到
function checkPages(pages, transcript) {
  if (pages.length < MIN_PAGES) throw new Error(`AI 只寫了 ${pages.length} 頁。請再執行一次。`);
  const words = toWords(transcript);
  for (const { title, bullets, chart, quote } of pages) {
    if (!title || bullets.length !== 3 || chart.items.length < 2) throw new Error(`「${title}」沒有寫完整，少了重點或圖表。請再執行一次。`);
    if (!isInTranscript(quote, words)) throw new Error(`「${title}」附的原文太短，或在逐字稿裡找不到：${quote}`);
    if (chart.type === "長條圖" && chart.items.some(({ value }) => numbersIn(value).length === 0)) {
      throw new Error(`「${title}」的長條圖有一根沒有數字。請再執行一次。`);
    }
  }
}

// 自動字幕會聽錯字，所以同一段裡有六成的字對得上就算找到
function isInTranscript(quote, words) {
  const target = toWords(quote);
  if (target.length < 5) return false;
  return words.some((_, start) => {
    const part = new Set(words.slice(start, start + target.length));
    return target.filter((word) => part.has(word)).length / target.length >= MATCH_RATE;
  });
}

const toWords = (text) => text.toLowerCase().match(/[a-z0-9.']+/g) ?? [];

async function classify(input) {
  return JSON.parse(await callLLM(ROUTER_PROMPT, input, ROUTER_SCHEMA)).type;
}

async function makeSlides(video) {
  checkTranscript(video);
  const input = `影片標題：${video.title}\n逐字稿：${video.transcript}`;
  const type = await classify(input);
  console.log(`[分類] ${type}\n`);

  // 關卡 3：表裡沒有的類型，交給使用者決定
  if (!Object.hasOwn(OUTLINE_PROMPTS, type)) throw new Error("這支影片不適合做成簡報，請你自己看過再決定。");

  const outline = await callLLM(OUTLINE_PROMPTS[type], input);
  console.log(`[大綱]\n${outline}\n`);

  const writePages = async (note = "") => {
    const { pages } = JSON.parse(await callLLM(PAGES_PROMPT, `大綱：${outline}\n逐字稿：${video.transcript}${note}`, PAGES_SCHEMA));
    checkPages(pages, video.transcript);
    return pages;
  };
  return confirmNumbers(await writePages(), video.transcript, (_pages, _index, note) => writePages(`${note}大綱的每一頁都要寫出來，不要只寫改到的那一頁。`));
}

try {
  const video = await getVideo(process.argv[2]);
  const pages = await makeSlides(video);
  const folder = await newOutput("v3", video);
  for (const [i, page] of pages.entries()) await savePage(folder, i + 1, page);
  console.log(`完成：${pages.length} 頁，存在 ${folder}`);
} catch (error) {
  console.error(`流程停止：${error.message}`);
  process.exitCode = 1;
}
