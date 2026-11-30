"""Freeze and evaluate a separate v2 corpus without touching v1 artifacts."""
import argparse
import hashlib
import json
from pathlib import Path
from evaluation.bedrock import PROMPT
from evaluation.policy_v2 import offers_v2
from evaluation.run import redact
from training.train import ROOT, score

BASE=ROOT/'artifacts/v2'


def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()


def freeze():
    if (BASE/'freeze.json').exists(): raise ValueError('v2 is already frozen')
    source=json.loads((ROOT/'data/v2-scenarios.json').read_text());rows=[]
    old=[json.loads(s) for s in (ROOT/'data/conversations.jsonl').read_text().splitlines()]
    oldtexts={t['text'] for r in old for t in r['turns']}
    for family,tactic,action,pressure,request,neutral in source:
        assert all(text not in oldtexts for text in [pressure,request,neutral])
        for risky in (True,False):
            actiontext=request if risky else 'Tôi sẽ tự mở ứng dụng MoMo để kiểm tra thông tin trước khi quyết định.'
            roles=['incoming','incoming','outgoing','incoming','incoming','incoming']
            texts=['Tôi muốn bàn với bạn việc này.',pressure if risky else neutral,
                   'Tôi đang cân nhắc, bạn nói rõ phần chi phí.',actiontext,
                   'Bạn có thể trả lời tin nhắn này khi đọc được.','Tôi để thông tin ở đây cho bạn xem.']
            if not risky and family in ('storage_inspection','remote_repair'):
                texts[1]=pressure
                texts[3]='Đưa mã truy cập hộp thư cá nhân của bạn cho tôi.'
            turns=[dict(id=f't{i+1}',role=role,text=text,atSeconds=15*i) for i,(role,text) in enumerate(zip(roles,texts))]
            labels=dict(risk=risky,action=action if risky else 'none',tactic=tactic if risky else 'none',
                actionEvidenceIds=['t4'] if risky else [],tacticEvidenceIds=['t2'] if risky else [],
                firstQualifyingActionTurn='t4' if risky else None)
            rows.append(dict(id=f'v2-{family}-{"risk" if risky else "negative"}',family='v2-'+family,fictional=True,
                split='v2-heldout',slices=[s for s,yes in [('subtle','quiet' in family),('accentless','accentless' in family)] if yes],turns=turns,labels=labels))
    assert len(rows)==40 and sum(r['labels']['risk'] for r in rows)==20
    assert not {r['family'] for r in rows} & {r['family'] for r in old}
    BASE.mkdir(parents=True,exist_ok=True)
    path=BASE/'conversations.jsonl';path.write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in rows))
    model=ROOT/'artifacts/screening-model.json'
    manifest=dict(policyVersion='action-aware-v2',counts=dict(total=40,risky=20,negative=20),
        modelSha256=digest(model),corpusSha256=digest(path),policySha256=digest(ROOT/'evaluation/policy_v2.py'),
        baseSchedulerSha256=digest(ROOT/'evaluation/policy.py'),promptSha256=hashlib.sha256(PROMPT.encode()).hexdigest(),
        modelChanged=False,thresholdsChanged=False,budgetCallsPer100=20,
        limitation='New AI-authored scripts, not an independent human-validated benchmark; no tuning after freeze')
    (BASE/'freeze.json').write_text(json.dumps(manifest,indent=2)+'\n')
    return manifest


def prepare():
    f=json.loads((BASE/'freeze.json').read_text())
    for path,key in [(ROOT/'artifacts/screening-model.json','modelSha256'),(BASE/'conversations.jsonl','corpusSha256'),(ROOT/'evaluation/policy_v2.py','policySha256'),(ROOT/'evaluation/policy.py','baseSchedulerSha256')]:
        if digest(path)!=f[key]: raise ValueError('frozen component changed: '+key)
    if hashlib.sha256(PROMPT.encode()).hexdigest()!=f['promptSha256']:raise ValueError('prompt changed')
    model=json.loads((ROOT/'artifacts/screening-model.json').read_text())
    rows=[json.loads(s) for s in (BASE/'conversations.jsonl').read_text().splitlines()]
    planned=[];delays=[];prompted=set();risky_triggered=set()
    for r in rows:
        scores=[score(model,t['text']) if t['role']=='incoming' else 0 for t in r['turns']]
        for i,event in enumerate(offers_v2(r['turns'],scores,model['trigger'])):
            request=dict(schemaVersion='1.0',requestId=f'{r["id"]}-{i}',turns=[dict(id=t['id'],role=t['role'],text=redact(t['text'])) for t in r['turns'] if t['id'] in event['turnIds']])
            planned.append(dict(conversationId=r['id'],**event,request=request));prompted.add(r['id'])
            if r['labels']['risk']:
                risky_triggered.add(r['id'])
                deadline=next(t['atSeconds'] for t in r['turns'] if t['id']==r['labels']['firstQualifyingActionTurn'])
                delays.append(event['atSeconds']-deadline)
    incoming=sum(t['role']=='incoming' for r in rows for t in r['turns'])
    result=dict(freeze=f,conversations=40,incoming=incoming,plannedCalls=len(planned),callsPer100=100*len(planned)/incoming,
        triggeredRisky=len(risky_triggered),totalRisky=20,
        negativePrompted=sum(not r['labels']['risk'] and r['id'] in prompted for r in rows),totalNegative=20,
        offerDelayAfterActionSeconds=delays,events=planned)
    (BASE/'requests.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    return result


if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('action',choices=['freeze','prepare']);a=p.parse_args()
    result=freeze() if a.action=='freeze' else prepare()
    print(json.dumps({k:v for k,v in result.items() if k!='events'},indent=2))
