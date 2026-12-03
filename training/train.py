"""Seeded CPU baseline, development-only selection and portable artifact export."""
import argparse
import hashlib
import json
import math
import re
import unicodedata
from functools import lru_cache
from pathlib import Path

import numpy as np
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedGroupKFold, cross_val_predict
from sklearn.metrics import accuracy_score

from contracts.validate import validate
from evaluation.policy import offers

ROOT = Path(__file__).resolve().parents[1]
KEYWORDS = ('bị bắt','khóa tài khoản','phải làm ngay','đừng hỏi','không được','mất suất','mất hết','lập tức')


def normalize(text):
    # Explicit shared whitespace set: Python and ECMAScript differ for U+0085.
    return re.sub(r'[\u0009-\u000d\u0020\u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+',
                  ' ', unicodedata.normalize('NFC', text).lower()).strip(' ')


def load(split=None):
    rows = [json.loads(s) for s in (ROOT/'data/conversations.jsonl').read_text().splitlines()]
    return [r for r in rows if split is None or r['split']==split]


def score(model, text):
    text = normalize(text)
    low, high = model['ngramRange']
    grams = {text[i:i+n] for n in range(low,high+1) for i in range(len(text)-n+1)}
    z = model['intercept'] + sum(w for g,w in zip(model['vocabulary'],model['weights']) if g in grams)
    return 1/(1+math.exp(-max(-700,min(700,z))))


def keyword(text):
    return float(any(k in normalize(text) for k in KEYWORDS))


def screen_metrics(rows, scorer, config):
    risky = [r for r in rows if r['labels']['risk']]
    benign = [r for r in rows if not r['labels']['risk']]
    timely, prompted, calls, delays = 0, 0, 0, 0
    for r in rows:
        events = offers(r['turns'],[scorer(t['text']) if t['role']=='incoming' else 0 for t in r['turns']],config)
        calls += len(events); delays += sum(e['cooldownDelayed'] for e in events)
        if r['labels']['risk']:
            deadline = next(t['atSeconds'] for t in r['turns'] if t['id']==r['labels']['firstQualifyingActionTurn'])
            timely += any(e['atSeconds']<=deadline for e in events)
        else: prompted += bool(events)
    incoming = sum(t['role']=='incoming' for r in rows for t in r['turns'])
    return dict(conversations=len(rows),risky=len(risky),benign=len(benign),incoming=incoming,
        timelyTriggered=int(timely),timelyTriggerRecall=timely/len(risky) if risky else None,
        benignPrompted=int(prompted),benignPromptRate=prompted/len(benign) if benign else None,
        calls=calls,callsPer100Incoming=100*calls/incoming if incoming else None,
        cooldownDelayedOffers=delays,timelyGraceSeconds=0)


