import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from evaluation.policy import offers
from evaluation.run import assess, redact

CFG=dict(strong=.8,weak=.4,weakCount=2,cooldownSeconds=60)


class ReplayTest(unittest.TestCase):
    def turns(self, times):
        return [dict(id=f't{i}',role='incoming',text='fictional',atSeconds=t) for i,t in enumerate(times)]

    def test_isolated_and_accumulated(self):
        self.assertEqual(offers(self.turns([0]),[.5],CFG),[])
        self.assertEqual(len(offers(self.turns([0,5]),[.5,.5],CFG)),1)

    def test_outgoing_does_not_trigger(self):
        ts=self.turns([0]);ts[0]['role']='outgoing'
        self.assertEqual(offers(ts,[1],CFG),[])

    def test_preview_not_changed_by_future_turns(self):
        result=offers(self.turns([0,10]),[.9,0],CFG)
        self.assertEqual(result[0]['turnIds'],['t0'])

    def test_cooldown_and_new_evidence(self):
        result=offers(self.turns([0,10,40]),[.9,.9,0],CFG)
        self.assertEqual([r['atSeconds'] for r in result],[2,62])
        self.assertTrue(result[1]['cooldownDelayed'])
        self.assertEqual(len(offers(self.turns([0,90]),[.9,0],CFG)),1)

    def test_decline_keeps_local(self):
        self.assertFalse(offers(self.turns([0]),[.9],CFG,approval='decline')[0]['approved'])

    def test_manual_bypasses_threshold(self):
        self.assertEqual(len(offers(self.turns([0]),[0],CFG,manual=True)),1)

    def test_expired_weak_signal_does_not_accumulate(self):
        self.assertEqual(offers(self.turns([0,1800]),[.5,.5],CFG),[])

    def test_group_nearby_triggers(self):
        result=offers(self.turns([0,1]),[.9,.9],CFG)
        self.assertEqual(len(result),1)
        self.assertEqual(result[0]['turnIds'],['t0','t1'])

    def test_rejects_reversed_timeline(self):
        with self.assertRaises(ValueError):
            offers(self.turns([5,0]),[.9,.9],CFG)

    def test_timeout_and_quota(self):
        with patch('evaluation.run.urlopen',side_effect=TimeoutError):
            self.assertEqual(assess('https://example.invalid',{},1)['state'],'timeout')
        with patch('evaluation.run.urlopen',side_effect=HTTPError('url',429,'quota',{},None)):
            self.assertEqual(assess('https://example.invalid',{},1)['state'],'quota')

    def test_redaction(self):
        text=redact('Gọi 0912345678 mã 123456 https://example.org mail a@b.com')
        self.assertNotIn('0912345678',text)
        self.assertNotIn('123456',text)
        self.assertNotIn('example.org',text)
        self.assertNotIn('a@b.com',text)
        self.assertIn('[EMAIL]',text)
