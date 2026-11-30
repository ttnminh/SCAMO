"""Schema and cross-field validation; never interprets chat instructions."""
import json
import math
from pathlib import Path
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parent


def validate(kind, value):
    schema = json.loads((ROOT / f'{kind}.schema.json').read_text())
    Draft202012Validator.check_schema(schema)
    Draft202012Validator(schema).validate(value)
    if kind == 'assessment-request':
        ids = [turn['id'] for turn in value['turns']]
        if len(ids) != len(set(ids)):
            raise ValueError('duplicate turn IDs')
    if kind == 'model':
        if len(value['vocabulary']) != len(value['weights']):
            raise ValueError('vocabulary/weights length mismatch')
        if not all(math.isfinite(x) for x in value['weights'] + [value['intercept']]):
            raise ValueError('non-finite model coefficients')
        if value['ngramRange'][0] > value['ngramRange'][1]:
            raise ValueError('invalid n-gram range')
        if value['trigger']['weak'] > value['trigger']['strong']:
            raise ValueError('weak threshold exceeds strong threshold')


def validate_assessment(request, response):
    validate('assessment-request', request)
    validate('assessment-response', response)
    if request['requestId'] != response['requestId']:
        raise ValueError('request ID mismatch')
    ids = {turn['id'] for turn in request['turns']}
    for key in ('actionEvidenceIds', 'tacticEvidenceIds'):
        if not set(response[key]) <= ids:
            raise ValueError('unknown evidence ID')


if __name__ == '__main__':
    fixture = json.loads((ROOT / 'fixtures/handoff.json').read_text())
    for message in fixture['messages']:
        validate('message', message)
    validate_assessment(fixture['request'], fixture['response'])
    print('Handoff fixture validated (fictional; not a live model result).')
