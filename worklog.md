# Worklog

Append-only, one entry per finished task, newest at the bottom. Read with `tail -n 40 worklog.md`, never the whole file. Format: `docs/workflow.md#the-worklog`.

## 2026-10-17 · docs(workflow): add visual roadmap, workflow, worklog, CLAUDE.md
- did: proposed data-driven visuals and model comparison; documented workflow and cost habits; started this log; CLAUDE.md symlinks AGENTS.md
- files: docs/visual-system.md docs/workflow.md worklog.md CLAUDE.md AGENTS.md .agents/skills/finish-task/SKILL.md
- open: nothing in visual-system.md is built yet; phase 1 (diagram-geometry lint) is next; .agents/hooks.json is not wired into Claude Code

## 2026-10-17 · feat(diagram): lint geometry and route edges around blocks
- did: diagram-geometry rule; layout shared by ArchDiagram and check:graph; edges avoid blocks, residuals get lanes, columns fit labels; baseline ratchet; shot --select
- files: src/lib/diagram/* scripts/checks/diagram.mjs scripts/baseline.json scripts/check.mjs
- open: nemotron-3-5-super-vl edge label baselined (other agent's file); numbers in diagram labels are warnings until model data lands

## 2026-10-17 · content(stubs): add mamba-2 and hybrid-ssm-attention stubs
- did: CI failed: committed LFM notes link to notes that only existed as uncommitted drafts; committed stubs so a clean checkout passes
- files: src/content/notes/concepts/mamba-2.mdx src/content/notes/concepts/hybrid-ssm-attention.mdx
- open: the other agent's full drafts of both notes are still staged and will replace the stubs when committed

## 2026-10-17 · feat(models): sourced model data with ModelSpec and Compare
- did: models collection (every value {v, source, where}); field vocabulary; derived KV cache/head dim/active share; ModelSpec (+diff), Compare, /compare/ page, layer pattern strips; system notes migrated off retyped Spec; trail restores horizontal panel scroll
- files: src/content/models/*.yaml src/lib/models/* src/components/viz/{ModelSpec,Compare}.astro src/pages/compare.astro scripts/checks/models.mjs
- open: Nemotron and StableHand have no model data yet (their notes are another agent's uncommitted drafts); DeepSeek-V4 and V4.1-Flash not modelled; V3.2 KV cache not derived because the DSA indexer keys aren't in the formula

## 2026-10-17 · feat(viz): generate model diagrams and layer strips from data
- did: ModelDiagram builds a system's layer block from model data (lint-checked at build); LayerStrip shows layer order; groups can name blocks; DeepSeek-V3 diagram now auto-placed with symbols instead of numbers; four LFM2.5 notes use generated diagrams
- files: src/components/viz/{ModelDiagram,LayerStrip}.astro src/lib/diagram/geometry.mjs scripts/checks/visual.mjs
- open: thinking and 2.6B notes keep their hand diagrams (they show post-training, not the block)

## 2026-10-17 · test(render): browser test for clean rendering at two widths
- did: render-clean rule; test-visual loads every page at 1280/390 px and fails on sideways scroll, text overflow/collision, tiny labels, KaTeX and script errors; --selftest plants faults; wired into pnpm run check
- files: scripts/test-visual.mjs package.json
- open: none

## 2026-10-17 · feat(checks): enforce visual-first note structure
- did: first visual within 120 words, max 400-word prose runs, every 150+ word section has a visual (errors; existing violations baselined); prose measured with components masked; MHA gets a one-head diagram and a KV-per-token calculator; system template starts from the model card; layout ties lean to centre
- files: scripts/checks/visual.mjs scripts/baseline.json src/content/notes/concepts/mha.mdx templates/notes/system.mdx
- open: baseline still lists hybrid-ssm-attention, latent-moe, nemotron-3-super, stablehand (other agent's drafts)

## 2026-10-17 · feat(hooks): run guardrails in Claude Code, check commit tree
- did: claude.mjs adapts Claude Code hook payloads and transcripts to the existing agent hooks (session start, guardrail after edits, git safety, stop gate); pre-commit also checks the index in a clean temp checkout, which reproduces the earlier CI no-dangling failure locally
- files: .claude/settings.json scripts/agent-hooks/claude.mjs scripts/check-commit.mjs .githooks/pre-commit
- open: hooks take effect in new Claude Code sessions (or after /hooks reload)

## 2026-10-17 · feat(viz): add MaskGrid, ShapeFlow and Timeline
- did: MaskGrid (restorable; MHA causal vs full, conv window vs attention), ShapeFlow (MLA squeeze/cache/expand), Timeline (models on a path with what each adds, sourced stats, layer strips); props lint; all roadmap phases done
- files: src/components/viz/{MaskGrid,ShapeFlow,Timeline}.astro scripts/checks/viz-props.mjs
- open: content backlog: Nemotron/StableHand model data after their drafts land, DeepSeek-V4/V4.1 data, baselined notes in scripts/baseline.json; dsa stub would suit a topk MaskGrid

## 2026-10-17 · feat(models): whole-model overviews and shared tokenizer notes
- did: ModelOverview draws every model from its data (text to next token, then tabs for layer, MLA/GQA/conv, dense/MoE FFN, MTP, down to projections and shapes, with a sourced symbol table); tokenizers collection with generated samples (scripts/tokenizer-samples.py); Tokenizer card, TokenizerFlow, TokenizerCompare; byte-level-bpe concept and three tokenizer notes; model-card rule requires overview and tokenizer section; geometry lint now catches labels on edges and edges through group labels
- files: src/lib/models/overview.mjs src/components/viz/{ModelOverview,Tokenizer,TokenizerFlow,TokenizerCompare}.astro src/content/tokenizers/ src/data/tokenizer-samples.json scripts/checks/models.mjs
- open: Nemotron/StableHand still need model + tokenizer data (other agent's drafts); DeepSeek-V2 has tokenizer data but its note is a stub; Mamba-2 mixer has no detail view yet

## 2026-10-17 · feat(models): real numbers in model diagrams, style guide for agents
- did: generated model views draw the model's own sizes (T × 7,168, 128 × (128 + 64), √192) with the symbol table mapping numbers back to symbols and sources; concept diagrams use symbols with a shape on every tensor box (mla, gqa, gated-short-conv, hybrid-conv-attention); MLA notation aligned to the paper (c^KV, k^R, d_h^R); AGENTS.md gains a Style section (writing, diagram style, shared symbol table); new no-shape warning for concept diagrams; PRINCIPLES visual-first thresholds now match the check
- files: src/lib/models/overview.mjs src/components/viz/ModelOverview.astro AGENTS.md PRINCIPLES.md docs/workflow.md scripts/checks/diagram.mjs templates/notes/concept.mdx .agents/skills/write-article/SKILL.md src/content/notes/concepts/{mla,gqa,gated-short-conv,hybrid-conv-attention}.mdx
- open: other agent's staged notes (latent-moe, Nemotron) should follow AGENTS.md#diagram-style when they land

## 2026-10-17 · content(nemotron): land the staged Nemotron and StableHand drafts
- did: committed the previous session's staged work: Nemotron 3 Nano/Super/3.5-Super-VL and StableHand notes, the Nemotron lineage path, their sources and fact sheets
- files: src/content/notes/{systems,concepts,paths}/ research/nemotron-facts.md research/stablehand-facts.md src/content/sources/
- open: their warnings stay: numbers in hand-drawn diagrams, missing model data for the Nemotron family, baselined prose runs

## 2026-10-17 · content(attention): write the rope, mqa and transformer-block drafts
- did: completed all 22 remaining stubs (17 concepts, 5 systems) with sourced prose and visual-first diagrams; added model data for DeepSeek-V3.2, V4 and V4.1-Flash; commits: 14279cf attention, 12b69a8 moe, edcaf3d deepseek concepts, c55d49d deepseek-v2, e9899d3 deepseek-v3-2, + v4, generative, vision, mamba-2
- files: src/content/notes/concepts/*.mdx src/content/notes/systems/deepseek-*.mdx src/content/notes/systems/nemotron-3-nano.mdx src/content/models/deepseek-*.yaml
- open: MANO vertex count and shape-vector length unverified (left out); V4/V4.1 tokenizer identical to V3's not documented, only its size; nemotron-3-nano shared-expert count differs between report and config; overview.mjs renders expert_groups 0 as "within 0 of 0 groups"

## 2026-10-17 · build(ci): replay the deploy job locally with pnpm run ci
- did: pnpm run ci checks out HEAD into a temp dir, installs with --frozen-lockfile and runs pnpm run check like deploy.yml; AGENTS.md lifecycle and finish-task skill now require it after every commit (plus gh run watch when pushing)
- files: scripts/ci-local.mjs package.json AGENTS.md .agents/skills/finish-task/SKILL.md
- open: none

## 2026-10-17 · content(lfm2): use the FFN width the model builds; V4.1-Flash total
- did: LFM2.5-350M and 1.2B set block_auto_adjust_ff_dim, so Lfm2MLP builds int(2·ff/3) rounded to 256: 4608 and 8192, not config intermediate_size 6656/12288 (now matches report Table 1 and the cards' 350M/1.17B); V4.1-Flash no longer inherits V4's 1.6T total (552B backbone + 196B Engram, report abstract)
- files: src/content/models/{lfm2-5-350m,lfm2-5-1-2b-instruct,lfm2-5-1-2b-thinking,deepseek-v4-1-flash}.yaml src/content/sources/lfm2-modeling.yaml src/content/notes/systems/lfm2-5-{350m,230m,1-2b-instruct}.mdx
- open: none

## 2026-10-17 · feat(models): parameter breakdown, weight tables, zoomable views
- did: ModelOverview gains a Parameters tab (bars per part, total vs active per token, summed from the data beside the reported totals), a weights table under each mixer/FFN tab (every matrix: shape, copies, parameters; per layer and whole stack), + badges that zoom from the stack to one layer to each sublayer, cache bytes per token on the whole-model view; ArchDiagram open prop; params-mismatch/params-inherited warnings (they found the LFM2 widths and the V4.1-Flash total); fixes 'within 0 of 0 groups'
- files: src/lib/models/params.mjs src/lib/models/overview.mjs src/components/viz/{ModelOverview,ArchDiagram}.astro scripts/checks/models.mjs AGENTS.md
- open: DSA (V4, V4.1-Flash) and the V3.2 lightning indexer projections are not counted (shapes not in data, shown as lower bound); no Mamba-2 detail view yet (no model data uses it)

## 2026-10-18 · content(minicpm-v-4-7): MiniCPM-V 4.7 (35B-A3B), tokenizer, and Gated DeltaNet model views
- did: wrote system notes and data for MiniCPM-V-4.7-35B-A3B and its 248K tokenizer (with generated samples), 9 sources, fact sheet, and gated-deltanet stub; added Gated DeltaNet (sublayer G) detail diagram, parameter counting (including gated GQA q_proj 2× output), and DeltaNet symbols to ModelOverview
- files: src/content/notes/systems/{minicpm-v-4-7-35b-a3b,minicpm-v-4-7-tokenizer}.mdx src/content/notes/concepts/gated-deltanet.mdx src/content/models/minicpm-v-4-7-35b-a3b.yaml src/content/tokenizers/minicpm-v-4-7.yaml src/content/sources/{minicpm-v-4-7-*,qwen3-5-moe-modeling,llava-uhd-v4-paper}.yaml src/lib/models/{fields,overview,params}.mjs src/components/viz/ModelOverview.astro scripts/tokenizer-samples.py src/data/tokenizer-samples.json research/minicpm-facts.md AGENTS.md
- open: stub gated-deltanet

## 2026-10-18 · feat(layout): fill wide screens, fix phone overflow
- did: root size grows 17→20px from 1600 to 2560px; note page side columns fluid, no max width, prose centred at --measure (now 39rem, not ch) with visuals widening to --mid/--wide; ArchDiagram/MaskGrid SVGs sized in rem so they grow with type; map stretches node positions sideways on wide canvases (stretch kept in its snapshot); home paths/recent, compare and sources use the width; home path tracks wrap on phones; render-clean now also runs at 2560px
- files: src/styles/global.css src/pages/{index,compare,sources}.astro src/pages/notes/[slug].astro src/components/{GlobalGraph,viz/ArchDiagram,viz/MaskGrid,viz/ModelOverview}.astro src/layouts/Base.astro scripts/test-visual.mjs AGENTS.md docs/guardrails.md
- open: StableHand and other non-LLM papers don't fit the LLM-shaped model data (no tokenizer, no next token); proposal given to owner, not built

## 2026-10-18 · feat(models): draw non-LM papers as pipelines; StableHand data
- did: model data gains kind: lm|pipeline and a sourced stages: list; new fields for input/output (input, output, seq_unit, seq_length, tokens_per_step, output_dim), causal, and sampling/conditioning (objective, sampler, sampling_steps, modulation, modulation_from, cross_inputs); X (cross-attention) sublayer; ModelOverview draws a pipeline's stages, one backbone block in sublayer order (AdaLN norms), non-causal self-attention (no cache) and cross-attention, with weights; model-card asks for a tokenizer only for lm; StableHand note now uses ModelOverview/ModelSpec/ModelDiagram plus an error-to-quality Calc; diagram width now includes right-side edges and their labels (they were clipped)
- files: src/lib/models/{fields,data,overview,params}.mjs src/content.config.ts src/components/viz/ModelOverview.astro src/lib/diagram/geometry.mjs scripts/checks/models.mjs src/content/models/stablehand.yaml src/content/notes/systems/stablehand.mdx docs/workflow.md AGENTS.md
- open: StableHand param sum is a lower bound (AdaLN, cross-attn K/V, input/output projections and the QN not sized in data); no reading path for vision/generative notes yet

## 2026-10-18 · docs(readme): add contribution rules for pull requests
- did: README Contributing section: when to open an issue first, setup, content and code rules, commit format, PR checklist (check, ci, screenshots) and what the description must say
- files: README.md
- open: PRs get no CI run (deploy.yml only runs on push to main); no PR template yet

## 2026-10-18 · content(generative-hand-motion): add vision/generative reading path
- did: new path note from the transformer block through flow matching, AdaLN, DiT and MANO to StableHand, with a Timeline; first path that ends at a non-LM pipeline
- files: src/content/notes/paths/generative-hand-motion.mdx
- open: only one system on it so far

## 2026-10-18 · build(ci): run the check on pull requests; add a PR template
- did: check.yml runs the deploy build job (frozen install, pnpm run check) on every PR to main without deploying; pull_request_template.md with the README checklist; README and guardrails mention both
- files: .github/workflows/check.yml .github/pull_request_template.md README.md docs/guardrails.md
- open: branch protection requiring the Check job is a repo setting, not set

## 2026-10-18 · docs(workflow): push to main after every task once CI passes
- did: owner asked: finishing a task now ends with git push origin main and a watched deploy run, only after pnpm run check and pnpm run ci pass; rebase and rerun ci if main moved, never force; AGENTS.md rule 13 and lifecycle, finish-task skill, session-start hook, rule title, workflow diagram, README
- files: AGENTS.md .agents/skills/finish-task/SKILL.md scripts/agent-hooks/session-start.mjs scripts/rules.mjs docs/workflow.md README.md
- open: the stop hook does not check for unpushed commits

## 2026-10-18 · content(flashmoe): add FlashMoE offloading and ML cache note
- did: wrote concept note for FlashMoE (arXiv:2601.17063v1) with SSD expert-offloading diagram, VRAM cache budget and feature-normalization calculator, 4-step Belady FFN policy stepper, sourced spec tables, fact sheet, and 6 source files; linked from moe
- files: src/content/notes/concepts/{flashmoe,moe}.mdx src/content/sources/{flashmoe-paper,belady-1966-paper,fiddler-paper,daop-paper,olmoe-paper,qwen3-report}.yaml research/flashmoe-facts.md
- open: none

## 2026-10-18 · content(vla-cpp): write vla.cpp runtime note
- did: wrote the system note for the vla.cpp runtime (arXiv:2606.08094): adapters/backends architecture, iterative vs regression heads, observation reuse, BitVLA ternary kernels, LIBERO and device latency tables, quantization costs, UR10e and horizon sweeps; 2 sources, fact sheet, stubs vla, action-chunking, observation-reuse
- files: src/content/notes/systems/vla-cpp.mdx src/content/notes/concepts/{vla,action-chunking,observation-reuse}.mdx src/content/sources/vla-cpp-{paper,repo}.yaml research/vla-cpp-facts.md
- open: repo README is ahead of the paper (extra policies, Hexagon backend); GR00T-N1.6 success gap left unexplained by the paper

## 2026-10-18 · content(vla-cpp): rewrite as an explanation, not a results dump
- did: owner found the note hard to read; rewrote around four ideas (adapter split, observation reuse, ternary kernels, precision flipping a discrete choice) with plain prose that keeps because/so; two new diagrams (ternary matmul, SmolVLA position-embedding index), a robot-loop Calc; tables now use Spec columns; fixed [[vla]] rendering as 'policy policy'; Spec gained columns/values/note; AGENTS.md Writing rules updated
- files: src/content/notes/systems/vla-cpp.mdx src/components/viz/Spec.astro AGENTS.md .agents/skills/write-article/SKILL.md
- open: other notes still pack numbers into one Spec value and could move to columns; dropped from the note: four-suite LIBERO, SimplerEnv, ALOHA runs, roofline numbers (still in research/vla-cpp-facts.md)

## 2026-10-19 · content(flowhoi): add pipeline model data, system note and sources
- did: Added FlowHOI (arXiv:2602.13444, NeurIPS 2026) fact sheet, 6 primary sources, pipeline model YAML, system note with ModelOverview/ModelSpec/ModelDiagram/Compare/Calc/Stepper/ArchDiagrams, and linked it into generative-hand-motion and stablehand.
- files: research/flowhoi-facts.md, src/content/models/flowhoi.yaml, src/content/notes/systems/flowhoi.mdx, src/content/notes/paths/generative-hand-motion.mdx, src/content/notes/systems/stablehand.mdx, src/content/sources/{flowhoi-paper,flowhoi-repo,flowhoi-hot3d-config,flowhoi-grasp-config,grab-paper,diffh2o-paper}.yaml
- open: Total parameter count is not reported in the FlowHOI paper or released configs; paper vs. code differences (gated fusion vs. App. A cross-attention, num_frames 224 cropped to 200, max_scene_points 10000 vs. 25000) are documented in the note and fact sheet.

## 2026-10-19 · content(contrastive-world-models): add concept note and rssm stub
- did: wrote Contrastive World Models (arXiv:2609.22175v1) concept note with RSSM vs InfoMax diagram, 4-step patch InfoNCE stepper, 3-objective comparison diagram, patch-scoring calculator, DMC regime spec table, fact sheet, rssm stub, and 7 sources
- files: research/contrastive-world-models-facts.md src/content/notes/concepts/{contrastive-world-models,rssm}.mdx src/content/sources/{contrastive-world-models-paper,planet-paper,dreamer-paper,cpc-paper,deep-infomax-paper,byol-paper,dbc-paper}.yaml
- open: preprint does not report exact numerical values for horizon h, patch grid M x N, loss weights lambda_1/lambda_2, EMA decay tau, or wall-clock step latencies

## 2026-10-19 · content(humanego): add pipeline model data, system note and sources
- did: Added HumanEgo (arXiv:2605.24934v3) fact sheet, pipeline model data (AXD*6 384-d decoder, 9 stages), sources, and draft system note covering visual/kinematic embodiment bridge, 29-D ICT tokens, flow-matching policy + 3 auxiliary losses, and zero-shot cross-embodiment results.
- files: research/humanego-facts.md, src/content/models/humanego.yaml, src/content/notes/systems/{humanego,flowhoi,stablehand}.mdx, src/content/sources/{humanego-paper,humanego-repo,humanego-serve-bread-config,project-aria-paper,act-paper}.yaml
- open: action-chunking and vla remain stubs; paper vs released code differences on ICT dimension (29-D vs 28-D) and auxiliary heads documented inline

## 2026-10-20 · content(bias-variance): bias-variance and double-descent notes with a live fitting lab
- did: new <BiasVariance> viz (fits many training sets in the browser via src/lib/fitlab.mjs: polynomial, ridge, k-NN, tree, RBF kernel, random forest, boosting, small MLP, Fourier features with min-norm fit); concept notes bias-variance-tradeoff (decomposition stepper, one lab per algorithm group, knob table, neural-net section) and double-descent (peak at p = n, noise and ridge sliders, sample-wise demo, deep DD table); 12 sources; 'book' source type; map pulls notes outside the main component toward the centre so a new island no longer shrinks the map
- files: src/lib/fitlab.mjs src/components/viz/{BiasVariance.astro,index.ts} src/components/GlobalGraph.astro src/content/notes/concepts/{bias-variance-tradeoff,double-descent}.mdx src/content/sources/*.yaml research/bias-variance-facts.md scripts/checks/{visual,viz-props}.mjs AGENTS.md
- open: lab data is synthetic 1-D regression, so SVM/naive Bayes/logistic regression are covered in prose and table only; the 1-D Fourier lab's second descent stays slightly above the classical minimum (said so in the note); no classification view

## 2026-10-21 · feat(conv-tokens): show the LFM2.5 short conv acting on real tokens
- did: new <ConvTokens> viz: real tokenizer tokens as columns, a chosen token's output traced to the k tokens it reads, per-channel kernel, prefill vs decode window cache, reach of stacked conv layers; added to lfm2-5-350m, linked from gated-short-conv
- files: src/components/viz/{ConvTokens.astro,index.ts} AGENTS.md src/content/notes/{systems/lfm2-5-350m,concepts/gated-short-conv}.mdx
- open: zero padding before the first token is the standard causal-conv assumption, not checked against the modeling code; only the 350M note embeds it so far

## 2026-10-21 · feat(overview): add a Follow a token tab to every model overview
- did: new token-level tab in <ModelOverview> (second, after the layer-wise Whole model view): one real sample token followed through 7 stages (tokens/ids, embedding row lookup, which positions each mixer and FFN reads, one attention head's q·k/softmax/weighted sum with the model's head sizes, what the token leaves in each cache and how it grows, dense FFN or MoE expert grid with group-limited routing, output head and next-token loss); generated from model + tokenizer data for every language model with tokenizer samples
- files: src/components/overview/TokenTrace.astro src/components/viz/ModelOverview.astro
- open: attention scores, embedding values and expert picks are deterministic made-up examples (labelled in the UI); DSA indexer key cache not counted; no keep-place test case specific to this tab (it uses the same snapshot/restore contract)

## 2026-10-21 · feat(overview): draw the token tab's attention as tensor pictures
- did: owner wanted a geometric token-level picture: new tensorpics.ts vocabulary (token = horizontal bar sized by its width, weight = gridded rectangle as tall as its input and as wide as its output with the input ghosted down its left edge, colour = which token, stripes = mix, side-by-side parts = concat, hatched = RoPE, dashed teal = cached); Embedding redrawn as one-hot x table; One head replaced by Q,K,V / Heads / Scores / Mix values / Join heads (MLA two-track latent paths, GQA grouping, K^T and V as token-coloured matrices, recoloured token after the residual, whole sequence before/after); token chips carry their colour
- files: src/components/overview/{TokenTrace.astro,tensorpics.ts}
- open: lengths use a per-model square-root scale (head stages zoomed), so concatenated parts split a bar proportionally rather than adding lengths; attention weights and the 50/50 residual blend are illustrations (labelled example); FFN/Experts, Cache and Output stages not yet redrawn in this style

## 2026-10-21 · feat(overview): show all token-tab stages at once, tokens pinned
- did: owner did not want to switch stage tabs: the Follow a token tab now stacks all stages as numbered sections; sample tabs and tokens are sticky at the top; switching token keeps the stage being read at the same screen height; snapshot is now {set, t}
- files: src/components/overview/TokenTrace.astro
- open: no keep-place test case for the sticky bar or the scroll anchoring (checked by hand with a scratch browser script)

## 2026-10-21 · feat(overview): label every tensor picture with its shape
- did: owner asked where the shapes were: every vector now shows 1 × n (with head split), every matrix rows × cols in numbers plus its row count along the right edge, and the symbol shape after each name (d × d_c, 1 × n_h·d_h, (d_h + d_h^R) × t); sequence matrices show T × d; t defined in the Scores text
- files: src/components/overview/{TokenTrace.astro,tensorpics.ts}
- open: t (tokens read = position) is a local symbol in this tab, not added to the shared symbol table

## 2026-10-21 · docs(symbols): add t, the position of the token being computed
- did: the token tab's shape labels use t (tokens read = position); added to the shared symbol table in AGENTS.md and to SYMBOLS (language models only), as the rule requires
- files: AGENTS.md src/lib/models/overview.mjs
- open: none

## 2026-10-21 · feat(engram): show hashed n-gram lookup on V4.1-Flash
- did: new <NgramLookup> viz (real tokenizer tokens, example multiplicative-XOR hash, context-aware gate) on DeepSeek-V4.1-Flash; Engram concept note, generated overview tab, and engram_* model fields
- files: src/components/viz/NgramLookup.astro src/lib/models/{fields,overview,params}.mjs src/content/notes/{concepts/engram,systems/deepseek-v4-1-flash,paths/deepseek-lineage}.mdx src/content/models/deepseek-v4-1-flash.yaml AGENTS.md
- open: hash multipliers are an example of the paper's shape, not the trained tables; Engram params excluded from paramBreakdown so the 552B backbone still matches

## 2026-10-21 · content(qwen): add open-weight flagships from 2.5 to 3.8
- did: draft system notes and model data for Qwen2.5-72B, Qwen3-235B-A22B, Qwen3.5-397B-A17B, Qwen3.6-27B and Qwen3.8-2.4T-A95B, plus three shared tokenizers and a lineage path
- files: src/content/{models,notes,sources,tokenizers}/qwen* research/qwen-facts.md scripts/tokenizer-samples.py src/data/tokenizer-samples.json
- open: Qwen3.5/3.6/3.8 training-token counts unverified (omitted); Qwen3 context disagrees (report table 128K vs card 32K native / YaRN 131K vs config 40960); Qwen3.8-27B config matches Qwen3.6-27B so the 3.8 page is the 2.4T Max-class model; gated-deltanet remains a stub

## 2026-10-21 · feat(mhc): show manifold-constrained residuals on V4
- did: concept note for mHC; V4 model fields and generated overview/layer views; Single-Pass mHC on V4.1-Flash
- files: src/content/notes/{concepts/mhc,systems/deepseek-v4,systems/deepseek-v4-1-flash,paths/deepseek-lineage}.mdx src/lib/models/{fields,overview}.mjs src/content/{models/deepseek-v4.yaml,sources/mhc-paper.yaml} ModelOverview.astro AGENTS.md
- open: TokenTrace still draws the residual as T × d (the layer input after A, not the n_hc copies)

## 2026-10-22 · feat(stats): count visits with GoatCounter and show them in the README
- did: GoatCounter script in Base (deployed host only); daily workflow rewrites a README visits section (total + top 10 pages, last 30 days); deploy ignores README-only pushes
- files: src/layouts/Base.astro scripts/readme-stats.mjs .github/workflows/{stats,deploy}.yml README.md
- open: the stats bot pushes to main daily, so pull --rebase before pushing; counting is not covered by browser tests (they run on localhost)

## 2026-10-24 · feat(motion): measured motion for trail, previews, tabs and diagrams
- did: frame-based motion tokens with measured curves (motionmaxxing); ribbon rises and bookmark drops, place notch slides in, hover card drops from its link, opened tabs land, ArchDiagram edges draw in data-flow order on first scroll-in; browser tools default to reduced motion (shot --motion opts in), keep-place test runs with motion
- files: src/styles/global.css src/scripts/{motion,trail}.ts src/layouts/Base.astro src/components/viz/ArchDiagram.astro scripts/{lib/browser,shot,test-place}.mjs AGENTS.md
- open: ModelOverview/ModelDiagram edges don't draw in yet (only ArchDiagram); linear() curves fall back to cubic-bezier in older browsers

## 2026-10-29 · feat(frames): animated diagrams, pilot on the KV cache note
- did: owner wants pictures and animation, not text: ArchDiagram frames={[...]} plays beats in a loop (blocks fade in, dots run along flow edges, one large say line per beat, pause/scrub, restorable, paused on return); <Words> folds prose behind Read the words; kv-cache rewritten as four animations + Calc with prose folded; frames linted in the fast check; keep-place test covers frame restore
- files: src/components/viz/{ArchDiagram,Words}.astro src/components/viz/index.ts src/lib/diagram/geometry.mjs src/content/notes/concepts/kv-cache.mdx scripts/test-place.mjs AGENTS.md
- open: pilot only: other notes still prose-first, owner to decide rollout; PRINCIPLES.md visual-first not updated (owner's call); reduced motion never autoplays

## 2026-10-29 · feat(live): animations from live data, layer norm and KV cache
- did: owner wants animations that explain the mechanism, not block diagrams fading in: shared beat player (src/scripts/player.ts, styles/player.css); <NormLab> (steps: distributions shift by μ and squeeze by σ with the old curve as a ghost; depth: toy stack with/without norm, softmax saturating, stream size pre/post-norm; axes: LayerNorm rows vs BatchNorm columns vs batch of one vs RMSNorm); new layer-norm note with four sources; <DecodeGrid> replaces the KV cache frames (recompute vs read, running counts, cache growing); keep-place test covers live beats
- files: src/components/viz/{NormLab,DecodeGrid}.astro src/lib/normlab.mjs src/scripts/player.ts src/styles/player.css src/content/notes/concepts/{layer-norm,kv-cache,adaln,transformer-block}.mdx src/content/sources/{layernorm,batchnorm,rmsnorm,pre-ln}-paper.yaml scripts/{test-place,checks/visual}.mjs AGENTS.md
- open: other notes still need their own live animations (next: mha, gqa, mla, rope, moe); ArchDiagram frames player not yet moved onto player.ts; PRINCIPLES.md visual-first wording unchanged

## 2026-10-29 · feat(scene): big-picture drawing under every note and a scene engine
- did: BigPicture draws where each note sits (LLM layer opened up: norm, mixer, position, cache, residual, FFN; a token dot travels to the lit part; other pipelines as rows), systems light every part their concepts touch; <Scene name> plays self-contained scene files (src/lib/scenes/*.mjs, kit.mjs helpers) with the shared player; RoPE leads with a rotating-dial scene; layer norm gains a block view (one token through one pre-norm layer)
- files: src/components/{BigPicture,viz/Scene,viz/NormLab}.astro src/lib/{bigpicture,normlab}.mjs src/lib/scenes/ src/pages/notes/[slug].astro src/content/notes/concepts/{rope,layer-norm}.mdx scripts/checks/visual.mjs AGENTS.md
- open: remaining concept notes still need scenes (in progress with subagents); no keep-place test for Scene restore yet; PRINCIPLES.md visual-first wording unchanged

## 2026-11-10 · content(audiollm): add AudioLLM system note and fix stats CI 404
- did: AudioLLM (LFM2.5-230M) system note with pipeline architecture, model data, and audio-text alignment scene; support hybrid backbones in pipeline overviews; handle GoatCounter 404 in readme-stats
- files: src/content/notes/systems/audiollm.mdx src/content/models/audiollm.yaml src/lib/scenes/audiollm-align.mjs src/content/sources/{audiollm-repo,mel-llm-paper,affinity-pooling-paper,implicit-encoders-paper,atome-paper}.yaml research/audiollm-facts.md src/components/viz/ModelOverview.astro src/lib/models/overview.mjs scripts/readme-stats.mjs scripts/lib/browser.mjs
- open: none

## 2026-11-10 · content(group-norm): add GroupNorm concept note and scenes
- did: GroupNorm concept note with 4D tensor slicing and batch/eval scenes, conditioned ResBlock diagram, norm comparisons (InstanceNorm, WeightNorm, WS, RMSNorm, AdaLN), pitfalls, and contested claims
- files: src/content/notes/concepts/{group-norm,layer-norm}.mdx src/lib/scenes/{group-axes,group-batch}.mjs src/lib/bigpicture.mjs src/content/sources/{groupnorm,instancenorm,weightnorm,weight-standardization,ddpm,bit,santurkar-bn}-paper.yaml research/group-norm-facts.md
- open: none

## 2026-11-13 · content(mha): lead with a live multi-head attention scene
- did: mha-heads scene: one query scores every word, softmax weights, values travel into each head output, three heads with different patterns, concat and W^O
- files: src/lib/scenes/mha-heads.mjs src/content/notes/concepts/mha.mdx
- open: none

## 2026-11-13 · content(gqa): lead with a key/value head merging scene
- did: gqa-share scene: KV heads mean-pool pairwise 8 to 4 to 2 to 1 (MQA), query wiring follows, cache rows shrink by n_h/n_g against a ghost MHA row
- files: src/lib/scenes/gqa-share.mjs src/content/notes/concepts/gqa.mdx
- open: none

## 2026-11-13 · content(mla): lead with a latent-cache scene
- did: mla-latent scene: h_t squeezed by W^DKV into a latent plus shared RoPE key, rows fill the cache against a ghost MHA row, W^UK/W^UV rebuild shown then folded into the query that scores latents directly
- files: src/lib/scenes/mla-latent.mjs src/content/notes/concepts/mla.mdx
- open: none

## 2026-11-13 · content(moe): lead with a top-k routing scene
- did: moe-route scene: router scores 8 experts, top-2 softmax gates, token copies flow to the chosen experts and sum by gate, five tokens build a per-expert load that drifts to a favourite
- files: src/lib/scenes/moe-route.mjs src/content/notes/concepts/moe.mdx
- open: none

## 2026-11-14 · content(transformer-block): lead with a live residual-stream scene
- did: transformer-flow scene: token residual vector flows down the stream while attention (cross-token) and FFN (per-token) compute deltas added at each + junction
- files: src/lib/scenes/transformer-flow.mjs src/content/notes/concepts/transformer-block.mdx
- open: none

## 2026-11-14 · content(mqa): lead with a shared key/value scene
- did: mqa-share scene: 8 KV heads collapse to 1 shared K and V, 3 query heads still form distinct attention patterns over the shared keys, cache shrinks n_h times against MHA ghost
- files: src/lib/scenes/mqa-share.mjs src/content/notes/concepts/mqa.mdx
- open: none

## 2026-11-14 · content(flow-matching): lead with a straight-paths and ODE scene
- did: flow-paths scene: conditional straight line x_t = (1-t)x_0 + t*x_1 with constant velocity u_t = x_1 - x_0, marginal average velocity field across crossing pairs, and 4-step Euler sampling from noise to two data modes
- files: src/lib/scenes/flow-paths.mjs src/content/notes/concepts/flow-matching.mdx
- open: none

## 2026-11-14 · content(aux-loss-free-balancing): lead with a bias-update and score-split scene
- did: bias-balance scene: batch load c_i vs c_bar nudges b_i by +/- gamma, top-2 ranks s+b while output gate g reads affinity s alone, loads settle around c_bar
- files: src/lib/scenes/bias-balance.mjs src/content/notes/concepts/aux-loss-free-balancing.mdx
- open: none

## 2026-11-14 · content(deepseek-moe): lead with a fine-grained and shared scene
- did: deepseek-moe-split scene: 4 coarse experts slice into 16 narrower experts at identical FLOPs/params (455x more combinations), then 2 become always-on shared lanes while 14 routed specialists serve each token
- files: src/lib/scenes/deepseek-moe-split.mjs src/content/notes/concepts/deepseek-moe.mdx
- open: none

## 2026-11-14 · content(mtp): lead with a multi-head prediction scene
- did: mtp-predict scene: single next-token head expands to 3 parallel future heads summing L1+L2+L3 during training, then switches to self-speculative drafting and 1-pass verification at inference
- files: src/lib/scenes/mtp-predict.mjs src/content/notes/concepts/mtp.mdx
- open: none

## 2026-11-14 · content(dsa): lead with a lightning-indexer scene
- did: dsa-index scene: 10 cached latents scored by a ReLU lightning indexer I_{t,s}, top-3 selection above threshold, and Stage 2 MLA softmax weights over survivors alone for O(L*k) core attention
- files: src/lib/scenes/dsa-index.mjs src/content/notes/concepts/dsa.mdx
- open: none

## 2026-11-14 · content(adaln): lead with an adaLN-Zero conditioning scene
- did: adaln-modulate scene: zero-init identity pass-through (gamma=1, beta=0, alpha=0), shared MLP regression of gamma/beta/alpha across all T=3 tokens in lockstep, and swapping condition c without adding tokens
- files: src/lib/scenes/adaln-modulate.mjs src/content/notes/concepts/adaln.mdx
- open: none

## 2026-11-14 · content(dit): lead with a patchify and adaLN scene
- did: dit-patches scene: 4x4 noisy latent sliced by patch size p into T=(I/p)^2 tokens, halving p quadrupling T and FLOPs at flat params, uniform-width L DiT blocks steered by adaLN-Zero, and unpatchified clean prediction
- files: src/lib/scenes/dit-patches.mjs src/content/notes/concepts/dit.mdx
- open: none

## 2026-11-14 · content(latent-moe): lead with a latent compression scene
- did: latent-moe-compress scene: W_down shrinks routed tokens from d to l=d/4 (4x lighter weight loads and comms), then expands pool N->4N and K->4K within the same all-to-all budget before one shared W_up maps back to width d; removed stale latent-moe baseline entry
- files: src/lib/scenes/latent-moe-compress.mjs src/content/notes/concepts/latent-moe.mdx scripts/baseline.json
- open: none

## 2026-11-14 · content(mhc): add a Sinkhorn doubly-stochastic scene
- did: mhc-sinkhorn scene: 4 residual copies wrapping width-d Layer F, unconstrained 4x4 B_l exploding 6-layer gain (13.8x) vs Sinkhorn-Knopp projecting rows and cols to 1.0 (1.0x norm preserved)
- files: src/lib/scenes/mhc-sinkhorn.mjs src/content/notes/concepts/mhc.mdx
- open: none

## 2026-11-14 · content(mamba-2): add recurrent state vs matrix dual scene
- did: mamba2-duality scene: fixed-size recurrent state h_t overwritten in place per token vs growing KV ghost, paired with its exact lower-triangular matrix dual Y = M X for parallel training
- files: src/lib/scenes/mamba2-duality.mjs src/content/notes/concepts/mamba-2.mdx
- open: none

## 2026-11-14 · content(gated-short-conv): add sliding window cache scene
- did: gated-short-conv-window scene: k=3 sliding cache frame advancing across tokens while evicting older entries, paired with Linear in split (B_t, h~_t, C_t), double elementwise gating, and depthwise 3-tap convolution
- files: src/lib/scenes/gated-short-conv-window.mjs src/content/notes/concepts/gated-short-conv.mdx
- open: none
## 2026-11-14 · content(engram): add O(1) hashed lookup and gate scene
- did: engram-lookup scene: suffix n-gram compression & mul-XOR hash heads jumping into K static tables, context gate passing coherent e_t and suppressing hash collisions toward zero
- files: src/lib/scenes/engram-lookup.mjs src/content/notes/concepts/engram.mdx
- open: none

## 2026-11-14 · content(hybrid-ssm-attention): add stack cache scaling scene
- did: hybrid-ssm-flow scene: 6 Mamba-2 constant-state layers plus 2 GQA anchor layers with exact distant recall arc, contrasting flat SSM floor vs linear KV growth across short and long context, and removed stale baseline.json entry
- files: src/lib/scenes/hybrid-ssm-flow.mjs src/content/notes/concepts/hybrid-ssm-attention.mdx scripts/baseline.json
- open: none

## 2026-11-14 · content(fp8-training): add per-tile scaling and FP32 promotion scene
- did: fp8-tile-scale scene: global scale outlier collapse in Tile A vs fine-grained 1xN_c tile scaling, N_c x N_c weight block scaling in FP8 Tensor Core, and FP32 CUDA Core accumulation promotion
- files: src/lib/scenes/fp8-tile-scale.mjs src/content/notes/concepts/fp8-training.mdx
- open: none

## 2026-11-14 · content(nvfp4): add two-level scaling and E2M1 bit-budget scene
- did: nvfp4-levels scene: FP32 tensor scale, FP8 per-16-value block scales, 4-bit E2M1 code quantization, and proportional 256b vs 64b+8b (4.5 b/val) storage bar
- files: src/lib/scenes/nvfp4-levels.mjs src/content/notes/concepts/nvfp4.mdx
- open: none

## 2026-11-14 · content(vision-language-connector): add pixel-shuffle and pair collapse scene
- did: vl-pixel-shuffle scene: 4x4 vision patch grid grouped into 2x2 quadrants via zero-weight pixel shuffle, learned MLP projection to d_L, and quadratic attention pair reduction from 16x16 to 4x4
- files: src/lib/scenes/vl-pixel-shuffle.mjs src/content/notes/concepts/vision-language-connector.mdx
- open: none

## 2026-11-14 · content(c-radio): add multi-teacher distillation lifecycle scene
- did: c-radio-distill scene: 3 frozen teachers (CLIP/SigLIP2, DINOv2/v3, SAM/SAM3) aligning one student backbone via adaptor heads and cosine + smooth-L1 loss, then discarding teachers and adaptors at deployment
- files: src/lib/scenes/c-radio-distill.mjs src/content/notes/concepts/c-radio.mdx
- open: none


## 2026-11-14 · content(flashmoe): add LRU vs ml_cache eviction scene
- did: flashmoe-evict scene: side-by-side toy 3-slot VRAM expert cache showing LRU evicting paused hot staple E1 while ml_cache FFN scores normalized recency/frequency to evict one-shot E9 and hit E1 on step t+1
- files: src/lib/scenes/flashmoe-evict.mjs src/content/notes/concepts/flashmoe.mdx
- open: none

## 2026-11-14 · content(mano): add shape, pose bulge, and LBS skinning scene
- did: mano-skinning scene: animates T̄ -> T̄+B_S(β) and joint regressor J(β) -> +B_P(θ) pre-bulge -> linear blend skinning W(θ) comparing smooth knuckle volume against dashed plain LBS pinch
- files: src/lib/scenes/mano-skinning.mjs src/content/notes/concepts/mano.mdx
- open: none

## 2026-11-14 · content(cwm): add pixel-loss vs patch InfoNCE scene
- did: cwm-infomax scene: contrasts Dreamer pixel decoder loss on moving background distractors against CWM's decoder-free M x N patch InfoNCE scoring [s_t, a_{t:t+h}]^T W_theta e_{m,n}(o_{t+h}) vs batch negatives
- files: src/lib/scenes/cwm-infomax.mjs src/content/notes/concepts/contrastive-world-models.mdx
- open: none

## 2026-11-14 · content(vla-cpp): add prefix observation reuse scene
- did: vla-obs-reuse scene: compares T*(P+E) naive observation recompute vs P + T*E pinned prefix cache across T=4 Euler steps and S<=H chunk execution; tightened Two kinds of action head prose to clear visual-first warning
- files: src/lib/scenes/vla-obs-reuse.mjs src/content/notes/systems/vla-cpp.mdx
- open: none

## 2026-11-14 · content(humanego): add ICT viewpoint-invariance scene
- did: humanego-ict scene: animates moving camera viewpoint cam 1 -> cam 2 shifting ^cam T_LH while ^E T_LH = T_E^{-1} T_LH stays locked in entity E's frame, plus the 29-D ICT_k token slice [tau, ^REF T_E, ^E T_LH, ^E T_RH, g]
- files: src/lib/scenes/humanego-ict.mjs src/content/notes/systems/humanego.mdx
- open: none

## 2026-11-14 · content(hybrid-conv-attention): add rolling-window vs GQA cache scene
- did: hybrid-conv-flow scene: animates LFM2's 5:3 conv-to-GQA slice showing fixed 3-slot rolling conv windows vs linearly growing KV caches across T=4..16 and total cache savings at every T
- files: src/lib/scenes/hybrid-conv-flow.mjs src/content/notes/concepts/hybrid-conv-attention.mdx
- open: none

## 2026-11-14 · content(flowhoi): add two-stage grasping & soft-inpainting scene
- did: flowhoi-two-stage scene: animates Stage 1 static-object grasp prefix (0..49, 108-D) feeding Stage 2 subsequence soft inpainting (M=0 paste x^g for tau < 0.9, bidirectional attention across t_g=49, and unmasked full-clip refinement for tau >= 0.9)
- files: src/lib/scenes/flowhoi-two-stage.mjs src/content/notes/systems/flowhoi.mdx
- open: none

## 2026-11-14 · content(stablehand): add quality-aware flow schedule scene
- did: stablehand-quality-flow scene: animates per-frame quality q̃_t driving mixed start x_0 = q̃·ȳ + (1−q̃)·ε and velocity scaling (1−q̃) across visible vs occluded hand frames
- files: src/lib/scenes/stablehand-quality-flow.mjs src/content/notes/systems/stablehand.mdx
- open: none

## 2026-11-14 · test(place): cover <Scene> restoration across bfcache and reload
- did: added 1d keep-place assertion verifying x-scene (async dynamic import + whenReady) restores its beat and pauses on return across both bfcache and reload (40/40 passing)
- files: scripts/test-place.mjs
- open: none

## 2026-11-14 · content(nemotron-3-5-super-vl): add recursive MTP scene and clear diagram overlap
- did: nemotron-mtp-recursive scene: animates single-head recursive MTP drafting (1 Attn + 1 MoE + shared LM head) and post-training MTP boosting (3.787 -> 4.612 accepted tokens at draft 7, T=1); removed overlapping 'shares' edge label and resolved baseline entry + visual-first warnings
- files: src/lib/scenes/nemotron-mtp-recursive.mjs src/content/notes/systems/nemotron-3-5-super-vl.mdx scripts/baseline.json
- open: none

## 2026-11-14 · content(nemotron-3-super): add Nano-to-Super delta scene
- did: nemotron-super-deltas scene: animates the four Nano 3 -> Super 3 upgrades (52L->88L scale gauge, 4096->1024 LatentMoE 4x projection with shared 4096, 2 shared-weight MTP layers reaching 3.45 @ draft 7, and NVFP4 + BF16/MXFP8 precision); cleared final baseline.json entry
- files: src/lib/scenes/nemotron-super-deltas.mjs src/content/notes/systems/nemotron-3-super.mdx scripts/baseline.json
- open: none

## 2026-11-14 · content(lfm2-5-350m): add training-recipe scene and model block diagram
- did: lfm25-350m-recipe scene: animates LFM2.5-350M keeping LFM2's 350M conv+GQA layout while scaling pretraining from 10T to 28T tokens, adding multi-stage RL, and lifting IFBench, CaseReportBench, and BFCLv3 by >20 pts; added <ModelDiagram model="lfm2-5-350m" /> to clear visual-first warnings
- files: src/lib/scenes/lfm25-350m-recipe.mjs src/content/notes/systems/lfm2-5-350m.mdx
- open: none

## 2026-11-14 · content(lfm2-5-230m): add compression-distillation scene and block diagram
- did: lfm25-230m-compress scene: animates LFM2.5-230M dropping two gated conv blocks (10C+6A -> 8C+6A, keeping all 6 GQA KV caches), narrowing SwiGLU width 4608 -> 2560 (350M -> 230M), and running 19T pretraining + 350M distillation + DPO + RL; added <ModelDiagram model="lfm2-5-230m" />
- files: src/lib/scenes/lfm25-230m-compress.mjs src/content/notes/systems/lfm2-5-230m.mdx
- open: none

## 2026-11-14 · content(lfm2-5-1-2b-instruct): add width-scaling and DSpark scene
- did: lfm25-12b-scale-draft scene: animates doubling width (d=1024->2048, FFN=4608->8192) and Q heads (16->32) while keeping 8 KV heads pinned (2:1->4:1 GQA), plus 28T Instruct post-training and 296M DSpark speculative decoding (~2.1x SGLang); added <ModelDiagram model="lfm2-5-1-2b-instruct" />
- files: src/lib/scenes/lfm25-12b-scale-draft.mjs src/content/notes/systems/lfm2-5-1-2b-instruct.mdx
- open: none

## 2026-11-15 · feat(audio): add AudioLab and audio processing concept note
- did: Added <AudioLab> component (live Web Audio playback, PCM sampling/quantization/clipping inspector, STFT linear-vs-log spectrogram explorer, visual terminology decoder), pure-JS DSP engine (audiolab.mjs), three <Scene> animations (audio-sampling, audio-stft, audio-linear-vs-log), five sources, and /notes/audio-processing/
- files: src/content/notes/concepts/audio-processing.mdx src/components/viz/AudioLab.astro src/lib/audiolab.mjs src/lib/scenes/audio-*.mjs src/content/sources/{shannon-1949-paper,harris-1978-windows,stevens-1937-mel,davis-1980-mfcc,whisper-paper}.yaml AGENTS.md scripts/test-place.mjs scripts/checks/visual.mjs src/lib/bigpicture.mjs src/components/viz/index.ts
- open: none

## 2026-11-19 · fix(calc): repair two broken calculators, add cache calcs to Qwen notes
- did: Calc now fails the build on unsupported props; rewrote Qwen3.5-397B and MiniCPM-V 4.7 hybrid-state calcs (default/caption/bars-array/unit were ignored, so comparison rows never rendered; MiniCPM caption 61.9 MB -> 61.4); added KV-cache-vs-weights calc to qwen2-5-72b and hybrid-state calc to qwen3-6-27b; Nemotron 3 Super precision list -> sourced Spec table (clears 362-word prose run)
- files: src/components/viz/Calc.astro src/content/notes/systems/{qwen2-5-72b,qwen3-6-27b,qwen3-5-397b-a17b,minicpm-v-4-7-35b-a3b,nemotron-3-super}.mdx
- open: DeltaNet state assumed FP32 (kernel behaviour, not a config value); nemotron-3-super still has no model data/ModelOverview

## 2026-11-19 · content(gated-deltanet): write draft with delta-rule scene
- did: filled the gated-deltanet stub: gated-delta-update scene (write / blend under linear attention / delta-rule replace / gate fade on a 3x4 state), sourced update-rule table (paper §2.1, §2.2, Eq. 10), per-token layer diagram from the Qwen3.5 code, cost diagram vs KV cache; cited mamba_ssm_dtype float32 in qwen3-6-27b and qwen3-5-397b-a17b (FP32 state no longer an assumption); added ModelDiagram to lfm2-5-2-6b-base (clears visual-first warning)
- files: src/content/notes/concepts/gated-deltanet.mdx src/lib/scenes/gated-delta-update.mjs src/content/sources/gated-deltanet-paper.yaml src/content/notes/systems/{lfm2-5-2-6b-base,qwen3-6-27b,qwen3-5-397b-a17b}.mdx
- open: paper §3.4/App. B (conv + output-gate ablations, H1/H2 hybrids) not read verbatim, so left out; layer details cited from the Qwen3.5 code instead

## 2026-11-19 · feat(overview): upgrade whole-model diagram grammar and overview header
- did: upgraded whole-model diagrams with host/decode zones, step input selector, prefill/decode shapes, slotted layer stack and caches, bidirectional state R/W arrows, tied-weight rail, and outer-left decode loop; added pinned model header strip with linked delta chips, grouped view/component tabs, and shape-coded ArchDiagram node/edge styles
- files: src/lib/diagram/geometry.mjs src/components/viz/ArchDiagram.astro src/lib/models/overview.mjs src/components/viz/ModelOverview.astro
- open: none

## 2026-11-19 · feat(kernel-svm): add KernelSvmLab and kernel-methods-and-svm note
- did: Added <KernelSvmLab> (live SMO solver, 2D draggable points/margin/support-vectors/kernels, 2D->3D rotatable feature-lift view), svmlab.mjs, two sources (boser-guyon-vapnik-1992, cortes-vapnik-1995), and /notes/kernel-methods-and-svm/
- files: src/content/notes/concepts/kernel-methods-and-svm.mdx src/components/viz/KernelSvmLab.astro src/lib/svmlab.mjs src/content/sources/{boser-guyon-vapnik-1992,cortes-vapnik-1995}.yaml AGENTS.md scripts/test-place.mjs scripts/checks/visual.mjs src/lib/bigpicture.mjs src/components/viz/index.ts
- open: none

## 2026-11-23 · content(looped-transformer): add concept note, scenes, and Dory/Inkling/GLM-5.4
- did: added looped-transformer concept note with 3 Scene animations (looped-depth, looped-kv-strategies, looped-stability), depth/KV Calc, and sourced Spec table, plus system notes for dory-1-0-4b, inkling-2-mini, and glm-5-4; iterated with Neon until satisfied
- files: src/content/notes/concepts/looped-transformer.mdx src/content/notes/systems/{dory-1-0-4b,inkling-2-mini,glm-5-4}.mdx src/lib/scenes/looped-*.mjs src/content/sources/*.yaml src/lib/bigpicture.mjs
- open: system notes use <ArchDiagram> + <Spec> without full config.json model YAML

## 2026-11-24 · feat(home): upgrade landing page layout, graph controls, and motion
- did: added hero progress pulse, GlobalGraph kind filters + Reset view + dedicated legend bar + mobile framing + role-colored hover/edge-flow animation, path cards, recent dates, topic clusters, and sticky NoteIndex
- files: src/pages/index.astro src/components/GlobalGraph.astro
- open: none

## 2026-12-10 · feat(mano): interactive 3D hand intro with HandLab
- did: added <HandLab> (control, forward-pass and PCA views over a procedural toy hand), scenes for axis-angle and knuckle collapse, smplx example and pitfall; reviewed by Opus 5.5 and Gemini 4 Neon
- files: src/components/viz/HandLab.astro src/lib/{handlab,handrender}.mjs src/lib/scenes/mano-*.mjs src/content/notes/concepts/mano.mdx src/content/sources/{hamer-paper,smplx-repo}.yaml
- open: toy mesh, blend shapes and PCA basis are not MANO's (licensed); toy axis conventions differ; MANO paper PDF not fetched, its numbers kept from the previous note

## 2026-12-10 · feat(mano): see-through 778-vertex hand with joint frames
- did: restyled HandLab after the manotorch demos the owner shared: faceted glass mesh decimated to 778 vertices with a flat wrist cut, twist/spread/bend frames on every joint, new frames view (finger tour) replacing the 2D axis-angle scene, joint sliders in the joint frame
- files: src/components/viz/HandLab.astro src/lib/{handlab,handrender}.mjs src/content/notes/concepts/mano.mdx AGENTS.md
- open: joint frames are this toy hand's definition, not manotorch's or MANO's

## 2026-12-10 · chore(worklog): log four-agent visualization pass
- did: four parallel agents, merged into main: diagram engine (typeset sub/superscripts, phone scroll cue, structured layer strips, Timeline and Compare redesign, ModelOverview zoom trail, ModelSpec fit fix); Scene player bar (play/pause/step/scrub), kit helpers, MaskGrid/AudioLab/Stepper fixes, six scenes reworked onto numbers; concept visuals in 9 notes (5 new scenes, gqa/dit calcs, transformer-block residual fix); model data + ModelOverview for nemotron-3-nano/super/3.5-super-vl, dory-1-0-4b, inkling-2-mini, Nemotron Timeline, tokenizer pipeline diagrams
- files: src/lib/diagram/* src/lib/models/* src/components/{viz,models,diagram}/* src/lib/scenes/* src/scripts/player.ts src/styles/{global,player}.css src/content/notes/** src/content/{models,sources}/*
- open: no model data for glm-5-4 (no config) or vla-cpp; Nemotron/Dory/Inkling lack tokenizer data; no fields for Mamba-2 sizes, LatentMoE width or a shared expert wider than the routed ones; derived KV per token ignores sliding windows and loops; overview drawing of single-block layers (Nemotron); Compare drops caption prop; mtp-targets n(n+1)/2 counting is the agent's own reading of §5.1; KernelSvmLab circles lift view looks collapsed; scenes not reworked: deepseek-moe-split, transformer-flow, fp8-tile-scale, mano-skinning

## 2026-12-11 · content(writing): plain-language pass over notes, scenes and UI text
- did: eight parallel agents rewrote weak prose across notes, paths, Scene say lines, component/page text and source notes (problem first, the "why" spelled out, jargon defined, number dumps split); added steppers in audiollm and contrastive-world-models; no typed links, status or slugs changed
- files: src/content/notes/** src/content/{sources,tokenizers}/* src/lib/scenes/* src/lib/audiolab.mjs src/components/** src/pages/*
- open: some added "why" sentences are uncited (nemotron-3-super/3-5-super-vl 4-bit and scaling, minicpm tokenizer vocab); suspected errors left unchanged: flashmoe.mdx LRU +21% vs optimum and cache FFN shape; nvfp4.mdx KV 4.5-bit vs FP8 table, nvfp4-levels.mjs E2M1 spacing; deepseek-v3-2 summary says V3.1, body V3; qwen3-5-tokenizer "almost twice" is ~1.6x; deepseek-v4-1-flash 20 encoder layers vs 3x6 and Engram wording; dory K values 1,2,4 vs 1-4; flowhoi.mdx grasp-error attribution; humanego.mdx ICT +62.5 compares unlike rows; vla-cpp 73% waiting vs calc ~75%; audiollm KV Calc at k>=4; contrastive InfoMax range for cheetah-run; group-norm G=min(32,C) and Qiao attribution; audio mel 2595 citation; adaln d_c clashes with shared symbols

## 2026-12-15 · content(retrieval): ORTHO-CAS project page and retrieval/finetune concept notes
- did: added the ORTHO-CAS system note (project page for the cv-aicity-track4 AI City Challenge entry) with twelve concept subpages (clip, reranking, hubness, retrieval-metrics, assignment-matching, platt-scaling, lora, dora, wise-ft, feature-orthogonalization, coreset-selection, sim2real), eighteen source YAMLs, and retrieval + finetune pipelines with PLACES entries; also made global-graph node labels clickable so the keep-place map test no longer depends on what an edge passes under
- files: src/content/notes/{concepts,systems}/* src/content/sources/* src/lib/bigpicture.mjs src/components/GlobalGraph.astro
- open: ortho-cas has no model YAML (a system, not a single model); proposal numbers transcribed from docs/proposal_ortho_cas.md of the target repo, not re-derived

## 2026-12-15 · feat(home): recently added notes and a staged map reveal
- did: new required `created` frontmatter date (backfilled for all 95 notes from each file's first git commit; set by `pnpm run new` and the templates); home page "Recently added" cards (newest written notes, hover points at the node on the map); map now settles its layout before drawing and opens with a top-down reveal (rows drop in, read-first arrows grow from the note you read first), rings + ripples on notes added in the latest week, ambient dots flowing down read-first arrows, and rows spread vertically to fill the map's height
- files: src/pages/index.astro src/components/GlobalGraph.astro src/lib/graph.ts src/content.config.ts scripts/new-note.mjs templates/notes/*.mdx AGENTS.md src/content/notes/**
- open: reveal plays once per tab session (sessionStorage); the disconnected ORTHO-CAS cluster still sits far right and widens the map
