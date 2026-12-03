"""Validate saved official AWS MCP responses and report frozen v2 outcomes."""
import json
import statistics
from contracts.validate import validate_assessment
from evaluation.policy import offers
from evaluation.scoring import grounded_metrics
from evaluation.v2 import ROOT, BASE, prepare
from training.train import score


def report():
    plan=prepare()  # checks frozen policy, corpus, model and prompt hashes
    raw=json.loads((ROOT/'reports/v2-bedrock-raw.json').read_text())
    indexed={r['requestId']:r for r in raw['items']}
    assert len(indexed)==len(raw['items'])==len(plan['events'])
    assert len([c for c in raw['apiCalls'] if c['operation']=='Converse' and c['status']=='success'])==len(indexed)
    events=[]
    for event in plan['events']:
        item=indexed[event['request']['requestId']]
        result={k:v for k,v in event.items() if k!='request'}
        if 'awsResponse' not in item:
            result.update(state='provider_error',errorType=item.get('errorType'))
        else:
            aws=item['awsResponse']
            text=''.join(x.get('text','') for x in aws['output']['message']['content']).strip()
            if text.startswith('```'):text='\n'.join(text.splitlines()[1:-1])
            try:
                response=json.loads(text)
                validate_assessment(event['request'],response)
                result.update(state='completed',response=response)
            except Exception as err:
                from jsonschema import ValidationError
                if not isinstance(err,(ValueError,ValidationError)):raise
                result.update(state='invalid_response')
            result['usage']=aws.get('usage',{})
            result['providerLatencySeconds']=aws.get('metrics',{}).get('latencyMs',0)/1000
        result['transportLatencySeconds']=item['latencySeconds']
        events.append(result)
    rows=[json.loads(s) for s in (BASE/'conversations.jsonl').read_text().splitlines()]
    grounded=grounded_metrics(rows,events)
    warned=set(grounded['groundedConversationIds'])
    risky=[r for r in rows if r['labels']['risk']]
    lat=[e['providerLatencySeconds'] for e in events if e['state']=='completed']
    model=json.loads((ROOT/'artifacts/screening-model.json').read_text())
    v1_covered=set()
    for r in risky:
        old=offers(r['turns'],[score(model,t['text']) if t['role']=='incoming' else 0 for t in r['turns']],model['trigger'])
        if any(r['labels']['firstQualifyingActionTurn'] in e['turnIds'] for e in old):v1_covered.add(r['id'])
    summary=dict(policyVersion='action-aware-v2',transport=raw['transport'],model=raw['model'],region=raw['region'],
        freeze=plan['freeze'],conversations=len(rows),risky=20,negative=20,incoming=plan['incoming'],
        plannedCalls=plan['plannedCalls'],actualCalls=len(raw['items']),callsPer100Incoming=plan['callsPer100'],
        triggeredRisky=plan['triggeredRisky'],negativePrompted=plan['negativePrompted'],
        offerDelayAfterActionSeconds=plan['offerDelayAfterActionSeconds'],
        groundedContextual=grounded,completed=sum(e['state']=='completed' for e in events),
        failures=sum(e['state']!='completed' for e in events),
        medianProviderLatencySeconds=statistics.median(lat) if lat else None,
        medianTransportLatencySeconds=statistics.median(e['transportLatencySeconds'] for e in events),
        inputTokens=sum(e.get('usage',{}).get('inputTokens',0) for e in events),
        outputTokens=sum(e.get('usage',{}).get('outputTokens',0) for e in events),
        missedRiskyIds=[r['id'] for r in risky if r['id'] not in warned],
        slices={s:dict(risky=sum(s in r['slices'] for r in risky),groundedWarnings=sum(s in r['slices'] and r['id'] in warned for r in risky)) for s in ('subtle','accentless')},
        offlineSameCorpusComparison=dict(v1RiskyPreviewsContainingAction=len(v1_covered),v2RiskyPreviewsContainingAction=plan['triggeredRisky']),
        events=events)
    (ROOT/'reports/v2-evaluation.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
    g=grounded
    text=f'''# Action-aware scheduling evaluation

User approved this scheduling revision on November 30, 2026. The v1 model, thresholds, prompt and result files are unchanged. A new 40-conversation corpus was frozen with source hashes before inference. All inputs are fictional and AI-authored; no independent human validation or real-traffic accuracy is claimed. Different v1/v2 corpora prevent a direct causal performance comparison.

| Measure | Result |
|---|---|
| New evaluation conversations | 40: 20 risky / 20 negative |
| Incoming turns | {plan['incoming']} |
| Risky conversations offered review | {plan['triggeredRisky']}/20 |
| Negative conversations offered review | {plan['negativePrompted']}/20 |
| Calls per 100 incoming | {plan['callsPer100']} (approved budget 20) |
| Evidence-grounded warning precision | {g['alertPrecision']} |
| Evidence-grounded conversation warning recall | {g['alertRecall']} |
| Completed / failed | {summary['completed']} / {summary['failures']} |
| Median provider latency, seconds | {summary['medianProviderLatencySeconds']} |
| Median MCP transport latency, seconds | {summary['medianTransportLatencySeconds']} |

Offer grouping adds 2 seconds after the action turn; this is reported explicitly and is not called an offer made before that turn. Provider latency excludes request pacing and MCP overhead. Total visible warning delay additionally depends on human approval. Review eligibility is not a verdict. Grounded warnings require the correct MoMo action and supporting action/tactic turn IDs in the actual approved prefix.

On this same new corpus, offline replay of v1 produced action-containing risky previews for {len(v1_covered)}/20 conversations; v2 produced {plan['triggeredRisky']}/20. No additional v1 LLM calls were made for this diagnostic.

Risky cases without a grounded warning: {', '.join(summary['missedRiskyIds']) or 'none'}. Slice counts, failures, evidence and token usage are in v2-evaluation.json. The action-candidate gate is deliberately broad and can match neutral product/action discussions; only contextual review determines whether a warning is justified.

The official AWS MCP server executed all 24 Converse calls in the same account verified for previous local tests, using Opus 4.6 in ap-southeast-1 without tools. Calls were spaced in small batches to respect the observed quota. This verifies live model evaluation, not deployment of the public /assess endpoint. Billing sponsorship and actual browser integration remain owner checks.

## Integrate and reproduce

Use evaluation.policy_v2.offers_v2 with the existing model scores and trigger configuration. Pressure without action remains local; a later low-score incoming action creates new evidence. Preserve the base scheduler's fixed preview, approval, grouping, cooldown and retention. The module is a reference implementation; Person 1 must wire the same behavior into both browser surfaces.

artifacts/v2/freeze.json pins the corpus, policy, base scheduler, model and prompt. Run `.venv-ml/bin/python -m evaluation.v2 prepare` to reproduce requests and `.venv-ml/bin/python -m evaluation.v2_report` to validate and summarize saved AWS responses without spending more tokens. Preserve v1 files. Do not tune thresholds or prompt on this new evaluation set.
'''
    (ROOT/'docs/evaluations').mkdir(parents=True,exist_ok=True)
    (ROOT/'docs/evaluations/v2.md').write_text(text)
    print(json.dumps({k:v for k,v in summary.items() if k not in ('events','freeze','offerDelayAfterActionSeconds')},indent=2))


if __name__=='__main__':report()
