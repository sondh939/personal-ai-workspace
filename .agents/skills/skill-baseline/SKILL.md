---
name: skill-baseline
description: Record observed skill usage, measure effort, grade verified outcomes and compare per-skill baselines. Use for skill metrics, baseline skill, tần suất dùng skill, effort từng skill or độ chính xác của skill. Personal productivity and task estimates belong to other skills.
---

# Measure skill performance

Work from the project root. Use the requested inclusive local dates, defaulting to the last 30 calendar days including today. Report in Vietnamese. Use only explicitly observed runs and the workspace ledger. Do not inspect private session histories or infer activation from files, mentions or installed skills.

## Record a request

Only record when requested. For a combined request, first apply the target skills. For an existing result, use the supplied observations. Ordinary baseline reports do not record themselves. Never mix experiments into live usage.

1. Read `reports/skills/runs.md`. If absent, initialize it from the table below. One row represents one skill actually applied to one user request. Use a local date and a short request ID such as R001, incrementing within the day. Reuse the same ID for all skills in that request. Aggregate internal retries. Distinct requests get new IDs. On replay or feedback, match the original date, ID and skill, then update that row only. Clarify ambiguous matches before writing.
2. For each skill count observable, directly attributable tool calls, including failed attempts. Exclude discovery, shared setup, report generation and tracking overhead. Count one actual tool invocation per call, even if it runs several shell commands. Record elapsed seconds and total tokens only when separately measured. Never split shared totals across skills. Use `-` for missing measurements and 0 only for observed zero. Task duration estimates are unrelated.
3. Check the specific outcome against the user's acceptance criteria or the skill's validation rules. Use `pass` when all required checks succeed, `fail` for a confirmed violation and `unknown` when evidence is insufficient. Explicit user judgment takes precedence. Never substitute silence, confidence or whole-workflow success for verification of a step.
4. Record concise evidence prefixed by `check ` or `user ` for graded rows. Examples include `check exact IDs and date match` or `user missing required citation`. Use `-` when unknown. Omit prompts, raw outputs, personal data, secrets and pipe characters. Re-read and validate the ledger after edits. Keep prior entries intact.

| Date | Request | Skill | Calls | Seconds | Tokens | Verdict | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |

## Report or compare

1. Run `python3 .agents/skills/skill-baseline/scripts/baseline.py --start YYYY-MM-DD --end YYYY-MM-DD` with real dates. It prints Markdown and reads the ledger and local skill names. Use `--log PATH` only for a separate explicit dataset. Resolve invalid or duplicate rows before reporting. If Python is unavailable, apply the formulas below by hand.
2. For each skill include uses, usage share of distinct logged requests, median calls, seconds and tokens with separate sample sizes, accuracy as pass / (pass + fail), coverage as graded / uses and unknown count. Usage can overlap. Empty denominators and missing measurements are unavailable. Include skills with zero observations. Distinguish no records from no actual use.
3. Questions and previews return results only. For an explicit saved baseline, save the verified table under `reports/skills/baseline-START-END.md` using ISO dates. Include the ledger path, limitations and one actionable next measurement. Preserve previous snapshots and personal notes. Reuse an unchanged result. Use a new revision for changed data.
4. For a comparison use two named snapshots or run both periods. Compare only like measures with data, show sample sizes and percentage-point changes for rates. Flag different date spans, case mixes or grading criteria. For controlled tests keep inputs, model and criteria fixed across versions. Avoid causal claims and rankings from sparse samples.
5. Cross-check distinct requests, nonnegative effort, pass ≤ graded ≤ uses and unknown = uses − graded. Spot-check one result against its evidence. Report uncertainty and any unmeasured effort.
