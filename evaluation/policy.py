"""Deterministic all-approved/all-declined review scheduling in event time."""
from collections import deque


def offers(turns, scores, config, approval='approve', manual=False):
    if approval not in ('approve', 'decline'):
        raise ValueError('approval must be approve or decline')
    if len(turns) != len(scores):
        raise ValueError('one score per turn required')
    if len({t['id'] for t in turns}) != len(turns):
        raise ValueError('duplicate turn IDs')
    if any(b['atSeconds'] < a['atSeconds'] for a,b in zip(turns,turns[1:])):
        raise ValueError('turns must be chronological')
    result, recent = [], deque(maxlen=5)
    next_allowed, due, evidence_time = 0, None, None
    seen = []

    def emit(now):
        nonlocal next_allowed, due, evidence_time
        if due is None or now < due:
            return
        context = [t for t in seen if due-t['atSeconds'] < 1800][-20:]
        if context and due-evidence_time < 1800:
            result.append(dict(atSeconds=due, turnIds=[t['id'] for t in context],
                approved=approval=='approve', manual=manual,
                cooldownDelayed=due > evidence_time+2))
            next_allowed = due + config['cooldownSeconds']
        due, evidence_time = None, None

    for turn, score in zip(turns, scores):
        emit(turn['atSeconds'])
        seen.append(turn)
        if turn['role'] != 'incoming':
            continue
        while recent and turn['atSeconds']-recent[0][2]>=1800:
            recent.popleft()
        recent.append((turn['id'], score, turn['atSeconds']))
        qualifies = score >= config['strong'] or (
            score >= config['weak'] and sum(s>=config['weak'] for _,s,_ in recent)>=config['weakCount'])
        if qualifies and due is None:
            evidence_time = turn['atSeconds']
            due = max(evidence_time+2, next_allowed)
    if due is not None:
        emit(due)
    if manual and seen:
        # Manual review is a distinct user action and does not inflate automatic metrics.
        return [dict(atSeconds=seen[-1]['atSeconds'], turnIds=[t['id'] for t in seen][-20:],
                     approved=approval=='approve', manual=True, cooldownDelayed=False)]
    return result
