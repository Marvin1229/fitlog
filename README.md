# FitLog

個人健身紀錄網頁 App：記錄每次訓練的動作、重量（kg／lb）、次數與時長，並用圖表追蹤力量進度。

- 網址：https://marvin1229.github.io/fitlog/
- 在 iPhone 用 Safari 打開，按「分享 → 加入主畫面」即可像 App 一樣使用
- 資料存在 Firebase（Cloud Firestore），用 Email／密碼登入；每個帳號只能讀寫自己的資料（users/{uid}/data/*）
- 手機上會保留離線暫存，沒網路時也能記錄，連線後自動同步

## Firestore 安全規則

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```
