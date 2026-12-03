"""Frozen replay evaluation. Offline results never claim a contextual verdict."""
import argparse
import hashlib
import json
import re
import statistics
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from contracts.validate import validate_assessment
from evaluation.policy import offers
from evaluation.scoring import grounded_metrics
from training.train import ROOT, load, score, screen_metrics


def redact(text):
    text = re.sub(r'[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}', '[EMAIL]', text)
    text = re.sub(r'https?://\S+|\b(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}(?:/\S*)?', '[URL]', text)
    return re.sub(r'(?<!\w)\+?\d[\d .-]{3,}\d(?!\w)', '[NUMBER]', text)


def assess(endpoint, request, timeout):
    # Only fictional corpora are accepted by this harness; never log payloads.
    start=time.monotonic()
    try:
        data=json.dumps(request,ensure_ascii=False).encode()
        req=Request(endpoint,data=data,headers={'Content-Type':'application/json'},method='POST')
        with urlopen(req,timeout=timeout) as response:
            payload=response.read(262145)
        if len(payload)>262144: raise ValueError('response too large')
        result=json.loads(payload)
        validate_assessment(request,result)
        return dict(state='completed',response=result,latencySeconds=time.monotonic()-start)
    except TimeoutError:
        return dict(state='timeout',latencySeconds=time.monotonic()-start)
    except HTTPError as err:
        return dict(state='quota' if err.code==429 else 'http_error',status=err.code,
                    latencySeconds=time.monotonic()-start)
    except (URLError,ValueError,UnicodeError):
        return dict(state='unavailable',latencySeconds=time.monotonic()-start)
    except Exception as err:
        # jsonschema ValidationError must not become a benign verdict.
        from jsonschema import ValidationError
        if isinstance(err,ValidationError):
            return dict(state='invalid_response',latencySeconds=time.monotonic()-start)
        raise


def evaluate(split, endpoint=None, approval='approve', manual=False, timeout=30, reviewer=None):
    modelpath=ROOT/'artifacts/screening-model.json'
    model=json.loads(modelpath.read_text()); selection=json.loads((ROOT/'reports/development.json').read_text())
    modelhash=hashlib.sha256(modelpath.read_bytes()).hexdigest()
    corpushash=hashlib.sha256((ROOT/'data/conversations.jsonl').read_bytes()).hexdigest()
    if modelhash!=selection['modelSha256'] or corpushash!=selection['corpusSha256']:
        raise ValueError('frozen model or corpus changed; do not silently retune held-out results')
    rows=load(split)
    events,perthread=[],[]
    for r in rows:
        if not r['fictional']: raise ValueError('live harness permits fictional chats only')
        scores=[score(model,t['text']) if t['role']=='incoming' else 0 for t in r['turns']]
        planned=offers(r['turns'],scores,model['trigger'],approval=approval,manual=manual)
        warned,completed=False,False
        for index,e in enumerate(planned):
            request=dict(schemaVersion='1.0',requestId=f'{r["id"]}-{index}',
                turns=[dict(id=t['id'],role=t['role'],text=redact(t['text'])) for t in r['turns'] if t['id'] in e['turnIds']])
            if not e['approved']: result=dict(state='declined')
            elif reviewer: result=reviewer(request)
            elif endpoint: result=assess(endpoint,request,timeout)
            else: result=dict(state='not_run_offline')
            if result['state']=='completed':
                completed=True
                warned |= result['response']['verdict']=='possible_risk'
            events.append(dict(conversationId=r['id'],**e,**result))
        perthread.append(dict(id=r['id'],risk=r['labels']['risk'],slices=r['slices'],
            warned=warned,reviewCompleted=completed,offered=bool(planned)))
    tp=sum(r['risk'] and r['warned'] for r in perthread)
    fp=sum(not r['risk'] and r['warned'] for r in perthread)
    risky=sum(r['risk'] for r in perthread)
    latencies=[e['latencySeconds'] for e in events if e['state']=='completed']
    full=bool(endpoint or reviewer) and approval=='approve'
    report=dict(mode='live_bedrock_direct' if reviewer else 'live_endpoint' if endpoint else 'offline_screening_only',split=split,
        reviewMode='manual' if manual else 'automatic',approval=approval,
        approvedOffers=sum(e['approved'] for e in events),
        actualReviewRequests=sum(e['state'] not in ('declined','not_run_offline','local_call_cap') for e in events),
        modelSha256=modelhash,corpusSha256=corpushash,
        conversationIds=[r['id'] for r in rows],
        screening=screen_metrics(rows,lambda s:score(model,s),model['trigger']) if not manual else None,
        contextual=dict(status='measured' if full else 'not_measured',
            alertPrecision=tp/(tp+fp) if full and tp+fp else None,
            alertRecall=tp/risky if full and risky else None,
            truePositive=tp if full else None,falsePositive=fp if full else None,
            medianReviewLatencySeconds=statistics.median(latencies) if latencies else None,
            serviceFailures=sum(e['state'] in ('timeout','quota','http_error','unavailable','invalid_response','provider_error','provider_unavailable','local_call_cap') for e in events),
            completedReviews=sum(e['state']=='completed' for e in events)),
        threads=perthread,events=events)
    report['groundedContextual']=grounded_metrics(rows,events) if full else None
    return report


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--split',choices=['dev','demo','heldout'],default='demo')
    p.add_argument('--endpoint');p.add_argument('--approval',choices=['approve','decline'],default='approve')
    p.add_argument('--bedrock-model');p.add_argument('--region',default='ap-southeast-1')
    p.add_argument('--max-calls',type=int,default=50)
    p.add_argument('--interval',type=float,default=15,help='Minimum seconds between live Bedrock request starts')
    p.add_argument('--manual',action='store_true');p.add_argument('--timeout',type=float,default=30)
    p.add_argument('--output',required=True)
    args=p.parse_args()
    out=Path(args.output)
    if out.exists(): p.error('output already exists; preserve evaluation history with a new filename')
    if args.endpoint and not args.endpoint.startswith('https://'):
        p.error('live assessment requires an HTTPS endpoint')
    if args.endpoint and args.bedrock_model: p.error('choose one live transport')
    if args.bedrock_model:
        from evaluation.bedrock import BedrockReviewer
        reviewer=BedrockReviewer(args.bedrock_model,args.region,args.max_calls,interval=args.interval)
    else: reviewer=None
    result=evaluate(args.split,args.endpoint,args.approval,args.manual,args.timeout,reviewer)
    if reviewer:
        result['provider']=dict(model=args.bedrock_model,region=args.region,maxCalls=args.max_calls,
            minimumRequestIntervalSeconds=args.interval,
            tools=False,transport='SDK Converse over HTTPS; not hosted /assess',
            sponsoredCoverage='User reports contest sponsorship; billing coverage not independently verified')
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({k:v for k,v in result.items() if k not in ('threads','events','conversationIds')},indent=2))
