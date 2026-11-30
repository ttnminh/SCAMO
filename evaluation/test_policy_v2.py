import unittest
from evaluation.policy_v2 import offers_v2, action_candidate

CFG=dict(strong=.8,weak=.4,weakCount=2,cooldownSeconds=60)


class ActionAwareTest(unittest.TestCase):
    def turns(self,texts,times=None):
        return [dict(id=f't{i}',text=text,role='incoming',atSeconds=(times or list(range(0,15*len(texts),15)))[i]) for i,text in enumerate(texts)]

    def test_pressure_then_low_score_action_is_new_evidence(self):
        events=offers_v2(self.turns(['Không kể ai nhé','Chuyển MoMo giúp tôi']),[.9,.01],CFG)
        self.assertEqual(len(events),1)
        self.assertEqual(events[0]['turnIds'],['t0','t1'])

    def test_pressure_alone_is_local(self):
        self.assertEqual(offers_v2(self.turns(['Đừng nói ai']),[.9],CFG),[])

    def test_action_alone_is_not_risk_eligibility(self):
        self.assertEqual(offers_v2(self.turns(['Chuyển MoMo tiền cơm']),[.01],CFG),[])

    def test_action_before_pressure(self):
        self.assertEqual(len(offers_v2(self.turns(['Nạp MoMo cho tôi','Không được hỏi ai']),[.01,.9],CFG)),1)

    def test_expired_pressure(self):
        self.assertEqual(offers_v2(self.turns(['Đừng nói ai','Chuyển MoMo'],[0,1800]),[.9,.01],CFG),[])

    def test_outgoing_does_not_supply_action(self):
        ts=self.turns(['Đừng nói ai','Chuyển MoMo']);ts[1]['role']='outgoing'
        self.assertEqual(offers_v2(ts,[.9,.01],CFG),[])

    def test_retention_cap_removes_pressure(self):
        ts=self.turns(['Đừng nói ai']+['Xin chào']*20+['Chuyển MoMo'])
        self.assertEqual(offers_v2(ts,[.9]+[0]*21,CFG),[])

    def test_candidate_is_not_a_verdict(self):
        self.assertTrue(action_candidate('chuyen momo tra tien an'))
        self.assertFalse(action_candidate('MoMo là ví điện tử'))
        self.assertFalse(action_candidate('Đừng chuyển MoMo'))

    def test_new_request_obeys_cooldown(self):
        events=offers_v2(self.turns(['Không được hỏi','Chuyển MoMo lần này','Nạp MoMo khoản tiếp'],[0,15,30]),[.9,0,0],CFG)
        self.assertEqual([e['atSeconds'] for e in events],[17,77])
        self.assertTrue(events[1]['cooldownDelayed'])

    def test_decline_and_manual(self):
        ts=self.turns(['Đừng hỏi','Chuyển MoMo'])
        self.assertFalse(offers_v2(ts,[.9,0],CFG,approval='decline')[0]['approved'])
        self.assertTrue(offers_v2(ts,[0,0],CFG,manual=True)[0]['manual'])
