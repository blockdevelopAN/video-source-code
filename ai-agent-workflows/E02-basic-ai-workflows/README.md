# 三種最基本的 AI 工作流程：教材

用同一個 AI 旅遊規劃師，練習把一件工作拆給 AI：先把工作拆成步驟，再試三種接法。

## 要準備什麼

- ChatGPT 或 Claude 的帳號（免費版就可以）
- 一件你想交給 AI 的工作，用一句話寫下來（沒有的話，就用 prompt 裡的旅遊規劃師）

## 照這個順序做

| 步驟 | 要做什麼 | prompt | 實際跑的結果 |
| --- | --- | --- | --- |
| 1 | 把工作拆成步驟，看哪幾步每次都一樣 | [01 把你的工作拆成步驟](prompts/01-break-down-your-work.md) | [結果](results/01-break-down-your-work.md) |
| 2 | 串接：三段 prompt 依序貼，上一步的回答貼進下一步 | [02 提示詞串接](prompts/02-chain.md) | [結果](results/02-chain.md) |
| 3 | 路由：先分類，再用那一類專用的 prompt | [03 路由](prompts/03-route.md) | [結果](results/03-route.md) |
| 4 | 平行化：分頭問三件事，或同一題問 5 次再投票 | [04 平行化](prompts/04-parallel.md) | [結果](results/04-parallel.md) |

怎麼選：步驟前後相依，用串接；問題種類很多，用路由；幾件事彼此不相干，用分段；答案要有把握，用投票。

每個檔案裡的 prompt 都可以直接複製，檔案也寫了要看什麼。`results/` 是我用 Codex 照原樣跑出來的回覆（模型 gpt-6-luna，reasoning effort low），可以拿來對照你自己的結果。這集沒有程式。
