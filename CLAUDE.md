# Elementa

Start with `docs/HANDOFF.md` (state, decisions, what is next) and `CONTRACT.md` (rules and module APIs).

- No build step and no dependencies to run it: `python3 serve.py`. Only after changing `src/screens/sandbox/engine.cpp`, run `tools/build-engine.sh` (needs clang and lld) and commit the new `engine.wasm`.
- Run every `*.test.mjs` with node before committing, and look at the result in a real browser.
- Work on the working branch named in the handoff. Update `main` (the live site) only when the owner says so.
- Keep `docs/HANDOFF.md` current: add finished work to the log and remove what is done from the list.