def train(budget):
    trainrows, dev = load('train'), load('dev')
    # Only text and turn-level pressure labels are used; family and outcome are excluded.
    turns = [t for r in trainrows for t in r['turns'] if t['role']=='incoming']
    vec = CountVectorizer(analyzer='char',ngram_range=(2,5),binary=True,lowercase=False,
                          preprocessor=normalize,min_df=1)
    x = vec.fit_transform([t['text'] for t in turns])
    clf = LogisticRegression(C=1, class_weight='balanced',random_state=42,max_iter=1000,solver='liblinear')
    clf.fit(x,[t['screeningLabel'] for t in turns])
    model = dict(schemaVersion='1.0',modelVersion='screen-v1',normalization=dict(unicode='NFC',lowercase=True,whitespace='collapse-trim'),
        ngramRange=[2,5],vocabulary=vec.get_feature_names_out().tolist(),weights=clf.coef_[0].tolist(),
        intercept=float(clf.intercept_[0]),featureMode='binary-presence',
        trigger=dict(strong=.8,weak=.4,windowIncoming=5,weakCount=2,cooldownSeconds=60))
    validate('model',model)
    cached_score=lru_cache(maxsize=None)(lambda s: score(model,s))
    candidates=[]
    for strong in (.2,.35,.5,.65,.8,.9):
        for weak in (.1,.2,.35,.5):
            if weak > strong: continue
            for kind in ('single','accumulated'):
                cfg=dict(model['trigger'],strong=strong,weak=strong if kind=='single' else weak,
                         weakCount=2)
                if kind=='single':
                    # strong is the sole threshold: weak==strong cannot add eligibility.
                    pass
                metrics=screen_metrics(dev,cached_score,cfg)
                candidates.append(dict(kind=kind,config=cfg,metrics=metrics))
    feasible=[c for c in candidates if c['metrics']['callsPer100Incoming']<=budget]
    if not feasible: raise RuntimeError('no setting satisfies the approved review budget')
    chosen=max(feasible,key=lambda c:(c['metrics']['timelyTriggerRecall'],
        -c['metrics']['benignPromptRate'],-c['metrics']['callsPer100Incoming'],c['config']['strong']))
    model['trigger']=chosen['config']
    baseline=screen_metrics(dev,keyword,dict(model['trigger'],strong=.5,weak=.5))
    artifacts=ROOT/'artifacts';artifacts.mkdir(exist_ok=True)
    out=artifacts/'screening-model.json';out.write_text(json.dumps(model,ensure_ascii=False,separators=(',',':'))+'\n')
    texts=['Chuyển MoMo ngay, không được hỏi ai.','chuyen momo tra tien an','VTS momo co phi gi?',
           'MoMo là ví thanh toán.','Đừng kể ai nhé','  Xin\n  chào  ','İ','😀 MoMo']
    expected=clf.predict_proba(vec.transform(texts))[:,1]
    vectors=[dict(text=t,expectedScore=float(s)) for t,s in zip(texts,expected)]
    assert max(abs(score(model,t)-s) for t,s in zip(texts,expected))<=1e-6
    (artifacts/'inference-vectors.json').write_text(json.dumps(vectors,ensure_ascii=False,indent=2)+'\n')
    report=dict(seed=42,budgetCallsPer100=budget,budgetApproval='User approved 20/100 in conversation on 2026-11-30',
        selectionSplit='dev',selected=chosen,keywordBaseline=baseline,candidates=candidates,
        modelSha256=hashlib.sha256(out.read_bytes()).hexdigest(),
        corpusSha256=hashlib.sha256((ROOT/'data/conversations.jsonl').read_bytes()).hexdigest(),
        trainingConversations=len(trainrows),trainingIncoming=len(turns),trainingPositive=sum(t['screeningLabel'] for t in turns),
        heldoutUsed=False)
    reports=ROOT/'reports';reports.mkdir(exist_ok=True)
    (reports/'development.json').write_text(json.dumps(report,indent=2)+'\n')
    # Auxiliary SMS labels stay independent of the conversation model.
    sms=[json.loads(s) for s in (ROOT/'data/sms_auxiliary.jsonl').read_text().splitlines()]
    from sklearn.pipeline import make_pipeline
    auxiliary=make_pipeline(CountVectorizer(analyzer='char',ngram_range=(2,5),binary=True,preprocessor=normalize),
                           LogisticRegression(random_state=42,solver='liblinear'))
    y=[r['smsLabel'] for r in sms]
    groups=[normalize(r['message']) for r in sms]
    predictions=cross_val_predict(auxiliary,[r['message'] for r in sms],y,groups=groups,
        cv=StratifiedGroupKFold(4,shuffle=True,random_state=42))
    (reports/'sms_baseline.json').write_text(json.dumps(dict(n=len(sms),accuracy=accuracy_score(y,predictions),
        evaluation='4-fold grouped by normalized exact text; tiny convenience sample, near-duplicates remain a limitation',
        uniqueGroups=len(set(groups)),
        usedInMainModel=False),indent=2)+'\n')
    return {k:v for k,v in report.items() if k!='candidates'}


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--budget',type=float,required=True)
    print(json.dumps(train(parser.parse_args().budget),indent=2))
