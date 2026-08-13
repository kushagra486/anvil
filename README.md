<div align="center">

# ⚒️ Anvil

**Forge sharper prompts. Build lasting skills.**

A workshop for anyone who writes prompts or builds skills for Claude — score your work live, test it for real, and keep everything in one place.

[![Deploy to GitHub Pages](https://github.com/kushagra486/anvil/actions/workflows/deploy.yml/badge.svg)](https://github.com/kushagra486/anvil/actions/workflows/deploy.yml)
![No build step](https://img.shields.io/badge/build%20step-none-brightgreen)
![Static site](https://img.shields.io/badge/stack-HTML%20%2F%20CSS%20%2F%20JS-yellow)
![Storage](https://img.shields.io/badge/storage-localStorage-blue)

**[🔗 Live demo →](https://kushagra486.github.io/anvil/)**

</div>

<img src="assets/img/hero.png" alt="Anvil home screen — Forge sharper prompts, build lasting skills" width="100%">

## ✨ What it does

| | |
|---|---|
| 🧪 **Prompt Studio** | Write a system prompt + prompt, get a live 0–100 quality score against a checklist (clarity, examples, structured tags, format), then run it for real and see Claude's response. |
| 🛠️ **Skill Builder** | Fill in triggers, steps, and good/bad examples through a guided form and get a ready-to-use `SKILL.md` preview you can copy straight out. |
| 📚 **Library** | Everything you save lives in your own browser (`localStorage`) — no account, no server, no database. |
| 🔥 **Join the forge** | An optional signup form on the home page files a GitHub Issue in this repo — no backend required. |

<table>
<tr>
<td width="50%">
<img src="assets/img/prompt-studio.png" alt="Prompt Studio view with live scoring gauge">
<p align="center"><sub>Prompt Studio — live scoring + test runs</sub></p>
</td>
<td width="50%">
<img src="assets/img/skill-builder.png" alt="Skill Builder view with SKILL.md preview">
<p align="center"><sub>Skill Builder — guided SKILL.md generation</sub></p>
</td>
</tr>
</table>

## 📁 What's here

```
index.html                       the whole app: hero/signup + Prompt Studio + Skill Builder + Library
assets/css/style.css             design system, hero animation, all view styles
assets/js/app.js                 nav, prompt scoring, skill builder, library (stored in the visitor's browser)
assets/js/signup.js              the "Join the forge" form — posts to the GitHub Issues API
assets/js/github-config.js       placeholder template; the workflow fills in real values at deploy time
assets/img/                      screenshots used in this README
.github/workflows/deploy.yml     builds and publishes to GitHub Pages on every push to main
```

Prompts and skills saved in the app live in each visitor's own browser (`localStorage`) — there's no shared database. The one thing that *is* centralized is the signup list, which lands as Issues in this repo.

## 🚀 One-time setup

**Enable Pages via Actions**
Repo → Settings → Pages → under "Build and deployment", set Source to **GitHub Actions**.

**Create the signup token**
This is the piece that lets the "Join the forge" form file an Issue on a visitor's behalf, without asking them to log into anything.

1. GitHub → Settings (your account) → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token.
2. Resource owner: this repo's owner. Repository access: **Only select repositories** → this repo.
3. Permissions → Repository permissions → **Issues: Read and write**. Leave everything else as "No access."
4. Generate, copy the token.
5. In this repo: Settings → Secrets and variables → Actions → New repository secret.
   - Name: `SIGNUP_TOKEN`
   - Value: the token you just copied

> **Before you go further:** the deploy workflow bakes `SIGNUP_TOKEN` into the *public* JavaScript that ships to every visitor's browser, because there is no server to hide it behind. Scoping it to Issues-write-only on this one repo means the worst outcome is someone scripting fake Issues — they can't touch code, settings, or anything outside this repo. If that ever happens, revoke the token, mint a new one, update the secret, and re-run the workflow. Don't reuse this token anywhere else, and don't broaden its scope.

## 📦 Deploy

Push to `main`. The workflow will:
1. Copy the site into a `dist/` folder.
2. Replace the placeholders in `assets/js/github-config.js` with your repo's owner/name and the `SIGNUP_TOKEN` secret.
3. Publish `dist/` to GitHub Pages.

Your live URL shows up under Settings → Pages, and also in the workflow run's summary once `deploy` finishes.

If `SIGNUP_TOKEN` isn't set yet, the site still deploys fine — the form just tells visitors signup isn't wired up yet instead of erroring.

## 📬 Where signups go

Every submission creates an Issue in this repo titled `Signup: <name>`, labeled `signup`, with the email in the body. Filter by that label (or watch the repo) to see them come in. There's no dashboard beyond GitHub's own Issues list — if you outgrow that, export the Issues via the API or move to a real form backend.

## 🖥️ Local preview

No build step — just open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

The signup form won't actually save anything locally (the token placeholders are only filled in by the deploy workflow), but everything else — Prompt Studio, Skill Builder, Library — works fully offline.

---

<div align="center">
<sub>Built with plain HTML, CSS, and JavaScript. No framework, no bundler, no npm install.</sub>
</div>
