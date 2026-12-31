# For Tazzu — New Year 2027

A standalone, zero-dependency New Year 2027 website celebrating every moment since **1 October 2025** (the day she texted first).

## Quick Customizations

Open `index.html` and edit the `CONFIG` and `REELS` blocks inside the `<script>` tag:

1. **Add Reels Later (`REELS` array):**
   - For a local/hosted video file (`.mp4` / `.webm`):
     ```js
     const REELS = [
       { title: "Reel 01", caption: "Favourite laugh", src: "reel1.mp4", poster: "" }
     ];
     ```
   - For an Instagram reel link:
     ```js
     const REELS = [
       { title: "Reel 01", caption: "Our vibe", url: "https://www.instagram.com/reel/YOUR_ID/" }
     ];
     ```
   - Leave `const REELS = [];` to keep the 3 clean empty 9:16 vault slots.

2. **Swap Exact First Text Lines:**
   Search for `id="chat-body"` in `index.html` and replace the 4 message bubble lines with your real 1 October 2025 messages.

3. **Sign-Off Name:**
   Search for `Always yours,` inside `id="letter-dialog"` and add your name or nickname.

## Preview Locally

Open `index.html` directly in any browser, or serve it:

```sh
python3 -m http.server 8000
```

You can also deploy the single folder directly to Vercel, Netlify, GitHub Pages, or Cloud Run.
