# FitLog

個人健身紀錄網頁 App：記錄每次訓練的動作、重量（kg／lb）、次數與時長，並用圖表追蹤力量進度。

- 網址：https://marvin1229.github.io/fitlog/
- 在 iPhone 用 Safari 打開，按「分享 → 加入主畫面」即可像 App 一樣使用
- 資料存在 Firebase（Cloud Firestore），用 Email／密碼登入；每個帳號只能讀寫自己的資料（users/{uid}/data/*）
- 手機上會保留離線暫存，沒網路時也能記錄，連線後自動同步

## 功能重點

- 訓練範本：常用菜單存起來，開始訓練時套用，重量帶入上一次的紀錄
- 邀請碼註冊：管理者在「設定 → 邀請碼」產生一次性邀請碼，朋友在登入畫面「用邀請碼註冊」
- 離線優先：App 與資料在手機留一份，網路不好也能直接打開，連線後自動同步

## Firestore 安全規則

把 `your-email@example.com` 換成管理者的登入 Email（全部小寫）後，貼到 Firebase 後台 → Firestore Database → 規則 → 發布。

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    // ↓↓↓ 把引號裡換成你登入 FitLog 用的 Email（全部小寫）
    function isAdmin() { return signedIn() && request.auth.token.email == 'your-email@example.com'; }
    function isMember() {
      return isAdmin() || (signedIn() && exists(/databases/$(database)/documents/members/$(request.auth.uid)));
    }

    // 訓練資料：只能讀寫自己的，而且帳號要先用邀請碼啟用
    match /users/{uid}/{document=**} {
      allow read, write: if signedIn() && request.auth.uid == uid && isMember();
    }

    // 邀請碼：管理者可以新增、查看、刪除；知道碼的人可以查這組碼能不能用
    match /invites/{code} {
      allow get: if true;
      allow list, create, delete: if isAdmin();
      allow update: if isAdmin() || (signedIn()
        && resource.data.usedBy == null
        && request.resource.data.usedBy == request.auth.uid
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['usedBy', 'usedEmail', 'usedAt'])
        && existsAfter(/databases/$(database)/documents/members/$(request.auth.uid)));
    }

    // 已啟用的帳號：只有用一組還沒被用過的邀請碼，才能把自己加進來
    match /members/{uid} {
      allow get: if signedIn() && (request.auth.uid == uid || isAdmin());
      allow list: if isAdmin();
      allow create: if signedIn() && request.auth.uid == uid
        && get(/databases/$(database)/documents/invites/$(request.resource.data.code)).data.usedBy == null
        && getAfter(/databases/$(database)/documents/invites/$(request.resource.data.code)).data.usedBy == request.auth.uid;
    }
  }
}
```
