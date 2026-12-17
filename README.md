# Code Gallery

プログラミング教室専用の作品共有サイトです。React、TypeScript、Vite、Tailwind CSS、Supabase、GitHub Pagesで動きます。

## 1. Supabaseの設定

1. [Supabase](https://supabase.com/dashboard) で新しいプロジェクトを無料プランで作ります。Regionは「Northeast Asia (Tokyo)」を選びます。
2. **SQL Editor** を開き、`supabase/schema.sql` の中身をすべて貼りつけて1回だけ実行します。テーブル、RLS、非公開の写真用バケットがまとめて作られます。
3. **Authentication → Sign In / Providers** を次のように設定します。
   - **Allow new users to sign up**：オン（招待コードがない登録はデータベース側で拒否されます）
   - **Allow anonymous sign-ins**：オフ
   - **Email**：オン
   - Emailの中の **Confirm email**：オフ（ログインID方式のため、確認メールは使いません）
   - Emailの中の **Minimum password length**：8
4. **Authentication → Rate Limits** で、登録とログインの回数制限を確認します。教室の全員が同じWi-Fiから一度にログインする場合は、人数に合わせて増やします。
5. 次の2つを控えます。
   - Project URL（`https://xxxx.supabase.co`）
   - **Settings → API Keys** の Publishable key（`sb_publishable_...`）

Secret key（`sb_secret_...`）と `service_role` キーは使いません。設定するとビルドが止まります。

## 2. GitHub Pagesへの公開

1. GitHubでリポジトリを作り、このフォルダの中身を `main` ブランチに入れます。無料プランのGitHub Pagesでは、リポジトリをPublicにします。
2. **Settings → Pages → Source** で **GitHub Actions** を選びます。
3. **Settings → Secrets and variables → Actions → Variables** に次の2つを追加します。

   | 名前 | 値 |
   | --- | --- |
   | `VITE_SUPABASE_URL` | Project URL |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable key |

4. **Actions → Deploy to GitHub Pages → Run workflow** を実行します。これ以降は `main` に変更を入れるたびに自動で公開されます。

## 3. 最初の先生を登録

1. SupabaseのSQL Editorで次を実行し、表示された10文字のコードを控えます。コードは1人用で、期限は1日です。

   ```sql
   select private.create_teacher_code();
   ```

2. 公開したサイトの「招待コードで新しく登録する」から登録します。このコードで登録した人は、承認なしで先生になります。

## 4. 生徒の招待と承認

1. **管理 → 招待** で、名前メモを入れて1人に1つずつコードを作り、招待リンクを生徒に渡します。名前メモは先生だけに見え、**管理 → ユーザー** であとから編集できます。
2. 生徒がニックネーム、ログインID、パスワードを決めて登録します。
3. **管理 → ユーザー** で「承認する」を押すと、生徒が利用できるようになります。

生徒がパスワードを忘れたときは、**管理 → ユーザー → パスワードを作りなおす** を使います。先生が忘れたときは、SQL Editorで次を実行します。

```sql
select private.set_password('ログインID', '新しいパスワード');
```

## 5. 無料枠

| 項目 | Supabase無料プランの上限 | 確認する場所 |
| --- | --- | --- |
| 写真の保存容量 | 1GB | 管理 → 使用容量 |
| データベース | 500MB | 管理 → 使用容量 |
| 月間利用者 | 50,000人 | 管理 → 使用容量（30日以内にログインした人数の目安） |
| 通信量 | 5GB（ほかにキャッシュ分5GB） | SupabaseのUsage |

無料プランのプロジェクトは、1週間使われないと一時停止します。止まったときは、Supabaseのダッシュボードから再開します。

## 6. 自分のパソコンで動かす

Node.js 22以上が必要です。

```sh
npm install
cp .env.example .env.local
npm run dev
```

`.env.local` にはProject URLとPublishable keyを入れます。
