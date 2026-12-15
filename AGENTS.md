# Agent guide

This repo is a visual notebook for learning how ML systems are built. It is an Astro site. Notes are MDX files that link to each other, and the site builds a graph from those links.

## Start here, every task

1. Read `PRINCIPLES.md`. It is short and it explains *why* the rules below exist. The two principles that shape most work are `keep-place` (a reader can always return to the exact spot a link was clicked) and `visual-first` (show the idea before explaining it).
2. Read the end of the worklog: `tail -n 40 worklog.md`. **Never open the whole file**; it grows forever. Newest entries are at the bottom, so read upward and stop once you have enough context.
3. Run `git status` and note which changes already exist. **Those aren't yours**: another agent or the owner may be mid-task. Don't edit, stage, stash or revert them.
4. Pick the workflow skill for the job and follow it step by step:
   - `.agents/skills/write-article/SKILL.md`: write or extend a note, stub or learning path.
   - `.agents/skills/site-feature/SKILL.md`: change the site itself (components, layout, scripts, styles).
   - `.agents/skills/finish-task/SKILL.md`: **always the last step.** Check, look, commit, report.

## Rules

Each rule has an id. When `pnpm run check`, a test, a git hook or an agent hook finds a problem, it prints the id (`error [visual-first] ...`) and a `fix:` line. Re-read the rule, fix the cause, run the check again.

1. `one-idea`: **One idea per note.** If an explanation already exists in another note, link to it with `[[slug]]` and don't re-explain it. A system note (a model) explains what it combines and what is new, not the ideas it reuses.
2. `sourced-numbers`: **No unsourced numbers.** Every architecture number (layers, hidden size, expert count, head dims, token counts, speedups) comes from a paper, tech report or `config.json`, never from memory. Put numbers in `<Spec>` rows with a `source`, or cite inline with `<Cite id="..." where="§x" />`. If you can't find a primary source, leave the number out and say it's unverified.
3. `agent-status`: **Never mark a note `reviewed` or `verified`.** Agents write `stub` or `draft`. Only the human owner promotes status.
4. `no-dangling`: **Create stubs, don't leave dangling links.** If you need to link to an idea that has no note, create a stub with `pnpm run new concept <slug> "Title"`, give it a real one-sentence `summary` and its typed links, and leave the body as a placeholder.
5. `reading-order`: **`prerequisites` and `builds_on` form a DAG.** Use `related` for anything that isn't a true dependency.
6. `wikilinks`: **Link notes with `[[slug]]`**, never with a raw `/notes/...` URL. Wikilinks are checked, get hover previews and join the return trail.
7. `visual-first`: **Every written concept or system note has a visual**, placed before the prose it illustrates. The check enforces the shape: first visual within 120 words, at most 400 words of prose between visuals, every `##` section over 150 words has its own visual or table (warnings at 250-word runs, 90-word paragraphs and more than two callouts). See `PRINCIPLES.md#visual-first`.
8. `keep-place`: **Never break the return trail.** Pages render inside `Base`, interactive components are restorable, navigation uses real links. See the contract in `PRINCIPLES.md#keep-place`.
9. `template-complete`: **No `{/* TODO */}` markers left in a written note.** Templates use them as fill-in prompts; the check fails until each one is replaced.
10. `diagram-geometry`: **Diagrams must lay out cleanly.** The fast check runs the same layout code as `<ArchDiagram>` and fails on overlapping blocks, edges through blocks, edges drawn on top of each other, labels wider than their box and diagrams too wide for the column. Edges are routed around blocks automatically and blocks without `col`/`row` are placed for you, so prefer leaving positions out. Hand-drawn diagrams use symbols, never numbers (`sourced-numbers` warning), and in concept notes every tensor box shows its shape (`no-shape` warning). Generated model diagrams draw that model's real numbers from its data. See [Style](#style).
11. `render-clean`: **What renders must be clean at 390, 1280 and 2560 px.** `scripts/test-visual.mjs` (part of `pnpm run check`) loads every page with real fonts and fails on sideways page scroll, diagram text wider than its block, colliding labels, labels rendered too small, KaTeX errors and script errors. Wide content scrolls inside its own figure, never the page. Prose keeps `--measure`; visuals may widen to `--mid` or `--wide` (`src/styles/global.css`) and grow with the root size on big screens.
12. `model-card`: **A system note with model data shows the whole model and its tokenizer.** `<ModelOverview model="...">` near the top (text → tokenizer → embedding → layers → head → next token, with one tab per part drawn down to projections and tensor shapes), `<ModelSpec>` for the numbers, and a `## Tokenizer` section with `<Tokenizer model="...">`. A paper that isn't a language model (`kind: pipeline` in its data: stages around one backbone) gets the same overview drawn from its stages and needs no tokenizer; see [docs/workflow.md](docs/workflow.md#papers-that-arent-language-models). Tokenizers live in `src/content/tokenizers/` and are shared by every model that uses them; the shared tokenizer note explains how it splits text. The generated diagrams of every model are linted on each check.
13. `commit-when-done`: **Finish every task with `pnpm run check` passing, a commit of only your own files, `pnpm run ci` passing on that commit, then a push to `main` and a green deploy run.** `pnpm run ci` replays the GitHub Actions deploy job locally (clean checkout of `HEAD`, `pnpm install --frozen-lockfile`, `pnpm run check`), so a red build is caught before it is pushed, not after. Never push with a failing check. See the task lifecycle below.

