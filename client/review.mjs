import { score } from '../training/inference.mjs';

export const windowMs = 30 * 60 * 1000;
export const turnLimit = 20;

export function redact(text) {
  return text.replace(/[\p{L}\p{N}_.+-]+@[\w.-]+\.[a-z]{2,}/giu, '[EMAIL]')
    .replace(/https?:\/\/\S+|\b(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?/giu, '[URL]')
    .replace(/(?<![\p{L}\p{N}_])\+?\d[\d .()-]{3,}\d(?![\p{L}\p{N}_])|\b\d{4,}\b/gu, '[NUMBER]');
}

function hasAction(text) {
  const plain = text.toLowerCase().replaceAll('đ', 'd').normalize('NFD').replace(/\p{M}/gu, '');
  return /\b(momo|vi tra sau|vay nhanh|vts)\b/.test(plain)
    && /\b(chuyen|nap|tra|thanh toan|vay|giai ngan|dong|gui)\b/.test(plain)
    && !/\b(dung|khong nen|khong can)\s+(chuyen|nap|tra|thanh toan|vay|dong|gui)\b/.test(plain);
}

export function validResult(result, request) {
  const verdicts = ['possible_risk', 'no_relevant_risk_found', 'insufficient_evidence'];
  const actions = ['wallet_topup', 'payment', 'transfer', 'pay_later_payment', 'quick_loan', 'none'];
  const tactics = ['authority', 'urgency', 'secrecy', 'reward', 'social_proof', 'relationship_pressure', 'escalation', 'other', 'none'];
  const ids = new Set(request.turns.map(turn => turn.id));
  const validIds = list => Array.isArray(list) && new Set(list).size === list.length && list.every(id => ids.has(id));
  return result && Object.keys(result).length === 7 && result.schemaVersion === '1.0'
    && result.requestId === request.requestId && verdicts.includes(result.verdict)
    && actions.includes(result.action) && tactics.includes(result.tactic)
    && validIds(result.actionEvidenceIds) && validIds(result.tacticEvidenceIds)
    && (result.verdict !== 'possible_risk' || (result.action !== 'none' && result.tactic !== 'none'
      && result.actionEvidenceIds.length > 0 && result.tacticEvidenceIds.length > 0));
}

export class Review {
  turns = [];
  listeners = new Set();
  state = { status: 'idle' };
  timer;
  expiry;
  pending;
  controller;
  pair;
  availableAt = 0;
  automaticReview = false;

  constructor(model, assess, preparePreview) {
    this.model = model;
    this.assess = assess;
    this.preparePreview = preparePreview;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  publish(state) {
    this.state = state;
    this.listeners.forEach(listener => listener(state));
  }

  invalidate() {
    clearTimeout(this.timer);
    this.preparation = undefined;
    this.pending = undefined;
    this.controller?.abort();
    this.controller = undefined;
    this.publish({ status: 'idle' });
  }

  clear() {
    this.automaticReview = false;
    clearTimeout(this.expiry);
    this.turns = [];
    this.pair = undefined;
    this.availableAt = 0;
    this.invalidate();
  }

  setAutomaticReview(allowed) {
    const revoked = this.automaticReview && !allowed;
    this.automaticReview = allowed === true;
    if (revoked) this.invalidate();
  }

  replace(turns) {
    const lastPair = this.pair;
    const cooldown = this.availableAt;
    const pending = this.pending;
    this.clear();
    this.availableAt = cooldown;
    for (const turn of turns) this.add(turn, false);
    this.updateEvidence();
    if (this.pair === lastPair) this.pending = pending;
    this.schedule();
  }

  restore(context) {
    this.clear();
    this.turns = (context?.turns ?? []).filter(turn => Date.now() - turn.at < windowMs);
    this.pair = context?.pair;
    this.availableAt = context?.availableAt ?? 0;
    this.scheduleExpiry();
  }

  scheduleExpiry() {
    clearTimeout(this.expiry);
    if (!this.turns.length) return;
    this.expiry = setTimeout(() => {
      this.turns = this.turns.filter(turn => Date.now() - turn.at < windowMs);
      this.invalidate();
      this.scheduleExpiry();
    }, Math.max(1, this.turns[0].at + windowMs - Date.now()));
  }

  add(turn, evaluate = true) {
    if (!turn.text.trim() || this.turns.some(item => item.id === turn.id)) return;
    const at = turn.at ?? Date.now();
    if (at <= Date.now() - windowMs) return;
    const { role, text, id } = turn;
    this.turns = [...this.turns.filter(item => at - item.at < windowMs), {
      id, role, text: text.slice(0, 4000), at,
      visualAction: ['momo_transfer', 'bank_transfer'].includes(turn.visualAction) ? turn.visualAction : undefined,
      score: role === 'incoming' ? score(this.model, text.slice(0, 4000)) : 0
    }].slice(-turnLimit);
    this.scheduleExpiry();
    if (evaluate && role === 'incoming') this.updateEvidence();
  }

  updateEvidence() {
    const { strong, weak, weakCount } = this.model.trigger;
    const recent = [];
    let pressure;
    let action;
    let visual;
    for (const item of this.turns.filter(item => item.role === 'incoming')) {
      recent.push(item);
      if (recent.length > 5) recent.shift();
      const supporting = recent.filter(candidate => candidate.score >= weak);
      if (item.score >= strong) pressure = item;
      else if (item.score >= weak && supporting.length >= weakCount) pressure = supporting.at(-weakCount);
      if (hasAction(item.text)) action = item;
      if (item.visualAction) visual = item;
    }
    if ((!pressure || !action) && !visual) return;
    const pair = visual && (!pressure || !action) ? JSON.stringify(['visual', visual.id]) : JSON.stringify([pressure.id, action.id]);
    if (pair === this.pair) return;
    this.pair = pair;
    this.pending ??= Date.now() + 2000;
    this.schedule();
  }

  schedule() {
    if (!this.pending || ['preparing', 'preview', 'loading'].includes(this.state.status)) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.preview({ automatic: true }), Math.max(this.pending, this.availableAt) - Date.now());
  }

  preview({ automatic = false } = {}) {
    if (['preparing', 'preview', 'loading'].includes(this.state.status)) return;
    if (this.preparePreview) {
      const preparation = Symbol();
      this.preparation = preparation;
      clearTimeout(this.timer);
      this.publish({ status: 'preparing' });
      let timer;
      const deadline = new Promise((_, reject) => { timer = setTimeout(() => reject(assessmentError('context_unavailable')), 30000); });
      return Promise.race([Promise.resolve().then(() => this.preparePreview()), deadline]).then(note => {
        if (this.preparation !== preparation) return;
        this.preparation = undefined;
        return this.showPreview(note, automatic);
      }, () => {
        if (this.preparation !== preparation) return;
        this.preparation = undefined;
        this.publish({ status: 'unavailable', code: 'context_unavailable' });
      }).finally(() => clearTimeout(timer));
    }
    return this.showPreview(undefined, automatic);
  }

  showPreview(note, automatic = false) {
    const turns = this.turns.filter(turn => Date.now() - turn.at < windowMs).map((turn, index) => ({
      id: 't' + (index + 1), role: turn.role, text: redact(turn.text)
    }));
    if (!turns.length) { this.publish({ status: 'idle' }); return; }
    this.pending = undefined;
    clearTimeout(this.timer);
    const request = { schemaVersion: '1.0', requestId: crypto.randomUUID(), turns };
    const autoSend = automatic && this.automaticReview;
    this.publish({ status: 'preview', request, body: JSON.stringify(request), note, automatic: autoSend });
    if (autoSend && this.automaticReview && this.state.status === 'preview') return this.approve();
  }

  dismiss() {
    if (this.state.status === 'preview') this.startCooldown();
    this.publish({ status: 'idle' });
    this.schedule();
  }

  startCooldown() {
    this.availableAt = Date.now() + this.model.trigger.cooldownSeconds * 1000;
  }

  async approve() {
    if (this.state.status !== 'preview') return;
    const { request, body } = this.state;
    const controller = new AbortController();
    this.controller = controller;
    this.startCooldown();
    this.publish({ status: 'loading' });
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const result = await this.assess(body, controller.signal);
      if (!validResult(result, request)) throw assessmentError('invalid_assessment');
      if (this.controller === controller) this.publish({ status: 'result', request, result });
    } catch (error) {
      if (this.controller === controller) this.publish({ status: 'unavailable', code: controller.signal.aborted ? 'request_timeout' : error.code || 'assessment_unavailable' });
    } finally {
      clearTimeout(timeout);
      if (this.controller === controller) {
        this.controller = undefined;
        this.schedule();
      }
    }
  }
}

export function assessmentError(code) {
  const error = new Error('Assessment unavailable'); error.code = code; return error;
}

export async function assessAt(endpoint, body, signal) {
  if (!endpoint) throw assessmentError('not_configured');
  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-scamo-consent': 'deepseek' },
      body, signal, credentials: 'omit', redirect: 'error', cache: 'no-store'
    });
  } catch { throw assessmentError(signal?.aborted ? 'request_timeout' : 'network_error'); }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const known = ['not_configured','rate_limited','origin_not_allowed','consent_required','invalid_request','invalid_assessment','provider_unavailable','provider_auth_error','provider_balance','request_timeout','assessment_unavailable'];
    throw assessmentError(known.includes(data.error) ? data.error : 'http_' + response.status);
  }
  try { return await response.json(); } catch { throw assessmentError('invalid_assessment'); }
}
