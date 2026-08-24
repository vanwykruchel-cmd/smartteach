# Putting SmartTeach online with GitHub Pages

This gives you a real web address over HTTPS, which is what turns SmartTeach
into an **installable app** — a tester can add it to their home screen and it
opens full screen with its own icon.

You only do this once. After that, updating is drag-and-drop.

---

## What you need to know first

GitHub Pages is free, but **free Pages only works on a public repository**. That
means anyone who finds the address can read the source code.

For this test that is almost certainly fine:

- there are **no passwords, keys or secrets** anywhere in the code
- **no child's data is ever in the repository** — records live only on the
  device the app is used on
- the parent code is chosen on the device and is never in the code

If you would rather keep the code private, GitHub Pages on a private repo needs
a paid GitHub plan (about $4/month). Netlify's free tier also works from a
private repo. Neither is necessary for a one-week test.

---

## Step by step

1. Go to **github.com** and sign in.

2. Click the **+** in the top right → **New repository**.

3. Name it `smartteach` (all lowercase, no spaces). Leave it **Public**.
   Do **not** tick "Add a README". Click **Create repository**.

4. On the next page click **uploading an existing file**.

5. Open the `SmartTeach Program` folder on your computer. Select
   **everything inside it** — `index.html`, `sw.js`,
   `manifest.webmanifest`, and the `assets` folder — and drag it all onto the
   GitHub page.

   > Drag the **contents** of the folder, not the folder itself. GitHub needs
   > `index.html` sitting at the top level of the repository.

6. Wait for the uploads to finish, then click **Commit changes**.

7. Go to the **Settings** tab of the repository → **Pages** in the left sidebar.

8. Under *Build and deployment* → *Source*, choose **Deploy from a branch**.
   Set the branch to **main** and the folder to **/ (root)**. Click **Save**.

9. Wait two or three minutes, then refresh that page. It will show your address:

   ```
   https://YOUR-USERNAME.github.io/smartteach/
   ```

That is the link to send your tester.

---

## Check it worked

Open the link on a phone or tablet and confirm:

- the welcome screen appears and you can add a learner
- **iPad:** Safari → Share → *Add to Home Screen* puts a SmartTeach icon on the
  home screen, and opening it shows no browser bar
- **Android:** Chrome offers *Install app*, or Settings inside SmartTeach shows
  an **Install SmartTeach** button
- turn on aeroplane mode and open it again — you should get the SmartTeach
  "You are offline" screen with a sad face, **not** the browser's own error
  page. That is the behaviour we want: it needs a connection to be used, but
  it should say so in its own words.

---

## Updating it later

Go to the repository, click **Add file → Upload files**, drag the changed files
in, and commit. The site updates in a minute or two.

**One catch.** The app caches itself on each device so it can work offline, which
means a tester may keep seeing the old version. After any change, open `sw.js`
and bump the version line:

```js
var VERSION = 'smartteach-v1';   →   'smartteach-v2'
```

Upload that too, and every device picks up the new version next time it opens.

---

## If you would rather not use GitHub

- **Netlify Drop** — netlify.com/drop, sign in with your GitHub account, drag
  the folder on. Same result, no repository to manage.
- **The single file** — email `SmartTeach-Program.html`. Everything works and
  needs no internet at all; it just cannot be added to a home screen as an app.
