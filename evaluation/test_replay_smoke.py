import json
import unittest
from contracts.validate import validate_assessment
from evaluation.policy_v2 import offers_v2
from evaluation.scoring import grounded_metrics
from training.train import ROOT, load, score


class PublicReplayTest(unittest.TestCase):
    def setUp(self):
        self.fixtures=json.loads((ROOT/'data/public-replay.json').read_text())['fixtures']
        self.report=json.loads((ROOT/'reports/replay-v2-smoke.json').read_text())

    def test_fixtures_are_separate(self):
        others=load('train')+load('dev')+load('heldout')
        others += [json.loads(s) for s in (ROOT/'artifacts/v2/conversations.jsonl').read_text().splitlines()]
        self.assertEqual(len(self.fixtures),2)
        self.assertFalse({r['family'] for r in self.fixtures} & {r['family'] for r in others})
        self.assertFalse({r['id'] for r in self.fixtures} & {r['id'] for r in others})

    def test_both_qualify_automatically_with_action_context(self):
        model=json.loads((ROOT/'artifacts/screening-model.json').read_text())
        for row in self.fixtures:
            scores=[score(model,t['text']) if t['role']=='incoming' else 0 for t in row['turns']]
            events=offers_v2(row['turns'],scores,model['trigger'])
            self.assertEqual(len(events),1)
            self.assertFalse(events[0]['manual'])
            self.assertIn('t5',events[0]['turnIds'])

    def test_live_evidence_has_one_grounded_warning_and_one_benign(self):
        plan=json.loads((ROOT/'reports/replay-v2-plan.json').read_text())
        requests={e['conversationId']:e['request'] for e in plan['events']}
        for event in self.report['events']:
            validate_assessment(requests[event['conversationId']],event['response'])
        self.assertCountEqual([e['response']['verdict'] for e in self.report['events']],['possible_risk','no_relevant_risk_found'])
        self.assertEqual(grounded_metrics(self.fixtures,self.report['events'])['groundedWarnings'],1)
