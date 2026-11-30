"""Score warnings against evidence visible at review time, not future turns."""


def grounded_metrics(rows, events):
    truth={r['id']:r for r in rows}
    warnings=[e for e in events if e['state']=='completed' and e['response']['verdict']=='possible_risk']
    grounded=[]
    for e in warnings:
        labels=truth[e['conversationId']]['labels'];response=e['response']
        if (labels['risk'] and labels['firstQualifyingActionTurn'] in e['turnIds']
            and response['action']==labels['action']
            and set(response['actionEvidenceIds']) & set(labels['actionEvidenceIds'])
            and set(response['tacticEvidenceIds']) & set(labels['tacticEvidenceIds'])):
            grounded.append(e)
    risky=sum(r['labels']['risk'] for r in rows)
    return dict(basis='Warning precision uses issued warnings with gold evidence visible in the approved prefix; recall uses risky conversation IDs with at least one grounded warning',
        issuedWarnings=len(warnings),groundedWarnings=len(grounded),
        groundedConversationIds=sorted({e['conversationId'] for e in grounded}),
        ungroundedConversationIds=sorted({e['conversationId'] for e in warnings if e not in grounded}),
        alertPrecision=len(grounded)/len(warnings) if warnings else None,
        alertRecall=len({e['conversationId'] for e in grounded})/risky if risky else None)
