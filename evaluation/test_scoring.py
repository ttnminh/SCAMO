import unittest
from evaluation.scoring import grounded_metrics


class GroundingTest(unittest.TestCase):
    def setUp(self):
        self.rows=[dict(id='r',labels=dict(risk=True,firstQualifyingActionTurn='t5',action='transfer',actionEvidenceIds=['t5'],tacticEvidenceIds=['t3']))]
        self.event=dict(conversationId='r',state='completed',turnIds=['t3','t5'],response=dict(verdict='possible_risk',action='transfer',actionEvidenceIds=['t5'],tacticEvidenceIds=['t3']))

    def test_future_action_cannot_support_early_warning(self):
        self.event['turnIds']=['t3']
        self.assertEqual(grounded_metrics(self.rows,[self.event])['alertRecall'],0)

    def test_supported_warning(self):
        self.assertEqual(grounded_metrics(self.rows,[self.event])['alertRecall'],1)

    def test_absent_warning_precision_is_undefined(self):
        self.assertIsNone(grounded_metrics(self.rows,[])['alertPrecision'])

    def test_wrong_action_not_grounded(self):
        self.event['response']['action']='quick_loan'
        self.assertEqual(grounded_metrics(self.rows,[self.event])['groundedWarnings'],0)