### When the system corrects you

- At session start, a hook tells you the current check status and which files were already changed before you began.
- Before each of your turns, a hook may add a **Guardrail** message listing problems in files you touched. Fix them before moving on.
- When you try to finish, a stop hook blocks once if checks fail in your files, a note was promoted past `draft`, `pnpm run check` hasn't run since your last edit, or your files aren't committed. If you're intentionally stopping (for example to ask the owner a question), say so and stop again; the same reminder isn't repeated.
- `pre-commit` also checks the commit as it will land, in a clean temp checkout. A commit that only passes because it leans on someone's uncommitted files (say, a link to their draft note) is refused there instead of failing in CI.
- Some commands are refused outright: `git add -A`/`.`, `git commit -a`, `--no-verify`, `git stash`, `git reset --hard`, `git clean`, `git push --force`, `git config --global`. They either sweep up other people's work or skip the checks.
- Don't silence a check to get past it (editing `scripts/checks/`, deleting a test, lowering a threshold) unless changing that check *is* the task, and then say so in the commit message.

How all of this fits together, and how to add a new rule, is in `docs/guardrails.md`.

## Task lifecycle

1. **Orient.** `git status`; `tail -n 40 worklog.md`; read `PRINCIPLES.md` and the skill for the job.
2. **Build** with the skill, using the templates in `templates/notes/` for new notes.
3. **Check.** `pnpm run check` must pass: graph checks, full build, then the keep-place and render-clean browser tests.
4. **Look.** `pnpm run shot /notes/<slug>/` and open the PNG for anything visual you changed.
5. **Log.** Append one entry to `worklog.md` with the shell (format and command in `docs/workflow.md#the-worklog`) and stage it with your files.
6. **Commit.** Stage your files by path and commit with a conventional message (`content(mla): ...`, `feat(trail): ...`). The `commit-msg` hook enforces the format and `pre-commit` reruns the checks on staged files. Details in `.agents/skills/finish-task/SKILL.md`.
7. **Verify CI.** After committing, run `pnpm run ci`. It checks out only what is committed, installs from the lockfile and runs the full check, exactly like `.github/workflows/deploy.yml`. If it fails, fix the cause and make a new commit; never push or report a task done with a red local CI.
8. **Push.** Once `pnpm run check` and `pnpm run ci` pass, `git push origin main` (this deploys the site), then confirm the real run with `gh run watch $(gh run list --limit 1 --json databaseId -q '.[0].databaseId') --exit-status`. If the push is rejected because `main` moved, `git pull --rebase origin main`, rerun `pnpm run ci`, and push again; never force. If the deploy run fails, fix it with a new commit straight away.
9. **Report** what changed, what you committed and pushed, the local CI and deploy results, and anything unverified.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm run check` | Everything: graph checks, `astro build`, keep-place browser test, render-clean browser test. Must pass before committing. |
| `pnpm run ci` | The GitHub Actions build job, locally: clean checkout of `HEAD`, frozen-lockfile install, `pnpm run check`. Run after every commit (`--keep` keeps the temp checkout). |
| `pnpm run check:graph` | Fast content and contract checks only (well under a second). Add `--files a,b` to scope, `--json` for tools. |
| `pnpm run new <kind> <slug> "Title"` | New stub. Add `--draft` to scaffold a full note from `templates/notes/<kind>.mdx`. |
| `pnpm run shot <path>` | Screenshot a page to `.scratch/shots/`. Options: `--select <css>` (crop to each match, e.g. `figure.arch`; cheapest to look at), `--full`, `--width`, `--click <selector>`, `--out <file>`, `--motion` (run the animations; by default pages open with reduced motion so shots show the settled page). |
| `pnpm run test:place` | Just the keep-place browser test (`--shots` saves screenshots). |
| `pnpm run test:visual` | Just the render-clean browser test; pass page paths to limit it (`/notes/mla/`), `--selftest` after editing it. |
| `pnpm run dev` | Local site at http://localhost:4321/mindlessness-thingy/ |

## Layout

```
PRINCIPLES.md                 what reading here should feel like; ids cited by checks
CLAUDE.md                     symlink to this file, so Claude Code loads the same rules
worklog.md                    append-only task log, newest at the bottom; read with tail only
src/content/notes/concepts/   one idea each: mla.mdx, kv-cache.mdx
src/lib/bigpicture.mjs        where each note fits: pipelines and PLACES, drawn under every note's title
src/content/notes/systems/    a specific model or system: deepseek-v3.mdx
src/content/notes/paths/      ordered reading lists: deepseek-lineage.mdx
src/content/sources/          one YAML file per paper, report or config
src/content/models/           one YAML file per model: every value { v, source, where }
src/content/tokenizers/       one YAML file per tokenizer, shared by the models that use it
src/data/                     generated data (tokenizer samples: python3 scripts/tokenizer-samples.py)
research/                     sourced fact sheets gathered before writing (input, not published)
templates/notes/              scaffolds for concept, system and path notes
src/components/viz/           the only components notes may use
src/scripts/trail.ts          the return-to-place trail (keep-place)
scripts/check.mjs             check runner; one module per concern in scripts/checks/
scripts/rules.mjs             rule ids, titles and where each is documented
scripts/agent-hooks/          agent lifecycle hooks, wired up in .agents/hooks.json
.githooks/                    pre-commit and commit-msg (installed by pnpm install)
docs/guardrails.md            how rules, checks and hooks fit together
docs/workflow.md              the end-to-end workflow, cost habits, worklog format
docs/visual-system.md         proposal and roadmap for data-driven visuals and model comparison
```

The filename is the note's ID (slug). Slugs are kebab-case and never change once other notes link to them. Folders only reflect `kind`; moving a note between folders doesn't break links.

## Frontmatter

Checked by the `frontmatter` rule and the Zod schema in `src/content.config.ts`.

```yaml
title: Multi-head latent attention
kind: concept            # concept | system | path
summary: One sentence, under 220 characters, shown in hover previews and lists.
domains: [llm, attention]
prerequisites: [mha, kv-cache]   # must understand these first (drives "Read first")
builds_on: [gqa]                 # this is a modification of that (also counts as read-first)
contrasts_with: [mqa]            # alternative approaches worth comparing
related: []                      # loosely connected
sources: [deepseek-v2-report]    # ids from src/content/sources/
steps: []                        # path notes only: ordered slugs
status: draft                    # stub | draft | reviewed | verified
created: 2026-10-16             # day the note was first added; never changes
updated: 2026-10-16
```

`prerequisites` and `builds_on` must form a DAG; the check script rejects cycles. Use `related` for anything that isn't a true dependency.

## Components

Available in every note without imports. Full props are in each file under `src/components/viz/`. The `catalog-sync` check fails if a component exported in `src/components/viz/index.ts` is missing from this table, or if a rule id isn't documented.

| Component | Use it for |
| --- | --- |
| `<ArchDiagram>` | Hand-drawn block diagrams for concepts: data flow, what is cached. Leave out `col`/`row` and blocks are placed from the edges; edges route around blocks; groups take `blocks: [ids]`. Blocks can link to notes. (`link`), or, inside a component with views, open one (`open`, drawn with a + badge). `frames={[{ say, add, flow, hot, hide }]}` makes it an animation: blocks and edges (`'from>to'`) appear beat by beat, dots run along `flow` edges and `say` is the one short line for that beat; it loops while on screen. |
| `<AudioLab>` | Interactive audio DSP and visualization lab (`src/lib/audiolab.mjs`) with live Web Audio synthesis/playback (`waveform` view: sample rate / Nyquist, bit-depth quantization, gain clipping, zoomed PCM stems; `spectrogram` view: live STFT comparing Linear Hz · Linear `|X|`, Linear Hz · Log dB, and Mel · Log-Mel, with `N_FFT`, overlap, Hann/Rect taper, STFT scan animation, and 1D frame slice; `anatomy` view: clickable terminology decoder highlighting waveform & spectrogram patterns). |
| `<BiasVariance>` | Bias and variance measured live: many noisy training sets, one model family fit to each in the browser (`src/lib/fitlab.mjs`), the fits on the left (spread = variance, gap to the truth = bias), bias², variance, test and train error across the model's knob on the right. `models={['poly', 'knn', ...]}` gives one tab each; `controls` adds noise, n and λ sliders. |
| `<Calc>` | Sliders plus formulas, e.g. cache size as context length grows. |
| `<ConvTokens>` | A gated short convolution in token space, from a model's data and tokenizer: real tokens as columns, one row per stage of the block, a chosen token's output tracing back to the k tokens it reads (the only row that crosses tokens), one channel's own kernel, prefill vs decode (the window cache), and how far stacked conv layers reach. `model=` needs `conv_window`, `hidden_size` and a tokenizer; `samples=[...]` gives one tab per sample text. |
| `<DecodeGrid>` | Decoding one token per step, without and with a KV cache, side by side: rows are steps, columns are tokens, each cell computed again, newly computed or read from the cache, with running counts and the cache growing below. `words={[...]}` sets the 3 to 7 tokens. Loops on screen like `frames`. |
| `<NgramLookup>` | Hashed n-gram memory (Engram) on real tokenizer tokens: a chosen position's suffix n-gram, K hash heads mapping it into table slots, then a context-aware gate from the hidden state. `model=` needs `engram_heads`, `engram_head_dim`, `engram_max_ngram`, `engram_entries` and a tokenizer; `samples={[...]}` gives one tab per sample text. The hash is an example of the paper's multiplicative-XOR shape, not the trained tables. |
| `<NormLab>` | Normalization animated from live toy data, one `view` per use: `steps` (three tokens' numbers as distributions, centred by μ, scaled by σ, then γ and β, the old curve kept as a ghost), `depth` (a toy stack with and without a norm: what each sub-layer reads, one token's softmax saturating, stream size by layer for pre- and post-norm), `axes` (which numbers share one mean: LayerNorm rows, BatchNorm columns, batch of one, RMSNorm). `block` (where it sits: one token through a pre-norm layer, its numbers drawn at every stop). Loops on screen like `frames`. |
| `<MaskGrid>` | Which keys each query may read (`causal`, `window`, `topk`, `full`), several masks compared with tabs; the reader picks a query row. |
| `<Scene>` | **The default way to animate an idea.** `name="<scene>"` plays `src/lib/scenes/<scene>.mjs`: beats of state that tween in a loop while on screen, one short `say` line each, drawn by the scene's `draw()` (contract and drawing helpers in `src/lib/scenes/kit.mjs`; example `rope-rotate.mjs`). Show the mechanism happening to numbers, not boxes appearing. |
| `<ShapeFlow>` | Tensor shapes step by step, the dimension that changed highlighted. Symbols, not numbers. |
| `<Timeline>` | In a path note: the models along the path, what each adds, their layer strips and headline numbers from model data. |
| `<Stepper>` + `<Step>` | Walking through an algorithm one step at a time. |
| `<ModelSpec>` | A model's numbers from `src/content/models/<model>.yaml`, grouped, sourced, with derived rows (KV cache per token, active share). `diff` shows only what changed from the model it `extends`. System notes use this, never a retyped `<Spec>`. |
| `<ModelOverview>` | A model's whole architecture from its data: text to next token, then tabs for one layer, each mixer (MLA, GQA, gated conv) and FFN (dense, MoE) and MTP, down to projections and tensor shapes drawn with the model's real numbers, plus a table mapping each number to its symbol and source. Blocks with a + zoom into their tab; each detail tab lists its weight matrices (shape, copies, parameters) and a Parameters tab shows where the parameters live, total and active, summed from the data beside the reported totals (`src/lib/models/params.mjs`; a sum that misses the reported total is a `sourced-numbers` warning). Every system note with model data opens with it. |
| `<ModelDiagram>` | A model's layer block generated from its data: one column per mixer kind with the cache it keeps, the FFN kinds, residuals, counts from the layer pattern. Use it instead of hand-drawing a system's block. |
| `<LayerStrip>` | Where each layer type sits, one column per layer (`model=` or `models={[...]}` stacked). Essential for hybrids and dense-then-MoE stacks. |
| `<Compare>` | Models side by side from their data files; the first is the baseline and differing cells are marked. `fields={[...]}` picks rows, `onlyDiff` hides equal rows. The `/compare/` page does the same for any models. |
| `<Tokenizer>` | `model=`: a card for the model's tokenizer (kind, ids vs embedding rows, one sample and one chat turn as tokens, which models share it), linking to the tokenizer note. `id= full`: every fact, the splitting rules and the special tokens, for that note. |
| `<TokenizerFlow>` | Text becoming ids for one tokenizer, stage by stage (pre-tokenizer pieces, bytes, BPE tokens), with tabs for sample texts. Generated from the released tokenizer files. |
| `<TokenizerCompare>` | Tokens needed for the same sample texts across tokenizers, as bars. |
| `<Spec>` | Tables of numbers that aren't model fields (benchmarks, training compute). Every row needs a `source`. With several numbers per row, give each its own column (`columns` + `values`), never one packed string; `note` explains symbols under the table. |
| `<Cite>` | Inline citation of a source, with an optional location. |
| `<Callout>` | `note`, `intuition` or `pitfall` asides. Use sparingly. |
| `<Figure>` | A captioned wrapper for anything else. |
| `<HandLab>` | A 3D hand you can control, laid out like MANO's inputs (a toy hand, `src/lib/handlab.mjs`, not the licensed model): `control` view (see-through mesh with a twist/spread/bend frame on every joint, drag fingers and orbit, gestures, one joint's angles and rotation matrix, 10 shape sliders, the live θ/β numbers, copy/load JSON), `frames` view (one finger bending, spreading and twisting with its three joint frames and angles), `pipeline` view (template → shape offsets → pose corrections → skinning on the mesh), `synergy` view (rebuild a pose from k PCA numbers, error curve). |
| `<KernelSvmLab>` | Interactive SVM and kernel-methods lab (`src/lib/svmlab.mjs`): `boundary` view solves soft-margin SMO live on 2D presets or dragged/added points with kernel selector (Linear, Poly, RBF), $C$ and $\gamma$ sliders, margin contours, and support-vector halos; `lift` view shows 2D input space beside an interactive rotatable 3D feature space $\phi(x)$ where a flat plane separates non-linear classes. |
| `<Words>` | The written explanation folded behind "Read the words", placed right after the picture it explains, so a note reads as pictures first. |

Block roles in `ArchDiagram` (and bar roles in `Calc`) have fixed meanings across the whole site. Use them only for what they mean:

- `activation`: values computed per token on the fly
- `weight`: learned parameters
- `cache`: what is stored between decoding steps
- `route`: routing and gating decisions (MoE)
- `op`: operations and everything else

Raspberry (`--place`) is reserved for the reader's place (the return trail) and is never a diagram role.

Math uses `$inline$` and `$$display$$` (KaTeX). Don't use `\(...\)`.

A new interactive component must be restorable (`data-restorable` + `snapshot()`/`restore()`); see `PRINCIPLES.md#keep-place`.

