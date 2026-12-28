// v4：Parallelization。分類同時問 3 次再投票；每一頁同時寫，每一頁的圖也同時畫。
// 執行：npm run v4、npm run v4:silent 或 npm run v4:song（在 materials/ 執行，需要 Node.js 22 以上）
// 指令後面可以加：-engine claude（寫文字和畫圖都改用 Claude）、-image-engine codex（只換畫圖）、-pages 5（指定頁數，3 到 8）
import { LAYOUTS } from "./layouts.js";
import { CHART_SCHEMA, TEXT_RULE, callLLM, chooseEngines, confirmNumbers, getVideo, newOutput, numbersIn, savePage, takeOption } from "./shared.js";

const VOTES = 3;
const MIN_WORDS = 200;
const MIN_PAGES = 5;
const MATCH_RATE = 0.6;
const MAX_TRIES = 3; // 沒通過檢查時，同一題最多問幾次

const LAYOUT_NAMES = Object.keys(LAYOUTS);
// 給大綱挑版面用的目錄
const LAYOUT_MENU = Object.entries(LAYOUTS)
  .map(([name, { min, max, when, numeric }]) => `- ${name}（${min === max ? min : `${min} 到 ${max}`} 項${numeric ? "，要有數字" : ""}）：${when}`)
  .join("\n");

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

const OUTLINE_RULE = `你是簡報編輯。根據英文影片的逐字稿，列出繁體中文簡報的大綱，頁數照最後一行。
title 是標題，point 用兩三句話寫這頁要講什麼，列出要用到的產品、數字和例子，每一頁都要有足夠的內容可以寫。
chart 是這頁的版面，從下面的清單挑最符合內容的一種，名稱照抄。每一頁用不同的版面。挑看得出關係、順序或數字的版面，「重點表」只在其他都不適合時用。
逐字稿實際講到的項目要夠放滿那個版面，沒有數字就不要挑要有數字的版面。
${LAYOUT_MENU}`;

// 分類的結果對到哪一種大綱寫法。「不適合」故意不放進來
const OUTLINE_PROMPTS = {
  教學: `${OUTLINE_RULE}照操作順序，一個步驟一頁，第一頁寫要準備什麼。`,
  演講: `${OUTLINE_RULE}一個論點一頁，第一頁寫講者最想說的結論。`,
  訪談: `${OUTLINE_RULE}一個問題一頁，標題寫問題，內容寫受訪者的回答。`,
};

const OUTLINE_SCHEMA = {
  type: "object",
  properties: {
    pages: {
      type: "array",
      items: {
        type: "object",
        properties: { title: { type: "string" }, point: { type: "string" }, chart: { type: "string", enum: LAYOUT_NAMES } },
        required: ["title", "point", "chart"],
        additionalProperties: false,
      },
    },
  },
  required: ["pages"],
  additionalProperties: false,
};

const PAGE_PROMPT = `你是簡報編輯。根據大綱和逐字稿，只寫指定的那一頁，用繁體中文，只寫逐字稿講過的事。其他頁會講的內容不要重複。
${TEXT_RULE}
chart 是這頁的圖表：
- type 照指定的版面。
- name 是圖表名稱，15 個字以內，數字版面要寫單位。
- items 照指定版面的項數和填法。label 是名稱，10 個字以內；note 是補充說明，15 到 30 個字，寫出這一項的具體內容。逐字稿沒有講的項目不要湊。
quote 從逐字稿照抄一段連續的英文原文，8 到 25 個英文單字，要能支持這頁的重點。
數字照逐字稿的寫法，不要換算，例如 500,000 不要寫成 50 萬。`;

const PAGE_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    bullets: { type: "array", items: { type: "string" } },
    chart: { ...CHART_SCHEMA, properties: { ...CHART_SCHEMA.properties, type: { type: "string", enum: LAYOUT_NAMES } } },
    quote: { type: "string" },
  },
  required: ["title", "bullets", "chart", "quote"],
  additionalProperties: false,
};

// AI 沒照規則寫，重問一次通常就好。其他的錯要由使用者決定，直接停
class RetryError extends Error {}

// 關卡 1：逐字稿太短，代表沒什麼人在講話，一次都不用呼叫 AI
function checkTranscript({ transcript }) {
  const count = toWords(transcript).length;
  if (count < MIN_WORDS) throw new Error(`逐字稿只有 ${count} 個字，不夠做成簡報。請換一支有人講話的英文影片。`);
}

