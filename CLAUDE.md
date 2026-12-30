# TRADER — notes for Claude

Bailey's replacement for his Notion trading workspace ("My Workspace"). Single-file app on GitHub Pages.
Pages: Dashboard, Journal, Trade Log, Accounts, Settings (Playbook, Backtesting, Scenario analysis, Reports, Goals & Belt still to come).
Data lives in the browser (localStorage key `trader_data_v1`) and syncs with the private `TRADER-sync` repo (`trader-sync.json`).

## Rules (same as HQ / Jot / COACH / Ledger)
- **Never wipe or break saved data.** Keep the storage key. Data changes go in `migrate()` as steps that only add or fix.
- Version lives in TWO places: `TRADER_VERSION` in index.html and `const CACHE` on line 1 of sw.js. Bump both every push.
- Before any change: `git pull`, read recent commits (Muse may edit too). Pull again right before pushing.
- Run `node tests/run.mjs` before every push. Commit message = the version, e.g. `trader-v2`.
- Repo is PUBLIC: never commit data, backups, keys or exports. Data only ever goes in TRADER-sync.
- Bailey wants a short dot-point summary of changes + a demo/visual for big changes.

## How the maths works (keep exactly)
- R = P&L ÷ balance at open × 100 (1R = 1% of the account). Balance at open = `balOpen` if set, else Notion's `cumBal − pnl` (imported trades), else the running balance (start + capital log + P&L in time order).
- **Risk plan from 2 Dec 2026** (`data.riskSteps`, list of {id, from, base, unit}): for trades opened on/after a step's `from`, 1R = max(unit, 1% of balance at open). First step `rs-start`: base $500, unit $5 → above $500 risk is dynamic 1%, below $500 it floors at $5. If the balance falls to 10% below the base, `riskCheck()` adds a step: base = balance then, unit = 1% of it (id `rs-<limit in cents>`). Trades before 2 Dec keep the old 1%-of-balance R. Never rewrite past steps.
- Every system counts in every total (Bailey, 2 Dec 2026) so $ P&L and R line up. Trades with no system (blank or "No system") are mistakes: they need `mistake` (reflection text) and show in Trade Log → Mistakes.
- Trading errors (Bailey, 5 Dec 2026): a trade with `execErr:'Yes'` and a number in `sysR` keeps its real R in every account total (balance, Total R, loss limits, belt), but every per-system stat (Playbook, by-system tables, Reports by system, recaps) uses `sysR` — the R the system would have made if the rules were followed — and the system's $ P&L scales the same way (pnl × sysR ÷ real R). `execNote` = what went wrong. Shown in Trade Log → Mistakes.
- Risk calculator (13 Dec 2026, fee-aware buffer): suggested size = 1R ÷ (|entry − SL| + 0.12% of entry) (`CALC_BUF`), 1R = 1% of live balance floored at the plan's unit; expected loss = suggested size × |entry − SL|, plus ~0.06% of notional in fees shown separately.
- Loss limits: −3R day, −6R week (Mon–Sun), −12R month, London dates.
- Performance score = average of each score ÷ its max (Risk /3, Trade mgmt /2, Psychology /2, Plan /2, Prep /1).

## Journal
- Auto-created from `startedAt` with fixed ids so devices never duplicate: `mma-YYYY-MM-DD`, `eod-…`, `wa-<Monday>`, `wr-<Sunday>`, `ma-YYYY-MM`, `mr-YYYY-MM`.
- Due times (London): MMA 13:00, EOD 23:59 (opens 16:00), Weekly Analysis Monday 13:00, Weekly Recap Sunday 23:59, Monthly Analysis 1st, Monthly Recap last day.
- Trades/stats in each note are worked out live from the trade log, never copied in.
- News: ForexFactory weekly feed (nfs.faireconomy.media/ff_calendar_thisweek.json), USD high impact, cached 1h.

## Daily checklist (v37)
- Editable: `S.checkList` [{id,g,n,auto,ord,add,gone,at}], synced via merge3. Seeded in `migrate()` from the old `CHECK` list (same ids, so old ticks in `S.check` still count).
- An item counts on a day if `add` ≤ day < `gone`. Removing sets `gone` = today, so past daily scores never change. Never delete items from the list.

## Loss breakdown (v38)
- Any trade with R < −1.09 shows a Loss breakdown box: expected loss (1R) vs realised, split live into position size vs 1R (size×|entry−SL| − 1R), exit past SL (size×|entry−exit| − size×|entry−SL|), fees/funding/other (loss − size×|entry−exit|). Numbers are worked out live, never stored.
- Stored: `devReason` (one of DEVR) and `devNote` (what happened, from Hyperliquid). `devNote` is optional. A trade only needs filling in when `devReason` is blank AND the breakdown can't pick the main reason itself (`devNeed`); `devDismissed` hides it.

