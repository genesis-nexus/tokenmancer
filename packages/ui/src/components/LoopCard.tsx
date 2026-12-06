import { useEffect, useRef, useState } from 'preact/hooks';
import { fmtCr, fmtTime, fmtTok, shortModel } from '../format.js';
import { SEG, SEG_COLOR, type TooltipData, dominantCostPhrase } from '../pricing-ui.js';
import { skillMode } from '../state/skill-store.js';
import type { LoopGroup } from '../state/store.js';
import { Step } from './Step.js';
import { StepTable } from './StepTable.js';
import { ttAttr } from './TooltipLayer.js';

interface LoopCardProps {
  group: LoopGroup;
  hasInstr: boolean;
  fresh: boolean;
}

export function LoopCard({ group: g, hasInstr, fresh }: LoopCardProps) {
  const [pop, setPop] = useState(fresh);
  const [showSteps, setShowSteps] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const novice = skillMode.value === 'novice';
  useEffect(() => {
    if (!fresh) return;
    const t = setTimeout(() => setPop(false), 400);
    return () => clearTimeout(t);
  }, [fresh]);

  const maxPrompt = Math.max(...g.steps.map((s) => s.prompt || 0), 1);
  const loopCost = g.cParts.read + g.cParts.write + g.cParts.fresh + g.cParts.out;
  const outPct = loopCost > 0 ? Math.round((g.cParts.out / loopCost) * 100) : 0;
  const cachePct = g.prompt > 0 ? Math.round((g.cacheRead / g.prompt) * 100) : 0;
  const billed = g.steps.filter((s) => !s.isTool);
  const reported = billed.filter((s) => s.exact);
  const estimates = billed.filter((s) => !s.exact);
  const reportedCredits = reported.reduce((sum, step) => sum + step.aic, 0);
  const estimatedCredits = estimates.reduce((sum, step) => sum + step.aic, 0);

  const segTokens = [g.cacheRead, g.cacheWrite, g.fresh, g.completion];
  const loopTT: TooltipData = {
    t: `Estimated token cost split · ${fmtCr(loopCost)} cr`,
    rows: SEG.map(([k, label], i) => {
      const tok = segTokens[i] ?? 0;
      return [SEG_COLOR[k], label, `${fmtTok(tok)} tok · ${fmtCr(g.cParts[k])} cr`] as [
        string,
        string,
        string,
      ];
    }),
    n: `Output accounts for ${outPct}% of the rate-table estimate.`,
  };

  return (
    <div class={`loop${pop ? ' fresh' : ''}`} ref={ref}>
      <div class="loopHead">
        <div class="loopMeta">
          <span>#{g.index}</span>
          <span>{fmtTime(g.startTs)}</span>
          <span>{g.steps.length} steps</span>
          <span class="cost">
            {estimates.length > 0 ? '≈ ' : ''}
            {fmtCr(g.aic)} <small>cr</small>
          </span>
        </div>
        <div class="loopPrompt">
          {g.promptText ? (
            g.redacted ? (
              <span
                class="noPrompt redactedTag"
                title="Prompt text is redacted by default. Pass --show-prompts (web app) or enable Tokenmancer › Show Prompts (VS Code setting) to reveal it."
              >
                {/* The hash is a de-duplication tag, not information — it only
                    confuses someone who has not read the privacy docs yet. */}
                🔒 {novice ? 'Your prompt — hidden for privacy' : g.promptText}
              </span>
            ) : (
              g.promptText
            )
          ) : (
            <span class="noPrompt">[No prompt text found in the debug log for this step]</span>
          )}
        </div>
        {billed.length > 0 && (
          <div class="costBasis" aria-label="Cost sources">
            {reported.length > 0 && (
              <span>
                Log-reported <b>{fmtCr(reportedCredits)} cr</b>
              </span>
            )}
            {estimates.length > 0 && (
              <span>
                Estimated <b>{fmtCr(estimatedCredits)} cr</b>
              </span>
            )}
          </div>
        )}
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: focusable so the cost split is reachable by keyboard */}
        <div class="barHit" data-tt={ttAttr(loopTT)} tabIndex={0}>
          <div class="bar">
            {SEG.map(([k, , color]) =>
              g.cParts[k] > 0 ? (
                <i key={k} style={`width:${(g.cParts[k] / loopCost) * 100}%;background:${color}`} />
              ) : null,
            )}
          </div>
        </div>
        {novice ? (
          <p class="loopPlain">
            {billed.length === 0 ? (
              'Tool steps only.'
            ) : loopCost > 0 ? (
              <>Estimated split · {dominantCostPhrase(g.cParts)}</>
            ) : (
              'Token cost breakdown unavailable.'
            )}
          </p>
        ) : (
          <div class="loopStats">
            <span>
              in <b>{fmtTok(g.prompt)}</b> · out <b>{fmtTok(g.completion)}</b>
            </span>
            {cachePct > 0 ? (
              <span>
                cache-hit <b>{cachePct}%</b>
              </span>
            ) : null}
            <span>
              peak context <b>{fmtTok(maxPrompt)}</b>
            </span>
            {g.models.length ? <span>{g.models.map((m) => shortModel(m)).join(' · ')}</span> : null}
          </div>
        )}
      </div>

      {/* In the simple view the step list is opt-in per loop: the summary above
          is the answer, and the steps are there for the one card you get
          curious about — which is how someone works up to the detailed view. */}
      {novice && !showSteps ? (
        <button type="button" class="loopExpand" onClick={() => setShowSteps(true)}>
          ▸ Show the {g.steps.length} {g.steps.length === 1 ? 'step' : 'steps'} behind this
        </button>
      ) : (
        <div class="steps">
          <div class="step hd">
            <span class="stepNum">#</span>
            <span class="kindCol">step</span>
            <span class="sbarHit" style="padding:0">
              context window →
            </span>
            <span class="tokCol">ctx → out</span>
            <span class="costCol" style="font-weight:500">
              cr
            </span>
          </div>
          {g.steps.map((s, i) => (
            <Step key={s.id} ev={s} stepNo={i + 1} maxPrompt={maxPrompt} hasInstr={hasInstr} />
          ))}
          {novice ? (
            <button type="button" class="loopExpand" onClick={() => setShowSteps(false)}>
              ▾ Hide the steps
            </button>
          ) : (
            <StepTable group={g} />
          )}
        </div>
      )}
    </div>
  );
}
