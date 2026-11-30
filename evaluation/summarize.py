"""Write a reviewable local report from saved evidence, without new inference."""
import hashlib
import json
from collections import Counter
from pathlib import Path
from training.train import ROOT, load
from evaluation.scoring import grounded_metrics


def summarize():
    path=ROOT/'reports/heldout-bedrock-paced.json'
    if not path.exists(): raise RuntimeError('paced live run is not complete')
    r=json.loads(path.read_text());s=r['screening'];c=r['contextual']
    truth={x['id']:x for x in load('heldout')}
    grounded=grounded_metrics(list(truth.values()),r['events'])
    missing_action=[e['conversationId'] for e in r['events']
        if truth[e['conversationId']]['labels']['risk'] and
        truth[e['conversationId']]['labels']['firstQualifyingActionTurn'] not in e['turnIds']]
    missed=[t['id'] for t in r['threads'] if t['risk'] and not t['offered']]
    no_alert=[t['id'] for t in r['threads'] if t['risk'] and t['offered'] and not t['warned']]
    slices={}
    for name in ('subtle','accentless'):
        items=[t for t in r['threads'] if name in t['slices'] and t['risk']]
        slices[name]=dict(risky=len(items),triggered=sum(t['offered'] for t in items),warned=sum(t['warned'] for t in items))
    audit=dict(groundedContextual=grounded,stage1Misses=missed,offeredWithoutAlert=no_alert,
        previewsBeforeRequestedAction=missing_action,
        states=dict(Counter(e['state'] for e in r['events'])),
        sliceCounts=slices,cooldownDelayedOffers=s['cooldownDelayedOffers'],
        inputTokens=sum(e.get('usage',{}).get('inputTokens',0) for e in r['events']),
        outputTokens=sum(e.get('usage',{}).get('outputTokens',0) for e in r['events']))
    (ROOT/'reports/error-analysis.json').write_text(json.dumps(audit,indent=2)+'\n')
    lines=['# Screening evaluation v1','',
        'Frozen model and corpus hashes match the development selection. Live inference used local AWS credentials through the SDK, not the independently hosted product endpoint. No tools were configured. All input was fictional. The first unpaced run is preserved separately; transport pacing changed, with no model, threshold or prompt tuning on held-out results.','',
        '| Measure | Result |','|---|---|',
        f'| Held-out conversations | {s["conversations"]} ({s["risky"]} risky / {s["benign"]} negative) |',
        f'| Timely local trigger recall | {s["timelyTriggered"]}/{s["risky"]} = {s["timelyTriggerRecall"]:.1%} |',
        f'| Negative conversations prompted | {s["benignPrompted"]}/{s["benign"]} = {s["benignPromptRate"]:.1%} |',
        f'| Planned calls per 100 incoming (all approved) | {s["callsPer100Incoming"]} |',
        f'| Evidence-grounded alert precision | {grounded["alertPrecision"]} |',
        f'| Evidence-grounded conversation alert recall | {grounded["alertRecall"]} |',
        f'| Raw final-conversation-label recall (ignores prefix evidence) | {c["alertRecall"]} |',
        f'| Completed reviews / failures | {c["completedReviews"]} / {c["serviceFailures"]} |',
        f'| Median successful review latency, seconds | {c["medianReviewLatencySeconds"]} |',
        '', 'Undefined precision is null, not zero or perfect. Grounded metrics require the correct action and gold action/tactic evidence visible in the approved prefix; an early guess is not a true positive. Raw contextual metrics in saved runs use final conversation labels and are retained for traceability. Latency excludes rate-pacing waits and is measured on successful provider calls. Stage 1 timely means offered no later than the annotated action turn, with no grace; it does not mean the fixed preview contains that action. All-approved call rate is hypothetical policy volume, not the total billed attempts across repeated experiments.','',
        '## Errors and limits','',
        f'Risky threads missed by screening: {", ".join(missed) or "none"}.',
        f'Risky threads offered review without an alert: {", ".join(no_alert) or "none"}.',
        f'{len(missing_action)} risky previews were fixed before the requested action was visible. Cooldown-delayed offers: {s["cooldownDelayedOffers"]}. Separate errors are in error-analysis.json.',
        '', 'The corpus is small, templated, AI-authored and AI-reviewed. No independent human annotation agreement, real-user prevalence or population-level performance is claimed. Generic turns are shared; scenario families and complete conversations are isolated. The tiny sanitized SMS baseline is auxiliary only and excludes exact duplicates across folds; near-duplicates remain possible.',
        '', '## Release decisions','',
        'Keep v1 artifacts as the measured baseline. Any change to trigger timing, evidence eligibility, thresholds or prompt starts a new version and needs fresh untouched evaluation data. A recommended next design review is action-aware new-evidence eligibility or delaying the offer until both cues are observable, while retaining exact-preview approval and bounded call volume. Do not retune on this held-out set.',
        '', 'Actual hosted /assess smoke tests, extension integration, sponsored billing coverage and final submission cutoff remain team release checks. The direct SDK test does not prove the web product is deployed.']
    (ROOT/'docs/evaluations').mkdir(parents=True,exist_ok=True)
    (ROOT/'docs/evaluations/v1.md').write_text('\n'.join(lines)+'\n')
    freeze={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in [ROOT/'artifacts/screening-model.json',ROOT/'artifacts/inference-vectors.json',ROOT/'data/conversations.jsonl',ROOT/'contracts/assessment-request.schema.json',ROOT/'contracts/assessment-response.schema.json']}
    (ROOT/'artifacts/handoff-hashes.json').write_text(json.dumps(freeze,indent=2)+'\n')
    print(json.dumps(audit,indent=2))


if __name__=='__main__': summarize()
