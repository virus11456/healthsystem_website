# 安心居家評鑑資料系統｜官網

長照機構評鑑 AI 輔助系統的官網首頁。純 HTML／CSS／JavaScript，不需要建置工具。

## 本機預覽

```bash
python3 -m http.server 8000
# 打開 http://localhost:8000
```

## 結構

```
index.html              首頁（所有區塊）
assets/css/style.css    樣式與響應式斷點（1024px、700px）
assets/js/main.js       互動：首屏影片、使用流程分頁、AI 草稿打字、機構選擇器、預約表單
assets/video/           hero-docs：首屏文件整理動畫（播一次停在結果）；care：照護現場（9 秒無縫循環）。皆為 Gemini 生成、無聲，webm + mp4
assets/img/             照片（AI 生成，webp）
```

## 部署

任何靜態主機都可以，例如 Cloudflare Pages 或 Vercel：根目錄就是輸出目錄，不需要 build 指令。

## 上線前待處理

- 價格、方案內容、電話、Email、地址、LINE 帳號、公司名稱都是示意用的假資料
- 資安與個資說明需換成已確認的正式內容，並補上隱私權政策、服務條款頁
- 預約表單目前只在前端驗證，不會送出資料（見 `main.js` 的 TODO）
- 照片與首屏影片是 AI 生成，建議換成合作機構的實拍
- 「登入」「免費試用」「使用手冊」「評鑑知識文章」尚無目的地
