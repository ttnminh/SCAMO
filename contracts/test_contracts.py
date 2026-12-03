import copy
import json
import unittest
from pathlib import Path
from jsonschema import ValidationError
from contracts.validate import validate, validate_assessment


class ContractsTest(unittest.TestCase):
    def setUp(self):
        self.fixture = json.loads((Path(__file__).parent / 'fixtures/handoff.json').read_text())
        self.request = self.fixture['request']
        self.response = self.fixture['response']

    def test_handoff(self):
        for message in self.fixture['messages']:
            validate('message', message)
        validate_assessment(self.request, self.response)

    def test_rejects_unsupported_version(self):
        self.request['schemaVersion'] = '2.0'
        with self.assertRaises(ValidationError):
            validate_assessment(self.request, self.response)

    def test_rejects_duplicate_ids(self):
        self.request['turns'].append(copy.deepcopy(self.request['turns'][0]))
        with self.assertRaises(ValueError):
            validate_assessment(self.request, self.response)

    def test_rejects_absent_evidence(self):
        self.response['actionEvidenceIds'] = ['absent']
        with self.assertRaises(ValueError):
            validate_assessment(self.request, self.response)

    def test_rejects_stale_request(self):
        self.response['requestId'] = 'old'
        with self.assertRaises(ValueError):
            validate_assessment(self.request, self.response)

    def test_risk_requires_both_evidence_sets(self):
        for key in ('actionEvidenceIds', 'tacticEvidenceIds'):
            response = copy.deepcopy(self.response)
            response[key] = []
            with self.assertRaises(ValidationError):
                validate_assessment(self.request, response)

    def test_rejects_unknown_enum(self):
        self.response['action'] = 'arbitrary'
        with self.assertRaises(ValidationError):
            validate_assessment(self.request, self.response)

    def test_payload_bounds(self):
        self.request['turns'] *= 7
        with self.assertRaises(ValidationError):
            validate('assessment-request', self.request)