// 關卡 2：每一頁都要寫完整，附的原文和圖表的數字也要在逐字稿裡找得到
function checkPages(pages, transcript) {
  const words = toWords(transcript);
  for (const { title, bullets, chart, quote } of pages) {
    const { min, max, numeric, mixed } = LAYOUTS[chart.type];
    if (!title || bullets.length !== 3 || chart.items.length < min || chart.items.length > max) {
      throw new RetryError(`「${title}」沒有寫完整：重點要 3 個，「${chart.type}」要放 ${min} 到 ${max} 項。請再執行一次。`);
    }
    if (!isInTranscript(quote, words)) throw new RetryError(`「${title}」附的原文太短，或在逐字稿裡找不到：${quote}`);
    if (numeric && chart.items.some(({ value }) => numbersIn(value).length === 0)) {
      throw new RetryError(`「${title}」的${chart.type}有一項沒有數字。請再執行一次。`);
    }
    // 單位就是 value 拿掉數字後剩下的字。單位不同的數字不能比大小
    if (numeric && !mixed && new Set(chart.items.map(({ value }) => value.replace(/[\d.,\s]/g, ""))).size > 1) {
      throw new RetryError(`「${title}」的${chart.type}單位不一樣，不能放在一起比。請再執行一次。`);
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

// 投票：同一題同時問 3 次，由程式數票；沒有過半就當成沒把握
async function classifyByVote(input) {
  const answers = await Promise.all(
    Array.from({ length: VOTES }, () => callLLM(ROUTER_PROMPT, input, ROUTER_SCHEMA)),
  );
  const votes = {};
  for (const { type } of answers.map((answer) => JSON.parse(answer))) votes[type] = (votes[type] ?? 0) + 1;
  console.log("[投票]", votes);
  return Object.keys(votes).find((type) => votes[type] > VOTES / 2);
}

// 問 AI，再檢查回答。沒通過就把原因告訴它，只重問這一題，其他頁不用重來
async function askAndCheck(instructions, input, schema, check) {
  let feedback = "";
  for (let attempt = 1; ; attempt++) {
    const answer = JSON.parse(await callLLM(instructions, input + feedback, schema));
    try {
      check(answer);
      return answer;
    } catch (error) {
      if (!(error instanceof RetryError) || attempt === MAX_TRIES) throw error;
      console.log(`[重寫] ${error.message}`);
      feedback = `\n\n上一次的回答沒有通過檢查，請修正後重寫：${error.message}\n如果內容不適合這種版面，例如逐字稿沒有講數字，就改用「重點表」。`;
    }
  }
}

async function makeSlides(video, pageCount) {
  checkTranscript(video);
  const input = `影片標題：${video.title}\n逐字稿：${video.transcript}`;
  const type = await classifyByVote(input);

  // 關卡 3：表裡沒有的類型，交給使用者決定
  if (!Object.hasOwn(OUTLINE_PROMPTS, type)) throw new Error("這支影片不適合做成簡報，請你自己看過再決定。");

  // 關卡 4：大綱的頁數不對、版面重複，就重寫，不用等每一頁都寫完
  const { pages: outline } = await askAndCheck(
    `${OUTLINE_PROMPTS[type]}\n頁數：${pageCount ? `剛好 ${pageCount}` : "5 到 7"} 頁。`, input, OUTLINE_SCHEMA,
    ({ pages }) => {
      if (pageCount ? pages.length !== pageCount : pages.length < MIN_PAGES) {
        throw new RetryError(`大綱有 ${pages.length} 頁，應該要${pageCount ? `剛好 ${pageCount} 頁` : `至少 ${MIN_PAGES} 頁`}。請再執行一次。`);
      }
      const repeated = pages.find(({ chart }, i) => pages.findIndex((page) => page.chart === chart) !== i);
      if (repeated) throw new RetryError(`「${repeated.chart}」版面用了兩次，每一頁要用不同的版面。請再執行一次。`);
    },
  );
  console.log(`[大綱] ${outline.map(({ title }) => title).join("、")}`);

  // 每一頁同時寫。它們看不到彼此的回答，所以每一頁都拿到整份大綱
  const writePage = ({ title, chart }, note = "") =>
    askAndCheck(
      PAGE_PROMPT, `大綱：${JSON.stringify(outline)}\n要寫的那一頁：${title}\n版面：「${chart}」，items 放 ${LAYOUTS[chart].min} 到 ${LAYOUTS[chart].max} 項。${LAYOUTS[chart].fill}\n內容不適合這個版面時，改用「重點表」（3 到 5 項，value 留空字串）。\n${input}${note}`, PAGE_SCHEMA,
      (page) => checkPages([page], video.transcript),
    );
  console.time("[寫每一頁]");
  const pages = await Promise.all(outline.map((page) => writePage(page)));
  console.timeEnd("[寫每一頁]");

  // 關卡 5：數字對不上就問使用者。要改的話只重寫那一頁，其他頁保留
  return confirmNumbers(pages, video.transcript, async (pages, index, note) =>
    pages.with(index, await writePage(outline[index], note)));
}

let drawSlide; // 用哪一種方式畫圖，由 -engine 和 -image-engine 決定

// 圖最花時間和額度，所以等所有關卡都過了才畫
async function drawAll(folder, pages) {
  console.time("[畫每一頁]");
  await Promise.all(
    pages.map(async (page, i) => {
      const start = Date.now();
      page.imageFile = `images/${String(i + 1).padStart(2, "0")}.png`;
      await drawSlide(page, i + 1, `${folder}/${page.imageFile}`);
      console.log(`第 ${i + 1} 頁：${Math.round((Date.now() - start) / 1000)} 秒`);
    }),
  );
  console.timeEnd("[畫每一頁]");
}

try {
  const args = process.argv.slice(2);
  const pageCount = takeOption(args, "pages");
  // 頁數越多，畫圖花的額度越多，所以最多 8 頁
  if (pageCount !== undefined && !/^[3-8]$/.test(pageCount)) throw new Error("-pages 只能填 3 到 8，例如 -pages 5");
  const engine = takeOption(args, "engine", "codex");
  drawSlide = await chooseEngines(engine, takeOption(args, "image-engine", engine));

  const video = await getVideo(args[0]);
  const pages = await makeSlides(video, Number(pageCount ?? 0));
  const folder = await newOutput("v4", video);
  await drawAll(folder, pages);
  for (const [i, page] of pages.entries()) await savePage(folder, i + 1, page);
  console.log(`完成：${pages.length} 頁，存在 ${folder}`);
} catch (error) {
  console.error(`流程停止：${error.message}\n這次沒有做完，所以沒有新的簡報。`);
  process.exitCode = 1;
}
