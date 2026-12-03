'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import model from '../../artifacts/screening-model.json';
import replay from '../../data/public-replay.json';
import { assessAt, Review } from '../../client/review.mjs';
import { mountEditor } from '../../client/editor.mjs';
import { SiteFooter, SiteNav } from '../SiteChrome';
import s from '../landing.module.css';
import e from './editor.module.css';

gsap.registerPlugin(useGSAP, SplitText);

const STEPS = [
  ['Nhập hội thoại', 'Thêm từng tin nhắn theo thứ tự. Chọn “Người kia” hoặc “Bạn” cho mỗi tin. Bạn cũng có thể chọn một hội thoại mẫu.'],
  ['Duyệt bản xem trước', 'Bấm “Yêu cầu đánh giá”. ScaMo che email, đường dẫn và các dãy số như số điện thoại, số tài khoản trước khi hiện bản xem trước.'],
  ['Đọc kết luận', 'Chỉ khi bạn bấm “Đồng ý gửi”, nội dung mới được gửi đi. Kết quả chỉ ra tin nhắn làm bằng chứng.']
];

export default function Page() {
  const root = useRef(null);
  const editor = useRef(null);

  useEffect(() => mountEditor(editor.current, new Review(model, (body, signal) => assessAt('/assess', body, signal)), replay.fixtures), []);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const title = SplitText.create('[data-anim="title"]', { type: 'words', mask: 'words' });
      gsap.set('[data-anim="title"]', { autoAlpha: 1 });
      gsap.timeline({ defaults: { ease: 'power4.out' } })
        .from('[data-anim="nav"]', { y: -80, autoAlpha: 0, duration: 0.6 })
        .from(title.words, { yPercent: 110, stagger: 0.06, duration: 0.7 }, '-=0.3')
        .from('[data-anim="lead"]', { y: 20, autoAlpha: 0, duration: 0.5 }, '-=0.4')
        .from('[data-anim="panel"]', { y: 60, rotate: -1.5, autoAlpha: 0, duration: 0.7, ease: 'back.out(1.5)', clearProps: 'transform' }, '-=0.3')
        .from('[data-anim="step"]', { x: 40, autoAlpha: 0, stagger: 0.1, duration: 0.5, ease: 'back.out(1.6)', clearProps: 'transform' }, '-=0.5');

      // The editor builds its own DOM. Animate new message rows and each new result panel.
      const observer = new MutationObserver(records => {
        for (const record of records) {
          for (const node of record.addedNodes) {
            if (!(node instanceof HTMLElement)) continue;
            if (node.classList.contains('turn')) gsap.from(node, { y: 16, opacity: 0, duration: 0.35, ease: 'back.out(2)' });
            if (record.target.tagName === 'SECTION' && node === record.target.firstChild) {
              gsap.from(record.target, { scale: 0.92, rotate: -1, duration: 0.45, ease: 'back.out(2)' });
            }
          }
        }
      });
      observer.observe(editor.current, { childList: true, subtree: true });
      return () => { observer.disconnect(); title.revert(); };
    });
  }, { scope: root });

  return <div ref={root} className={s.page}>
    <SiteNav home="/" />
    <main className={e.main}>
      <header className={e.header}>
        <p className={s.kicker}>Dùng thử ScaMo trên web</p>
        <h1 data-anim="title">Kiểm tra một <mark>đoạn hội thoại.</mark></h1>
        <p className={s.lead} data-anim="lead">
          Dán các tin nhắn bạn nhận được để xem có dấu hiệu gây áp lực đi kèm yêu cầu nạp, chuyển, thanh toán hoặc vay qua MoMo hay không.
        </p>
      </header>

      <div className={e.layout}>
        <section className={e.panel} data-anim="panel" aria-label="Trình nhập hội thoại">
          <div className={e.panelBar}><span>Hội thoại của bạn</span><span className={e.limit}>Tối đa 20 tin</span></div>
          <div ref={editor} className={e.editor} />
        </section>

        <aside className={e.aside}>
          {STEPS.map(([title, body], index) => (
            <article key={title} className={e.step} data-anim="step">
              <p className={e.stepNo}>0{index + 1}</p>
              <div><h2>{title}</h2><p>{body}</p></div>
            </article>
          ))}
          <p className={e.status} data-anim="step">
            Bạn quyết định nội dung gửi đi. Chỉ bản xem trước đã được bạn đồng ý mới được gửi đến DeepSeek để đánh giá.
          </p>
          <a className={`${s.btn} ${s.btnGhost}`} href="/#tai-ve" data-anim="step">Cài tiện ích cho Zalo Web →</a>
        </aside>
      </div>
    </main>
    <SiteFooter />
  </div>;
}
