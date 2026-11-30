"""Action-aware eligibility; the model and v1 scheduler remain frozen."""
import re
import unicodedata
from evaluation.policy import offers


def action_candidate(text):
    text=''.join(c for c in unicodedata.normalize('NFD',text.lower().replace('đ','d')) if not unicodedata.combining(c))
    product=re.search(r'\b(momo|vi tra sau|vay nhanh|vts)\b',text)
    action=re.search(r'\b(chuyen|nap|tra|thanh toan|vay|giai ngan|dong|gui)\b',text)
    negated=re.search(r'\b(dung|khong nen|khong can)\s+(chuyen|nap|tra|thanh toan|vay|dong|gui)\b',text)
    return bool(product and action and not negated)


def offers_v2(turns, scores, config, approval='approve', manual=False):
    if len(turns)!=len(scores): raise ValueError('one score per turn required')
    derived=[]; recent=[]; pressures=[]; actions=[]; seen_pairs=set()
    for i,(turn,score) in enumerate(zip(turns,scores)):
        now=turn['atSeconds']
        pressures=[p for p in pressures if i-p[0]<20 and now-p[1]<1800]
        actions=[a for a in actions if i-a[0]<20 and now-a[1]<1800]
        candidate=0
        if turn['role']=='incoming':
            recent=[r for r in recent if now-r[1]<1800][-4:]
            recent.append((i,now,score))
            if score>=config['strong']:
                pressures.append((i,now))
            elif score>=config['weak'] and sum(r[2]>=config['weak'] for r in recent)>=config['weakCount']:
                # All supporting weak turns must still fit the context window.
                supporting=[r for r in recent if r[2]>=config['weak'] and i-r[0]<20]
                if len(supporting)>=config['weakCount']: pressures.append((supporting[-config['weakCount']][0],now))
            if action_candidate(turn['text']): actions.append((i,now))
            if pressures and actions:
                pair=(pressures[-1][0],actions[-1][0])
                if pair not in seen_pairs:
                    candidate=1
                    seen_pairs.add(pair)
        derived.append(candidate)
    events=offers(turns,derived,dict(config,strong=.5,weak=.5),approval=approval,manual=manual)
    for event in events: event['policyVersion']='action-aware-v2'
    return events