## Style

Read this before writing a note or drawing a diagram. The checks catch shape and structure; these conventions are what makes notes read alike.

### Writing

- **Reader:** knows basic linear algebra and what a transformer is, but not this idea. Many readers aren't native English speakers. Don't explain matrix multiplication; do explain why a latent is cached.
- **Explain, don't report.** A note teaches how something works and why; it is not a summary of a paper's results. Each section answers one question the reader would ask, and keeps only the numbers that support the answer. A system note opens by saying what problem the system solves and the two to four ideas that make it work.
- **Order inside a section:** the problem in two or three sentences, linking whatever left it open → the visual → the intuition in plain words → the equation → what it implies (cost, tradeoff, what a model chose).
- **Sentences:** plain everyday words, one claim per sentence, active voice, no hype ("revolutionary", "simply", "just"). Keep the connectors that carry the reasoning ("because", "so", "which means", "but"): a longer sentence that says *why* beats two short ones the reader has to join. Avoid semicolons and em-dash asides that hide a second claim, idioms and metaphors ("arrives with", "pays for"), and more than two or three numbers in one sentence. Short paragraphs (under 90 words). Prefer a concrete sentence ("the cache holds 576 numbers per token") over an abstract one ("the cache is much smaller").
- **Same thing, same word.** Pick one term for each thing and keep it for the whole note ("action chunk", not also "chunk of actions" and "prediction").
- **Symbols:** define each symbol on first use in a note, in words ("$d_c$, the latent width"). Use the shared vocabulary below so the same letter means the same thing on every page.
- **Numbers:** every architecture number is cited where it appears (`<Cite>`, `<Spec>`, `<ModelSpec>`). When sources disagree, say so and prefer the released `config.json`. When you can't source a number, leave it out and write that it's unverified.
- **Claims about behaviour** (why a design works, what it costs) need a source or a visible derivation (a `<Calc>`, a formula). Mark your own reasoning as such ("this suggests…").
- **One idea per note:** reuse by linking (`[[slug]]`) on first mention in each section, never by re-explaining.

