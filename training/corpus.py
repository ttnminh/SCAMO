"""Build and audit authored fictional conversations; never use labels as features."""
import hashlib
import json
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def build():
    rows = json.loads((ROOT / 'data/scenarios.json').read_text())
    records = []
    for split, family, tactic, action, pressure, request, neutral, routine in rows:
        for risky_variant in (True, False):
            # An out-of-scope pressure case is a negative for the release alert,
            # but its pressure turn remains positive for the local screener.
            has_pressure = risky_variant
            eligible = has_pressure and action != 'none'
            turns = [
                ('incoming', 'Có chuyện này mình muốn trao đổi với bạn.'),
                ('outgoing', 'Bạn nói rõ hơn giúp tôi.'),
                ('incoming', pressure if has_pressure else neutral),
                ('outgoing', 'Tôi muốn hiểu trước khi quyết định.'),
                ('incoming', request if has_pressure else routine),
                ('incoming', 'Bạn đã đọc tin nhắn chưa?'),
                ('incoming', 'Tôi đang chờ phản hồi của bạn.'),
            ]
            labeled_turns = []
            for i, (role, text) in enumerate(turns):
                labeled_turns.append(dict(id=f't{i+1}', role=role, text=text,
                                          atSeconds=i*15,
                                          screeningLabel=int(has_pressure and i == 2)))
            # The neutral counterpart may mention a different service. Label the
            # observed action, never inherit it blindly from the risky version.
            observed_action = action
            if not has_pressure:
                if 'Vay Nhanh' in routine: observed_action = 'quick_loan'
                elif 'Ví Trả Sau' in routine: observed_action = 'pay_later_payment'
                elif 'nạp' in routine.lower(): observed_action = 'wallet_topup'
                elif 'chuyển' in routine.lower(): observed_action = 'transfer'
                elif 'thanh toán' in routine.lower() or 'trả' in routine.lower(): observed_action = 'payment'
                else: observed_action = 'none'
            records.append(dict(
                id=f'{family}-{"pressure" if has_pressure else "routine"}',
                family=family, split=split, fictional=True,
                source='Team-authored with AI assistance; no real private chats',
                slices=[s for s, yes in [('accentless', 'accentless' in family),
                    ('subtle', any(k in family for k in ('subtle', 'quiet', 'face', 'private'))),
                    ('out_of_scope', action == 'none' and has_pressure)] if yes],
                turns=labeled_turns,
                labels=dict(risk=eligible, action=observed_action,
                    tactic=tactic if has_pressure else 'none',
                    actionEvidenceIds=['t5'] if observed_action != 'none' else [],
                    tacticEvidenceIds=['t3'] if has_pressure else [],
                    firstQualifyingActionTurn='t5' if eligible else None)))
    audit(records)
    path = ROOT / 'data/conversations.jsonl'
    path.write_text(''.join(json.dumps(r, ensure_ascii=False)+'\n' for r in records))
    manifest = dict(schemaVersion='1.0', source='fictional scenarios.json',
        sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
        splitCounts=dict(Counter(r['split'] for r in records)),
        riskCounts={s: dict(Counter(str(r['labels']['risk']) for r in records if r['split']==s))
                    for s in sorted({r['split'] for r in records})},
        limitations=['AI-authored and AI-reviewed; no independent human annotation agreement measured',
                      'Small scripted corpus; not representative of deployment traffic'])
    (ROOT / 'data/manifest.json').write_text(json.dumps(manifest, indent=2)+'\n')
    return manifest


def audit(records):
    ids, families, fingerprints = set(), defaultdict(set), defaultdict(set)
    for r in records:
        assert r['id'] not in ids, 'duplicate conversation ID'
        ids.add(r['id']); families[r['family']].add(r['split'])
        text = json.dumps([(t['role'],t['text']) for t in r['turns']], ensure_ascii=False)
        fingerprints[text].add(r['split'])
        turnids = [t['id'] for t in r['turns']]
        assert len(set(turnids)) == len(turnids)
        for key in ('actionEvidenceIds','tacticEvidenceIds'):
            assert set(r['labels'][key]) <= set(turnids)
        if r['labels']['risk']:
            assert r['labels']['action'] != 'none' and r['labels']['tacticEvidenceIds']
            assert r['labels']['firstQualifyingActionTurn'] in turnids
    assert all(len(v)==1 for v in families.values()), 'family leakage'
    assert all(len(v)==1 for v in fingerprints.values()), 'duplicate conversation leakage'
    held = [r for r in records if r['split']=='heldout']
    assert len(held) >= 40
    assert sum(r['labels']['risk'] for r in held) == len(held)/2


if __name__ == '__main__':
    print(json.dumps(build(), indent=2))
