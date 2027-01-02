# Working on LivLyfe

Read `docs/HANDOVER.md` before you change anything. The short version:

- Edit files in `web/`, never in `docs/index.html` or `docs/guides/`. Those are built by `python3 tools/build_web.py`.
- The allergy checker exists twice, in `scripts/shopper.py` and `web/gate.js`. Change both the same way. Never loosen it to make a test pass.
- Before you commit: `python3 tools/build_web.py --check` and `python3 -m unittest discover -s tests` (about four minutes).
- After a change people can see: `python3 tools/look.py FOLDER`, then look at the pictures.
- Pushing here doesn't update the live page. `python3 tools/publish.py "what changed"` does. Publish only when Abraham has asked for it in your own chat, then open the live address and check.
- This repo is public. No health questionnaire, private code, family details, names of testers or keys.
- Say a cart "worked" only if it was opened. Say a page is live only if you've seen it live.
- Write for a busy parent: short, plain English.