### Diagram style

Two kinds of picture, two rules for sizes:

| | Concept note (`<ArchDiagram>`, `<ShapeFlow>`) | System note (`<ModelOverview>`, `<ModelDiagram>`) |
| --- | --- | --- |
| Sizes | Symbols: `T × d`, `n_h × d_h`, `d → d_c` | That model's numbers: `T × 7,168`, `7,168 → 512` |
| Drawn by | Hand, linted | Generated from `src/content/models/<slug>.yaml`, linted |
| Where values live | Prose or a `<Spec>` with a source | The model data; the symbol table under the picture maps each number back to its symbol and source |

- **Every tensor gets its shape.** In a concept diagram, an `activation` or `cache` block's `sub` is its shape in symbols (`T × d`, `K, V: T × n_kv × d_h`), and a `weight` block's `sub` is the map it applies (`d → d_c`, `d_c → n_h·d_h`). A per-token picture may drop `T` (`h_t: d`) if the title says per token.
- **No numbers inside concept diagrams.** A small worked example ("with $n_h = 8$ and $n_g = 2$, four heads per group") goes in the caption or prose. Draw first/last of a repeated thing with symbols (`First query group`, `Query group n_g`) instead of numbering boxes.
- **Never hand-draw a model's architecture.** Fix or extend the data or `src/lib/models/overview.mjs` instead, so every model gets the improvement. Hand-drawn diagrams in a system note are for what is new and isn't architecture (a training pipeline, a data recipe); they keep numbers out of the boxes.
- **Labels:** `label` names the thing ("KV latent c^KV"), `sub` gives its shape or one short fact. Keep labels short enough that the lint doesn't complain; never shrink fonts to fit.
- **Edges:** solid for data flow, dashed for a write to a cache, an optional path or the decoding loop. Label an edge with the weight it applies (`W^DKV`) when the weight has no box of its own.
- **Roles and colours** are fixed (see the list above). Link a block to the note that explains it (`link: 'kv-cache'`).
- **Captions:** one or two sentences that say what to look at, not a restatement of the labels.
- **Look at it:** `pnpm run shot /notes/<slug>/ --select figure.arch` and open every PNG you changed.

