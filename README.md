# HTML Collection

All of my HTML projects in **one repo**, so the old separate HTML repos can be archived or deleted.

## How it works

- Each project lives in its own folder under `projects/`
- The root `index.html` lists them and **prefers the local copy** when it exists
- New folders under `projects/` appear automatically (via the GitHub API)

## First-time setup – copy all the HTML files in

1. Go to the **Actions** tab of this repo
2. Select **Sync HTML Projects**
3. Click **Run workflow** → **Run workflow**
4. Wait for it to finish (it downloads every project’s `index.html` from the old repos and commits them here)

After that, every project is fully contained in this repo. You can then archive or delete the old individual repos.

## Adding a brand-new project later

1. Create `projects/my-new-game/`
2. Put your `index.html` (and any assets) inside
3. Commit & push
4. Refresh the collection page — it shows up automatically

## Live site

Enable GitHub Pages:

- Settings → Pages → Source: Deploy from branch `main` / root

Then open: [GEGE](https://imahumanthatexists.github.io/html-collection/)

## Included projects

- **iPhone Home Screen**
- **Polbie Gacha**
- **Steam Battle Cards**
- **Infinite Ping Pong**
- **Lava Dome Tag**
