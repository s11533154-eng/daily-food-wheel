# 🎡 今天吃什麼？Daily Food Wheel - 智慧食物決策轉盤 (v2.0 雲端資料庫版)

> 115 學年度第 1 學期｜商業設計系｜自然科學與人工智慧 期末專題  
> **班級組別**：CD000A 班，第 19 組  
> **組員名單**：11533154 陳巧芮、11533130 紀語芊、11533151 蔡沛恩、11533153 鄭家嫈  
> **正式網址**：https://daily-food-wheel.vercel.app  
> **GitHub 專案庫**：https://github.com/s11533154-eng/daily-food-wheel  

---

## ✨ v2.0 重大升級：共用雲端資料庫（Neon Postgres）

依課程指南 v1.3～v1.6 要求，菜單 CRUD 已從原本僅存在單一瀏覽器的 `localStorage` 升級為 **Vercel Serverless Function (`/api/foods`) ＋ Neon Postgres 雲端資料庫**：

- **跨裝置即時同步**：任何人在同一個正式網址新增、修改、刪除、勾選菜單，其他瀏覽器／手機重新整理後都能看到完全相同的資料。
- **資料庫連線金鑰不外洩**：`DATABASE_URL` 只放在 Vercel 伺服器環境變數，前端只呼叫 `/api/foods`。
- **防重複初始化**：透過 `food_app_meta` 標記，只在資料庫第一次建立時寫入預設菜單；之後重新部署或清空分類都不會自動重設。
- **誠實錯誤提示**：若雲端 API 或資料庫連線失敗，頁面與管理抽屜會顯示明確錯誤訊息，絕不偷偷退回本機冒充成功。
- **個人偏好分離**：只有「音效開關」與「個人本機抽籤紀錄」留在瀏覽器 `localStorage`。

---

## ☁️ Vercel 連接 Neon Postgres 設定步驟

1. 登入 Vercel → 進入 **`daily-food-wheel`** 專案。
2. 點上方 **`Storage`** → **`Browse Marketplace`**（或 **Connect Database**）。
3. 選擇 **Neon**（Serverless Postgres）→ 免費方案建立資料庫 → 連接到 `daily-food-wheel` 專案（確認環境包含 **Production**）。
4. 確認專案的 **`Settings` → `Environment Variables`** 已出現 `DATABASE_URL`。
5. 把以下更新上傳到 GitHub 的 `main` 分支（Vercel 會自動安裝 `@neondatabase/serverless` 並部署 `/api/foods`）：
   - `package.json`
   - `api/foods.js`
   - `.gitignore`
   - `index.html`
   - `app.js`
   - `README.md`
6. 部署完成後，打開 https://daily-food-wheel.vercel.app ，確認頁尾顯示綠燈 **`雲端資料庫已連線 (Neon)`**！

---

## ✅ 跨瀏覽器驗收步驟（拿滿「管理／資料功能 10 分」）

1. 打開兩個獨立環境（例如 **Chrome** 與 **Safari**，或電腦與手機）。
2. 在 **A 瀏覽器** 開啟「⚙️ 菜單管理」，新增一筆測試菜色（如：`雲端測試珍珠鬆餅`）。
3. 在 **B 瀏覽器** 重新整理，確認看得到 `雲端測試珍珠鬆餅`。
4. 在 **A 瀏覽器** 修改該筆名稱（如：`雲端測試草莓鬆餅`），在 **B 瀏覽器** 重新整理確認名稱同步更新。
5. 在 **A 瀏覽器** 刪除該筆，在 **B 瀏覽器** 重新整理確認消失。
6. 另外新增一筆保留資料，**關閉並重開瀏覽器**或清除網站資料後，確認仍能從雲端讀回（最後再清理測試資料）。
7. 截下 A／B 雙瀏覽器同步畫面放進期末簡報作為佐證！

---

## 📝 實際改善紀錄 (Changes)

1. **轉盤扇形文字自適應排版（PR #1）**：超過 10 字加上 `…`，並依扇形寬度以 `measureText` 動態縮小字體（最低 12px）。
2. **指針音效觸發精準度（PR #1）**：改用 `lastTickedBoundary` 偵測跨越扇形邊界，讓喀噠聲與轉動更同步。
3. **Google 地圖周邊搜尋優化（PR #1）**：查詢字串改為 `餐點名稱 near me`，更精準搜尋附近店家。
4. **菜單 CRUD 升級雲端資料庫（v2.0）**：移除 `localStorage` 假保存，改為 Vercel `/api/foods` ＋ Neon Postgres 雲端共用儲存與明確錯誤提示。