Shared symbols (the generated symbol table, `SYMBOLS` in `src/lib/models/overview.mjs`, uses the same ones; follow the paper's notation where it has one):

| Symbol | Meaning | Symbol | Meaning |
| --- | --- | --- | --- |
| `T` | tokens in the sequence (frames in a pipeline's sample) | `d` | hidden size (residual width of one stream) |
| `V` | vocabulary / embedding rows | `L` | layers |
| `n_h` | query heads | `n_kv` | key/value heads (`n_g` groups in GQA) |
| `d_h` | head dimension | `d_v` | value head dimension |
| `d_c` | MLA KV latent width (cached) | `d_q` | MLA query latent width |
| `d_h^R` | MLA decoupled RoPE width | `c^KV`, `c^Q`, `k^R` | MLA latents and RoPE key |
| `d_ff` | dense FFN hidden size | `d_e` | expert hidden size |
| `N_r`, `K_r`, `N_s` | routed experts, routed per token, shared | `k` | conv kernel size |
| `n_qk`, `n_v` | DeltaNet Q/K and value heads | `d_qk` | DeltaNet Q/K head dimension |
| `n_tok` | tokens per step of a pipeline's input (per video frame) | `t` | position of the token being computed; under a causal mask it reads `t` tokens |
| `n` | n-gram order (suffix of n tokens) | `K_e` | Engram hash heads |
| `d_mem` | Engram hash-head width | `M_e` | Engram table entries per head |
| `n_hc` | mHC residual streams (copies of width `d`) | `t_max` | mHC Sinkhorn iterations |

A new symbol goes in this table and in `SYMBOLS` in the same commit.
