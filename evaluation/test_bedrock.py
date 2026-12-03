import json
import unittest
from unittest.mock import Mock
from pathlib import Path
from evaluation.bedrock import BedrockReviewer


class BedrockBoundaryTest(unittest.TestCase):
    def setUp(self):
        fixture=json.loads((Path(__file__).parents[1]/'contracts/fixtures/handoff.json').read_text())
        self.request,self.response=fixture['request'],fixture['response']
        self.reviewer=BedrockReviewer.__new__(BedrockReviewer)
        self.reviewer.model='test-only';self.reviewer.region='test-only'
        self.reviewer.max_calls=1;self.reviewer.calls=0
        self.reviewer.max_tokens=512;self.reviewer.interval=0;self.reviewer.last_started=None
        self.reviewer.schema={};self.reviewer.client=Mock()

    def reply(self,text):
        self.reviewer.client.converse.return_value={'output':{'message':{'content':[{'text':text}]}},'usage':{}}
        return self.reviewer(self.request)

    def test_missing_evidence_rejected(self):
        self.response['actionEvidenceIds']=['absent']
        self.assertEqual(self.reply(json.dumps(self.response))['state'],'invalid_response')

    def test_invalid_json_rejected(self):
        self.assertEqual(self.reply('not a JSON assessment')['state'],'invalid_response')

    def test_cap_and_no_tools(self):
        self.assertEqual(self.reply(json.dumps(self.response))['state'],'completed')
        self.assertEqual(self.reviewer(self.request)['state'],'local_call_cap')
        kwargs=self.reviewer.client.converse.call_args.kwargs
        self.assertNotIn('toolConfig',kwargs)
        self.assertEqual(self.reviewer.client.converse.call_count,1)
