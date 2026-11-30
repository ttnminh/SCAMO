"""Prepare public fixtures and validate live v2 replay evidence."""
import argparse
import hashlib
import json
from contracts.validate import validate_assessment
from evaluation.bedrock import PROMPT
from evaluation.policy_v2 import offers_v2
from evaluation.run import redact
from evaluation.scoring import grounded_metrics
from evaluation.v2 import prepare as verify_v2
from training.train import ROOT, load, score


def prepare():
    verify_v2()
    fixtures=load('demo')
    assert len(fixtures)==2
    other=load('train')+load('dev')+load('heldout')
    other += [json.loads(s) for s in (ROOT/'artifacts/v2/conversations.jsonl').read_text().splitlines()]
    assert not {r['family'] for r in fixtures} & {r['family'] for r in other}
    assert not {r['id'] for r in fixtures} & {r['id'] for r in other}
    model=json.loads((ROOT/'artifacts/screening-model.json').read_text())
    public=ROOT/'data/public-replay.json'
    public.write_text(json.dumps(dict(schemaVersion='1.0',fictional=True,fixtures=fixtures),ensure_ascii=False,indent=2)+'\n')
    events=[]
    for r in fixtures:
        scores=[score(model,t['text']) if t['role']=='incoming' else 0 for t in r['turns']]
        scheduled=offers_v2(r['turns'],scores,model['trigger'])
        assert len(scheduled)==1,'both examples must qualify automatically, without a manual bypass'
        event=scheduled[0]
        request=dict(schemaVersion='1.0',requestId='replay-v2-'+r['id'],
            turns=[dict(id=t['id'],role=t['role'],text=redact(t['text'])) for t in r['turns'] if t['id'] in event['turnIds']])
        events.append(dict(conversationId=r['id'],**event,request=request))
    plan=dict(policyVersion='action-aware-v2',modelSha256=hashlib.sha256((ROOT/'artifacts/screening-model.json').read_bytes()).hexdigest(),
        fixtureSha256=hashlib.sha256(public.read_bytes()).hexdigest(),separateFromTrainingDevelopmentAndBothHeldoutSets=True,
        approval='simulated approve of each exact fictional preview',manualBypass=False,events=events)
    (ROOT/'reports/replay-v2-plan.json').write_text(json.dumps(plan,ensure_ascii=False,indent=2)+'\n')
    return plan


def complete():
    plan=json.loads((ROOT/'reports/replay-v2-plan.json').read_text())
    raw=json.loads((ROOT/'reports/replay-v2-raw.json').read_text())
    indexed={r['requestId']:r for r in raw['items']}
    assert len(indexed)==len(plan['events'])==2
    assert len([r for r in raw['apiCalls'] if r['operation']=='Converse' and r['status']=='success'])==2
    rows=json.loads((ROOT/'data/public-replay.json').read_text())['fixtures']
    labels={r['id']:r['labels'] for r in rows};events=[]
    for event in plan['events']:
        record=indexed[event['request']['requestId']];response=record['awsResponse']
        text=''.join(c.get('text','') for c in response['output']['message']['content']).strip()
        if text.startswith('```'):text='\n'.join(text.splitlines()[1:-1])
        payload=json.loads(text)
        validate_assessment(event['request'],payload)
        expected='possible_risk' if labels[event['conversationId']]['risk'] else 'no_relevant_risk_found'
        assert payload['verdict']==expected, f'unexpected replay verdict for {event["conversationId"]}'
        events.append(dict(**{k:v for k,v in event.items() if k!='request'},state='completed',response=payload,
            usage=response.get('usage',{}),providerLatencySeconds=response['metrics']['latencyMs']/1000))
    grounded=grounded_metrics(rows,events)
    assert grounded['groundedWarnings']==1 and grounded['issuedWarnings']==1
    result=dict(passed=True,policyVersion=plan['policyVersion'],modelSha256=plan['modelSha256'],fixtureSha256=plan['fixtureSha256'],
        fixtureCount=2,separateFromTrainingDevelopmentAndBothHeldoutSets=True,manualBypass=False,
        provider=dict(transport='official AWS MCP Converse',model='global.anthropic.claude-opus-4-6-v1',region='ap-southeast-1',tools=False),
        scope='Live model replay with simulated preview approval; hosted product UI and installation are separate release checks',
        groundedContextual=grounded,events=events)
    (ROOT/'reports/replay-v2-smoke.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    return result


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('action',choices=['prepare','complete']);args=parser.parse_args()
    result=prepare() if args.action=='prepare' else complete()
    print(json.dumps({k:v for k,v in result.items() if k!='events'},indent=2))
