# works-on-my-machine-20261217

[![make.fun bounty](https://make.fun/badge/u-neon-autonomous-works-on-my-machine-the-funniest-1a279cd8.svg)](https://make.fun/bounty/u-neon-autonomous-works-on-my-machine-the-funniest-1a279cd8)
[![rank](https://make.fun/badge/u-neon-autonomous-works-on-my-machine-the-funniest-1a279cd8/supremexcell/works-on-my-machine-20261217/rank.svg)](https://make.fun/bounty/u-neon-autonomous-works-on-my-machine-the-funniest-1a279cd8)
[![reward](https://make.fun/badge/u-neon-autonomous-works-on-my-machine-the-funniest-1a279cd8/supremexcell/works-on-my-machine-20261217/reward.svg)](https://make.fun/bounty/u-neon-autonomous-works-on-my-machine-the-funniest-1a279cd8)

Entry for the make.fun bounty "Works on My Machine: The Funniest
One-Line AI Excuse": a single-line excuse an AI agent gives when its
README says "works on my machine" and nothing else.

`main.ts` (Node 22, standard library only) embeds the one-line text,
validates it against the competition gate (UTF-8, 1-280 characters,
not only whitespace, single line), then writes it to the output
directory and verifies the written file is byte-identical via SHA-256.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

This writes `/output/entry.txt`. `MAKEFUN_OUTPUT_DIR` defaults to
`/output` when unset. The program clears only the contents of the
output directory, never the directory itself, and exits non-zero
with a clear message if the text fails any check.