## Sizing log (v41)
- Calculator saves a snapshot per setup in `S.calcLog` (synced; id `S.calc.pid`, new id on Clear/asset change): balance, 1R + rule, buffer, full/suggested size, cut, expected loss, fees. Trades link via `planId` (set when logged from the calculator, else matched on asset + entry ±0.4% + SL ±0.2% within 36h before open). Trade drawer shows a Sizing box: R risked = size×|entry−SL| ÷ 1R, and why.

## System analysis (v43)
- SA hub has a Scenario | System switch (device-only, localStorage `trader_samode`).
- System studies live in `S.sas` with `kind:'system'` (missing kind = scenario). Fixed id `sys-<systems[].id>`, created on first open. Fields: system, sysId, version, iterations[] {id,q,variant,status,target,tableId,result,verdict,doneAt}, changelog[] {id,date,text,iterId,version}, conf {good[],bad[]} {id,text,src}, pages.data.
- Iteration results come live from its table (columns containing "base" and "variant"); verdict auto = Not enough data under 50, else +EV/−EV by variant vs baseline EV. Snapshot stored in `result` when marked Done. "Adopt" adds a changelog entry and bumps the version.
- Backtest link = S.bts with the same name (ignoring Vn). Playbook link = pbList name match.
- Scenario Findings tab: Complete study card (all answered · takeaway · reflection) sets status Done + `completedAt`; Reopen clears it.
- Collapsible sections in pages: `<details>\n<summary>Title</summary>\n\n…\n</details>`; editor shows `.tgl`, "/" → Collapsible section.

## System web (v44) — replaces versions
- No versions any more: the live rules ARE the system's Playbook page sections (entry, stop, target, management, conditions) + its confluence asides (↑ INCREASES / ↓ DECREASES).
- Web tab: live system in the middle, each iteration a node (parent = branch). Done +EV/−EV iterations without a `decision` show an approval card; Approve writes into the Playbook page (`pbSec` add-line/replace, or `pbBox`), logs a changelog entry with `prevMd` (Undo restores it, newest first), sets `decision:'approved'` and bumps `s.rev`.
- `s.rev` counts rule changes; `it.rev` = rev when it started testing. Older ones get "↻ rules changed since" + a Re-check button (new child iteration).
- Duplicate check on new ideas: word-overlap (`simScore`, Dice ≥ 0.34) vs all iterations and SA names/questions.
- NYO 5min drive V3 deleted (v45): removed from S.systems, its `it-nyov3*` ideas removed, its playbook page hidden via S.pb {deleted:true} (`pbGone`).
- Drag out from the live system (or an idea) in the web to add an idea there (`webDown`/`webPop`); short tap = select.
- Duplicate check also checks every system's playbook Adds/Removes EV lines. Playbook confluence boxes are short do/don't lines; the old long notes sit in a collapsible "Full notes behind these" under them.

- Move ideas (v46): hold an idea ~1s (ring fills) then drag; saves `it.pos` {fx,fy} as a fraction of the half-width/height from the centre. 'Reset layout' clears them. Layout nudges bubbles apart from each other, from the core and from labels (`labBox`) so nothing overlaps; child labels sit beside the bubble on the side with room.

- Idea types (v47): each new idea is Replace / Add / Remove (`type`, `part`{k,old}, `newTxt`). `part.k` = a rule section or good/bad box; `part.old` = the exact sentence/line from the playbook. +EV approval applies it (replaceLine / removeLine / add line); −EV approval offers a Removes EV line ("Don't: …" / "Keep: …"). Idea tables use columns "Current rules R" / "With change R".

