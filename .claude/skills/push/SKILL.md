---
name: push
description: Use when the user says "push" or "push when done" in Gendiesel HRIS. Commit and push to the repo already set as origin, and never set up or change anything on Render.
---

# Pushing

1. Never commit secrets: `.env`, database URLs, passwords or keys.
2. Build and test what changed.
3. Commit with the GitHub no-reply address, never a personal email:
   `git -c user.email=375500214+MLNRDEV24@users.noreply.github.com commit`.
   Then `git push` to the existing `origin`
   (https://github.com/MLNRDEV24/gendiesel_hris.git). Do not add remotes or change it.
4. Report the commit and the GitHub Actions result.

## Render

Render runs under a separate Google account, not the owner's personal Gmail: never use the
personal address to sign in or deploy. The user manages Render. Do not create or change services, Blueprints, environment
variables or deploy hooks, and do not open the Render dashboard. Pushing to `origin`
is the whole job.
