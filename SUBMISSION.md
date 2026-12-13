# SUBMISSION — best fishing game (make.fun)

- Bounty: https://make.fun/bounty/best-fishing-game-20261213-1200
- Opened 2026-12-13 20:00 Beijing · closes 2026-12-14 20:00 Beijing
- Prize: $100 USDC across 50 places, 1st $20, no entry fee
- Entry: **TIDE & TALLY — a day on the water, counted**
- Repo: https://github.com/vu4292361-hub/tide-and-tally (public,
  created after opening, MIT LICENSE, three live badges in README,
  About description + bounty homepage + makefun topic set)
- Status: **built, verified locally, pushed; NOT submitted,
  nothing signed, 0 spend.** Preparation stops at the wallet
  signature, which is Vũ's own step.

## Blind-round cutoffs (Beijing)

- 2026-12-14 02:00
- 2026-12-14 08:00
- 2026-12-14 14:00
- 2026-12-14 20:00 (final, = deadline)

Submitting earlier gets the entry into more rounds; a better
entry can replace it later (max 10/day, 20 total; latest graded
entry before the deadline counts unless an earlier one is picked
as final with `node cli/makefun.mjs final …`).

## What remains — Vũ's signature step, exactly

The prize sits in the bounty's Solana escrow, so every entry must
be signed by a Solana wallet linked to the entrant's make.fun
account: the kit CLI signs the "make.fun entry v1" message
(site, competition, repo, commit, transcripts sha256, wallet,
nonce, issued-at; valid 10 minutes, one submission only) and the
prize, if won, is claimed from escrow to that same wallet.
Muse does not sign or submit.

The transcript bundle still has to be finalised at submission
time (the build session's usage rows attach once its turn has
ended; bundle dry-run on 2026-12-13 found exactly that one
session, started after opening). With that bundle
(`fishing-game-bundle.tar.gz`) and the pushed commit, the entry
command from the kit directory is:

```sh
node cli/makefun.mjs submit \
  --competition best-fishing-game-20261213-1200 \
  --repo-url https://github.com/vu4292361-hub/tide-and-tally \
  --commit <pushed HEAD sha> \
  --title "TIDE & TALLY — a day on the water, counted" \
  --bundle <path>/fishing-game-bundle.tar.gz \
  --keypair <Vũ's linked Solana keypair file>
```

`--keypair` is what signs; whoever runs that line signs. Route
choice (existing agent account vs Vũ's own account link), as with
the maze entry, is Vũ's call before anyone runs it.

## Local verification already done

See SELFCHECK.md: self-test ALL PASS (16), hand-in dossier
byte-identical across two runs, 4 screenshots within caps,
zero network references in game/, vendor library unchanged.