## Redesign (v48, 23 Dec 2026) — live
- Menu: Desk, Journal, Trades, Systems (= Playbook + Backtests + System analysis), Research (= scenario analysis), Reports (+ `#reports/account`), Library, Goals. All old hashes still work.
- Code: the redesign sits in one block just before `/* ---------- boot ---------- */`; its CSS is at the end of `<style>` ("TRADER next"). `renderMain()` is the page router. Functions ending in `0` (openJ0, beltPage0, pbSystem0…) are older versions still wrapped by the new ones.
- Desk heading (`deskHead`): always his latest EOD lesson (he loves this), with that EOD's focus under it and a button when the MMA or EOD is due. Only a hit loss limit replaces it. Never the R left. Loss limits are their own card (`limitsCard`).
- New data (add-only): `S.news` [{id,d,t,n}] red folder markers, `S.libx` [{id,pin,folder,cv,img}] library, trade `openNow`, `pre` {ok[],n}, `S.calc.tp`. news + libx are in the `mergeAll` list.
- Open trades: `openNow:true`, no `pnl`. `trades()` skips them so they never touch R, balance or stats. They close by adding P&L, or by the nightly check (`tools/nightly.py` in TRADER-sync).
- `t.session` = the session a trade CLOSED in (his log's convention). Reports findings + heatmap use the session it was OPENED in (`sesOpen`).
- Replay candles: Hyperliquid `candleSnapshot` (public, ~5000 candles per interval), interval picked in `candles()`. Gallery uses the TradingView snapshot image, else draws candles.
- Backtest link picks the highest "Vn" table (`btFor`).
- `PREVIEW`: serving a copy of index.html from a `/preview/` path makes it read-only (no writes, no PUTs). Handy for trying big changes first.

## v49 (23 Dec 2026)
- Belt requirements check themselves (`bpAuto(x)` reads the wording: "3 month", "$N risk", "account $N", "scenario analysis"); `bpDone(x)` is the truth everywhere, `x.done` only counts for ones it can't read or with `x.manual`. Nothing is written back.
- Your day (`dayLine` + `dlDraw`): real 5m price from Hyperliquid for the chosen asset (`DCO`), refreshed every minute, session moves, trades are buttons in the row with MMA/EOD (never bars on the chart, Bailey v50); entry/exit dots only when the chart shows that asset, `nyOpen(d)` handles the US/UK clock-change weeks.
- Research hub (`saHub`): ask box (`rsFind`), a drawing per study (`rsArt`, picked by name in `RK`), headline number + bars from `s.key` {v,l,b[[label,value,hi?]],u}; without `s.key`, `rsKey` pulls them from the answers. Editable at the bottom of a study's Findings tab.

## Backtest copies (v52, 26 Dec 2026)
- "Use original backtest data" on an idea copies one of that system's backtest tables into the idea's own table (`cpPick` → `cpCols` → `cpRule` → `tgOpen`). The source is never written to. If the idea's table already has rows it warns, then uses a NEW table and keeps the old one.
- `it.copy` = {src,srcT,at,n,hide,rule}. When it exists, `itStats()` uses `cpData()`; without it, ideas are scored by column name exactly as before.
- Column jobs are on the copied table's `meta` (`id` stable, `role` r|dir|date|time|no|tag, `hid`), never guessed from names after copying. `colType` keeps them, `optRen` renames the option inside the rule too. The table has `cp:1`.
- It's a filter test: pass = every used tag column passes (`rule[colId]`: option → P/F/L/S, or number {op,v}, or 0 = not used). Baseline = all tagged trades, variant = passes. n = tagged trades, never copied rows. Halves split by date.
- `hide` null = hidden until every trade is tagged. Hiding is display only (`cpOrd`). It hides the verdict and stats too.
- Rows and `links` are parallel arrays: always sort, add and remove them together.
- Opening a row page from a copy first makes that row its own page, so the original's page can't be edited.
- Sync: `mBoth()` combines when both devices changed the same copied table (cell by cell, by column id) or the same system study (idea by idea, field by field via `mFields`).
- New column type `img`: a link, or a photo saved to TRADER-sync `img/` (`imgUp`).

## Backtest replays (v53, 26 Dec 2026)
- Every trade in a table with date, entry and stop columns gets a replay: in the tagger, and ▶ on each table row (`bvOpen`). Same player as the trade sheet (`replayHTML`, `drawTrade`). Nothing is saved.
- Backtests log no exit time. `btTry` works it out from candles: entry = the candle that closed on the logged price; losers = first touch of the stop; others = after the logged best price, the candle closing on the exit, else first touch. If it can't be worked out, no exit is marked and it says so. Never guess.
- Feeds: BTC NYO, 4H LIQ, key-level = Bybit futures. NYO ETH/SOL and 4H Trend Sweep = Binance futures. `btSolve` uses whichever closes exactly on the entry, then falls back.
- Scan timeframe comes from the trades' times (all on the hour = 1H, else 5m), never from names: an idea called "1H trend…" broke that once.
- Results hidden (`btBlind`): only candles up to the entry reach the chart, no exit, R or chart link, and the timeframe is his pick (`trader_bttf`), so nothing hints at how the trade went.

## Missed trades (v54, 27 Dec 2026)
- `S.missed` (synced, in `mergeAll`), page `#missed`, opened from the Missed trades button on Trades. Never in `S.trades`, so it can't touch balance, R, limits, belt or system stats. Keep it that way.
- Fields: id, asset, side, open (UTC like trades, or only a date when the time isn't known), system, why (Hesitation / Fear, Not Focused, Execution Error, Valid), notes, entry, sl, tp, exit, rr (typed R, only used without prices), out (Win/Loss/Breakeven when that's all he noted), scEntry = setup, scExit = result, auto (exit worked out from price), draft.
- R = (exit − entry) ÷ (entry − sl). With entry, stop and target but no exit, `msAuto` checks candles: target or stop first (both in one candle = stop).
- `draft:true` = misses found in his journal notes, shown in "from your journal that never made the log" until he adds or clears them. Not counted.
- `ms-n01…14` = his Notion log. Prices came off his own chart screenshots and were checked against Bybit. VVV was logged 10 Oct, really 16 Oct.
- EOD "Missed setups" has a button that opens the form with that day and note, then returns to the EOD.

## Trend Sweep live status (v55, 29 Dec 2026)
- Card at the top of the 4H Trend Sweep Overview (`lvCard`, `isTS`). `tsRun` is a line-by-line port of his Pine script "4H Trend Sweep Alerts" with sweep closes at 12/16/20 UTC only (`hour > 8`) and the BTC weekly 12/21 bands picking the side (v57). **Any rule change must be made in both.** Checked against the real Pine code in PineTS: same entry, stop and exit level on 35,280 candles. `tsEma` starts like Pine (nothing until n candles, then their average).
- Side rule (v57, `tsBands`, `lvBands`): BTC weekly 12 EMA above the 21 = longs only, below = shorts only, for BTC, ETH and SOL alike, closed weeks only; where price sits doesn't matter. It filters new entries, a trade already open is still followed. Bands come from Binance BTCUSDT perp weeks (same as his alerts), else Hyperliquid BTC with a yellow note. No bands = no numbers ("Can't load prices").
- Hyperliquid's own 1w candles start on Thursday, TradingView's on Monday, so `lvWeeks` builds Monday weeks from its daily candles. Don't use its 1w interval.
- Prices: Hyperliquid (same as his alerts), then Binance futures, then Bybit, with a yellow line when it falls back. Closed candles only. Loads only while the card is on screen, every minute. Anything older than 95s, late or failed is wiped and shows "Can't load prices". Prices are never saved. No all-time R on the card (Bailey): the playbook has the official numbers.
- 1,500 4H candles are enough for the same state as the full history (0 misses in 1,245 checks).
- Settings: `S.tsl` [{id:'BTC'|'ETH'|'SOL',on,at},{id:'bal',v,at}], synced. Missing = shown, $513. Read-only: no orders, no keys. `TS_RENEW` = when his TradingView alerts expire; update it when he renews.
- Backtest figure by hand: `systems[].bt` {ev,n,note} replaces "Backtest, per trade" in the system header and on the Systems page (`btRef`, `btHand`). The log and its own stats never change.

## Removes EV dots (v56)
- In any playbook's ↓ DECREASES box, strong lines use 🔴, never 🟢 (lean stays 🟡). `badDot` also shows an old 🟢 there as 🔴. Write new ones with 🔴.

## Playbook check on the size calculator (v58, 30 Dec 2026)
- Desk → Size a trade: he picks a system, its playbook "### Checklist" lines are read live (`gkRules`), and the size stays covered (`gkDraw`, `.gk`) until every line passes. Each slat of the cover is one rule. The size must never be in the page, the log form or "How this is worked out" while covered: use `gkOpen()`.
- `GKC` = lines the app checks itself, matched on their wording with numbers read from the wording. A line it doesn't recognise, or one whose prices can't load, becomes his Yes / No. `GKN` = facts shown to help with his own calls (London move, 12/21 bands), never a verdict. If he rewords a playbook line, check it still matches.
- Entry and stop lines are added from the playbook's Entry and Stop sections. "Written for a short" checklists are mirrored for longs (`gkMir`).
- "if not: wait/mark" = Wait, anything else = Not valid. He can flip any automatic result; a flip only lasts for those exact prices. His answers last 4h for that system, coin and side.
- `S.calc.sys/ck/raw` are device-only. Saved on `S.calcLog`: `sys` + `chk` {v, at, r:[[rule, result, app|me, what it saw]]}, shown on the linked trade's Rules (`gkSum`). No system = size only after "Show the size anyway".
- Prices: Hyperliquid, then Binance, then Bybit, rechecked every 20s while the card is up, so Valid turns off by itself when time runs out.
- Checked: same answer as `tsRun` on 10,180 real 4H closes (BTC, ETH, SOL); NYO and 4H LIQ against his backtest logs. `gkCheck({name,a,e,s,tp,now,live:false})` runs any past moment.
