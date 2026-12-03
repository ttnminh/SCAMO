"""Reproduce the sanitized auxiliary sample at its recorded upstream revision."""
import csv
import hashlib
import io
import json
import re
from urllib.request import urlopen
from training.train import ROOT


def reproduce():
    meta=json.loads((ROOT/'data/sms_provenance.json').read_text())
    url='https://huggingface.co/datasets/trannguyenthaituan/vietnamese_sms_dataset/resolve/'+meta['revision']+'/full_dataset.csv'
    raw=urlopen(url,timeout=30).read()
    if hashlib.sha256(raw).hexdigest()!=meta['sourceSha256']:
        raise ValueError('upstream source hash mismatch')
    rows=list(csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))))
    selected=[]; counts={}
    for row in rows:
        label=int(row['label']);counts.setdefault(label,0)
        if counts[label]>=8: continue
        text=re.sub(r'[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}','[EMAIL]',row['message'])
        text=re.sub(r'https?://\S+','[URL]',text)
        text=re.sub(r'\d+','[NUMBER]',text)
        text=re.sub(r'\b(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}(?:/\S*)?','[URL]',text)
        selected.append(dict(sourceId=row['message_id'],message=text,smsLabel=label))
        counts[label]+=1
    text=''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in selected)
    path=ROOT/'data/sms_auxiliary.jsonl'
    if path.exists() and text!=path.read_text():
        raise ValueError('sanitized sample differs; review rather than silently replacing')
    path.write_text(text)
    print(f'Verified and reproduced {len(selected)} sanitized auxiliary SMS examples')


if __name__=='__main__': reproduce()
