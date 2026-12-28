// v1：Prompt Chaining。逐字稿 → 大綱 → 每一頁，上一步的回答直接交給下一步。
// 執行：npm run v1 或 npm run v1:silent（在 materials/ 執行，需要 Node.js 22 以上）
import { CHART_SCHEMA, PAGE_RULE, callLLM, getVideo, newOutput, savePage } from "./shared.js";

const OUTLINE_PROMPT = `你是簡報編輯。根據英文影片的逐字稿，列出 5 到 7 頁繁體中文簡報的大綱，每頁一行：標題，和這頁要講什麼。`;

const PAGES_PROMPT = `你是簡報編輯。根據大綱寫出每一頁的繁體中文內容。
${PAGE_RULE}`;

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
        },
        required: ["title", "bullets", "chart"],
        additionalProperties: false,
      },
    },
  },
  required: ["pages"],
  additionalProperties: false,
};

async function makeSlides(video) {
  const outline = await callLLM(OUTLINE_PROMPT, `影片標題：${video.title}\n逐字稿：${video.transcript}`);
  console.log(`[大綱]\n${outline}\n`);

  const { pages } = JSON.parse(await callLLM(PAGES_PROMPT, outline, PAGES_SCHEMA));
  return pages;
}

try {
  const video = await getVideo(process.argv[2], process.argv.slice(3));
  const pages = await makeSlides(video);
  const folder = await newOutput("v1", video);
  for (const [i, page] of pages.entries()) await savePage(folder, i + 1, page);
  console.log(`完成：${pages.length} 頁，存在 ${folder}`);
} catch (error) {
  console.error(`流程停止：${error.message}`);
  process.exitCode = 1;
}
