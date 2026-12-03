'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import s from './landing.module.css';
import { GITHUB_URL, SiteFooter, SiteNav } from './SiteChrome';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);


const SOURCES = {
  vov: { label: 'VOV, 24/04/2026 — số liệu Bộ Công an', url: 'https://vov.vn/phap-luat/thiet-hai-tu-lua-dao-truc-tuyen-len-toi-8000-ty-dong-trong-nam-2025-post1286479.vov' },
  tuoitre: { label: 'Tuổi Trẻ/Người Lao Động, 29/12/2025 — Cục Cảnh sát hình sự', url: 'https://tuoitre.vn/nld/bo-cong-an-5-nam-viet-nam-mat-gan-40000-ti-dong-vi-lua-dao-truc-tuyen-19625122919210539.htm' },
  dantri: { label: 'Dân trí, 08/01/2026 — báo cáo Hiệp hội An ninh mạng Quốc gia (NCA)', url: 'https://dantri.com.vn/cong-nghe/nam-2025-nan-lua-dao-truc-tuyen-giam-nguoi-viet-van-mat-hon-6000-ty-dong-20260107104833121.htm' },
  momoA05: { label: 'MoMo, 09/07/2026 — hợp tác với Cục A05, Bộ Công an', url: 'https://www.momo.vn/tin-tuc/thong-bao/momo-va-bo-cong-an-dong-hop-tac-day-lui-lua-dao-8893' },
  nqs: { label: 'Người Quan Sát, 21/05/2026 — phát biểu của Tổng Giám đốc MoMo', url: 'https://nguoiquansat.vn/tong-giam-doc-momo-moi-ngay-he-thong-ai-cua-momo-phat-hien-va-canh-bao-gan-29-000-giao-dich-bat-thuong-293148.html' },
  vnexpress: { label: 'VnExpress, 27/11/2026 — hệ thống AI của MoMo', url: 'https://vnexpress.net/ai-tao-cu-phanh-ngan-rui-ro-dong-tien-tren-momo-5148006.html' },
  biometric: { label: 'MoMo — xác thực sinh trắc học theo Thông tư 40/2024/TT-NHNN', url: 'https://www.momo.vn/sinh-trac-hoc' },
  network: { label: 'Thị trường Tài chính Tiền tệ, 17/11/2026 — đề xuất mạng lưới cảnh báo', url: 'https://thitruongtaichinhtiente.vn/momo-de-xuat-mang-luoi-canh-bao-rui-ro-truc-tuyen-da-nganh-87111.html' }
};

const STATS = [
  { value: 8000, above: 'hơn', unit: 'tỷ đồng', text: 'thiệt hại do lừa đảo trực tuyến tại Việt Nam năm 2025.', source: 'vov', tone: 'magenta' },
  { value: 24295, unit: 'vụ', text: 'lừa đảo trực tuyến trong giai đoạn 2020–2025, gây thiệt hại gần 40.000 tỉ đồng.', source: 'tuoitre', tone: 'yellow' },
  { value: 555, prefix: '1/', unit: 'người', text: 'bị lừa trong năm 2025 (tỷ lệ 0,18%, giảm từ 0,45% năm 2024).', source: 'dantri', tone: 'pink' },
  { value: 34.13, decimals: 2, unit: '%', text: 'người dùng gặp sự cố liên quan đến mã độc năm 2025, tăng từ 23,4%.', source: 'dantri', tone: 'mint' }
];

const SCAM_TYPES = [
  ['Giả danh cơ quan chức năng', 'Đặc biệt là giả danh công an, yêu cầu phối hợp điều tra.'],
  ['Thông báo trúng thưởng, quà tặng', 'Đòi nộp phí để nhận quà không có thật.'],
  ['Mời đầu tư lợi nhuận cao', 'Hứa lãi khủng, rút tiền được vài lần rồi chiếm đoạt.'],
  ['Giả danh shipper', 'Thu phí giao hàng, gửi đường dẫn thanh toán giả.'],
  ['Lừa tình cảm, kết bạn', 'Tạo quan hệ thân thiết rồi mượn tiền, nhờ chuyển tiền.']
];

const MOMO_MEASURES = [
  { tag: 'Tầng giao dịch', title: 'AI chấm điểm rủi ro theo thời gian thực', body: 'Hàng chục mô hình AI đánh giá từng giao dịch. Theo MoMo, hệ thống phát hiện và cảnh báo gần 29.000 giao dịch bất thường mỗi ngày.', source: 'nqs' },
  { tag: 'Khoảng dừng', title: 'Cảnh báo để người dùng tự dừng lại', body: 'Khi người dùng có thể đang bị dẫn dắt, MoMo hiện cảnh báo thay vì chỉ chặn. Theo MoMo, 99,5% người nhận cảnh báo đã dừng lại kiểm tra.', source: 'nqs' },
  { tag: 'Tầng xác thực', title: 'Sinh trắc học khuôn mặt và chống deepfake', body: 'Từ 01/01/2025, theo Thông tư 40/2024/TT-NHNN, chỉ tài khoản đã xác thực sinh trắc học khuôn mặt được chuyển tiền và thanh toán. MoMo bổ sung công nghệ chống giả mạo sinh trắc học và deepfake.', source: ['biometric', 'momoA05'] },
  { tag: 'Tầng mạng lưới', title: 'Đồ thị liên kết tài khoản', body: 'Graph Network nối tài khoản, thiết bị và địa chỉ IP để tìm các cụm tài khoản có liên quan đến lừa đảo.', source: 'momoA05' },
  { tag: 'Hợp tác', title: 'Cùng Bộ Công an đẩy lùi lừa đảo', body: 'MoMo hợp tác với Cục An ninh mạng và phòng, chống tội phạm sử dụng công nghệ cao (A05) và đồng tổ chức diễn đàn Digital Trust in Finance 2026.', source: 'momoA05' },
  { tag: 'Đề xuất', title: 'Mạng lưới cảnh báo rủi ro đa ngành', body: 'Tháng 11/2026, MoMo đề xuất kết nối viễn thông, mạng xã hội, vận chuyển và ngân hàng qua một trung tâm AI. Đây vẫn là đề xuất.', source: 'network' }
];

const STEPS = [
  ['Sàng lọc ngay trên máy', 'Mô hình tiếng Việt chạy trong trình duyệt và chấm điểm từng tin nhắn đến. Văn bản chưa rời khỏi máy của bạn.'],
  ['Bạn duyệt trước khi gửi', 'Khi có dấu hiệu gây áp lực kèm yêu cầu dùng MoMo, ScaMo hiện bản xem trước đã che thông tin. Chỉ khi bạn đồng ý, nội dung mới được gửi đi đánh giá.'],
  ['Kết luận kèm bằng chứng', 'Kết quả bằng tiếng Việt chỉ rõ tin nhắn nào là yêu cầu giao dịch, tin nhắn nào là chiêu gây áp lực.']
];

const CHAT = [
  { who: 'them', text: 'Tôi là cán bộ công an quận. Tài khoản của anh liên quan đến một vụ rửa tiền.' },
  { who: 'me', text: 'Sao lại là tôi? Tôi không biết gì cả.' },
  { who: 'them', text: 'Anh phải hợp tác ngay, không được nói với người nhà. Trong 15 phút nữa sẽ có lệnh bắt.', flag: true },
  { who: 'them', text: 'Mở MoMo, chuyển 20 triệu vào tài khoản tạm giữ này để chứng minh trong sạch.', flag: true }
];

const TICKER = ['Giả danh công an', 'Trúng thưởng', 'Đầu tư lãi khủng', 'Shipper giả', 'Lừa tình cảm', 'Deepfake'];

function Source({ id }) {
  const src = SOURCES[id];
  return <a className={s.source} href={src.url} target="_blank" rel="noreferrer">Nguồn: {src.label} ↗</a>;
}

function formatNumber(value, decimals = 0) {
  return value.toLocaleString('vi-VN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function countUp(node) {
  const target = Number(node.dataset.count);
  const decimals = Number(node.dataset.decimals || 0);
  const counter = { value: 0 };
  gsap.to(counter, {
    value: target, duration: 1.6, ease: 'power2.out',
    onUpdate: () => { node.textContent = formatNumber(counter.value, decimals); },
    onComplete: () => { node.textContent = formatNumber(target, decimals); }
  });
}

export default function Landing({ download, version }) {
  const root = useRef(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // CSS hides [data-anim] elements before hydration (see landing.module.css).
      // Every tween here uses autoAlpha, so GSAP makes each element visible when it animates.
      // Split words, not characters: Vietnamese diacritics can detach from base letters.
      const title = SplitText.create('[data-anim="title"]', { type: 'words', mask: 'words' });
      gsap.set('[data-anim="title"]', { autoAlpha: 1 });
      const intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
      intro
        .from('[data-anim="nav"]', { y: -80, autoAlpha: 0, duration: 0.7 })
        .from(title.words, { yPercent: 110, stagger: 0.06, duration: 0.8 }, '-=0.3')
        .from('[data-anim="lead"]', { y: 24, autoAlpha: 0, duration: 0.6 }, '-=0.4')
        .from('[data-anim="cta"] > *', { y: 30, autoAlpha: 0, scale: 0.9, stagger: 0.08, duration: 0.5, ease: 'back.out(2)', clearProps: 'transform' }, '-=0.3')
        .from('[data-anim="phone"]', { x: 120, rotate: 8, autoAlpha: 0, duration: 0.9 }, 0.3)
        .from('[data-anim="bubble"]', { y: 20, scale: 0.8, autoAlpha: 0, stagger: 0.45, duration: 0.45, ease: 'back.out(1.8)' }, '-=0.2')
        .to('[data-flag="true"]', { backgroundColor: '#FFE45C', duration: 0.3, stagger: 0.15 })
        .from('[data-anim="alert"]', { scale: 0, rotate: -25, autoAlpha: 0, duration: 0.6, ease: 'elastic.out(1, 0.5)' })
        .to('[data-anim="alert"]', { x: 6, yoyo: true, repeat: 5, duration: 0.05, ease: 'none' });

      gsap.to('[data-anim="sticker"]', { rotate: 360, duration: 14, repeat: -1, ease: 'none' });
      gsap.to('[data-anim="ticker"]', { xPercent: -50, duration: 22, repeat: -1, ease: 'none' });

      // Set the hidden state before the first paint. If the batch set it on enter,
      // visible cards would jump back to hidden and replay, which is the scroll stutter.
      const counters = gsap.utils.toArray('[data-count]');
      // Keep the final width while counting, so the unit and the card height do not jump.
      counters.forEach(node => {
        node.style.minWidth = node.getBoundingClientRect().width + 'px';
        node.textContent = formatNumber(0, Number(node.dataset.decimals || 0));
      });
      // will-change gives each element its own layer while it animates, so the page layer is not repainted
      // every frame. clearProps removes it when the tween ends.
      const layer = 'transform, opacity';
      gsap.set('[data-anim="card"]', { autoAlpha: 0, y: 60, willChange: layer });
      ScrollTrigger.batch('[data-anim="card"]', {
        start: 'top 88%', once: true,
        onEnter: batch => {
          gsap.to(batch, { autoAlpha: 1, y: 0, stagger: 0.1, duration: 0.6, ease: 'back.out(1.4)', clearProps: 'transform,willChange' });
          batch.flatMap(card => [...card.querySelectorAll('[data-count]')]).forEach(countUp);
        }
      });

      gsap.utils.toArray('[data-anim="heading"]').forEach(node => {
        gsap.set(node, { willChange: layer });
        gsap.from(node, { x: -60, autoAlpha: 0, duration: 0.7, ease: 'power3.out', clearProps: 'transform,willChange', scrollTrigger: { trigger: node, start: 'top 85%', once: true } });
      });

      gsap.set('[data-anim="rank"], [data-anim="node"], [data-anim="download"]', { willChange: layer });
      gsap.from('[data-anim="rank"]', {
        x: -40, autoAlpha: 0, stagger: 0.12, duration: 0.5, ease: 'power3.out', clearProps: 'transform,willChange',
        scrollTrigger: { trigger: '[data-anim="ranks"]', start: 'top 80%', once: true }
      });

      gsap.timeline({ scrollTrigger: { trigger: '[data-anim="flow"]', start: 'top 75%', end: 'bottom 60%', scrub: 0.6 } })
        .from('[data-anim="node"]', { y: 40, autoAlpha: 0, stagger: 0.3 })
        .from('[data-anim="arrow"]', { scaleX: 0, autoAlpha: 0, transformOrigin: 'left center', stagger: 0.3 }, 0.15);

      gsap.from('[data-anim="download"]', {
        y: 80, rotate: -2, autoAlpha: 0, duration: 0.8, ease: 'back.out(1.6)', clearProps: 'transform,willChange',
        scrollTrigger: { trigger: '[data-anim="download"]', start: 'top 85%', once: true }
      });

      return () => {
        title.revert();
        counters.forEach(node => {
          node.style.minWidth = '';
          node.textContent = formatNumber(Number(node.dataset.count), Number(node.dataset.decimals || 0));
        });
      };
    });
  }, { scope: root });

  return <div ref={root} className={s.page}>
    <SiteNav />

    <header className={s.hero} id="top">
      <div className={s.heroText}>
        <p className={s.kicker}>Giải pháp hỗ trợ chống lừa đảo cho người dùng MoMo</p>
        <h1 data-anim="title">Cảnh báo lừa đảo ngay trong <mark>khung chat.</mark></h1>
        <p className={s.lead} data-anim="lead">
          Kẻ gian dẫn dắt nạn nhân qua tin nhắn trước khi họ mở MoMo. ScaMo đọc hội thoại Zalo Web và cảnh báo khi
          thấy dấu hiệu gây áp lực đi kèm yêu cầu nạp, chuyển hoặc thanh toán bằng MoMo.
        </p>
        <div className={s.cta} data-anim="cta">
          <a className={`${s.btn} ${s.btnPrimary}`} href="#tai-ve">Tải tiện ích Chrome</a>
          <a className={s.btn} href={GITHUB_URL} target="_blank" rel="noreferrer">Xem mã nguồn</a>
          <a className={`${s.btn} ${s.btnGhost}`} href="/thu-ngay">Dùng thử trên web →</a>
        </div>
      </div>

      <div className={s.phone} data-anim="phone" aria-label="Hội thoại minh họa">
        <div className={s.phoneBar}><span>Zalo Web</span><span className={s.phoneTag}>Minh họa</span></div>
        <div className={s.chat}>
          {CHAT.map((msg, index) => (
            <p key={index} data-anim="bubble" data-flag={msg.flag ? 'true' : undefined}
              className={msg.who === 'me' ? `${s.bubble} ${s.mine}` : s.bubble}>{msg.text}</p>
          ))}
        </div>
        <div className={s.alert} data-anim="alert" role="note">
          <strong>⚠ ScaMo: có dấu hiệu thao túng</strong>
          <span>Yêu cầu chuyển tiền qua MoMo đi kèm đe dọa và giới hạn thời gian. Hãy tạm dừng và xác minh qua kênh chính thức.</span>
        </div>
        <div className={s.sticker} data-anim="sticker" aria-hidden="true">DỪNG LẠI • KIỂM TRA • PHÁT HIỆN • CẢNH BÁO •</div>
      </div>
    </header>

    <div className={s.tickerWrap} aria-hidden="true">
      <div className={s.ticker} data-anim="ticker">
        {[...TICKER, ...TICKER, ...TICKER, ...TICKER].map((item, index) => <span key={index}>{item} ✶</span>)}
      </div>
    </div>

    <section className={s.section} id="thuc-trang">
      <p className={s.label}>01 — Thực trạng</p>
      <h2 data-anim="heading">Lừa đảo trực tuyến vẫn lấy đi hàng nghìn tỷ đồng mỗi năm.</h2>
      <div className={s.stats}>
        {STATS.map(stat => (
          <article key={stat.text} className={`${s.card} ${s[stat.tone]}`} data-anim="card">
            <p className={s.statValue}>
              {stat.above && <span className={s.above}>{stat.above}</span>}{stat.prefix}<span className={s.count} data-count={stat.value} data-decimals={stat.decimals}>{formatNumber(stat.value, stat.decimals)}</span>
              {' '}<small>{stat.unit}</small>
            </p>
            <p>{stat.text}</p>
            <Source id={stat.source} />
          </article>
        ))}
      </div>

      <div className={s.split}>
        <div>
          <h3 data-anim="heading">5 hình thức lừa đảo phổ biến nhất năm 2025</h3>
          <p>Theo Hiệp hội An ninh mạng Quốc gia, giả danh công an đứng đầu. Phần lớn các kịch bản đều diễn ra qua tin nhắn trước khi có giao dịch.</p>
          <Source id="dantri" />
        </div>
        <ol className={s.ranks} data-anim="ranks">
          {SCAM_TYPES.map(([title, body]) => (
            <li key={title} data-anim="rank"><strong>{title}</strong><span>{body}</span></li>
          ))}
        </ol>
      </div>
    </section>

    <section className={`${s.section} ${s.dark}`} id="momo">
      <p className={s.label}>02 — MoMo đã làm gì</p>
      <h2 data-anim="heading">MoMo bảo vệ người dùng ở thời điểm giao dịch.</h2>
      <p className={s.sectionLead}>
        MoMo dùng AI, sinh trắc học và phân tích mạng lưới để phát hiện giao dịch bất thường.
      </p>
      <div className={s.grid}>
        {MOMO_MEASURES.map(item => (
          <article key={item.title} className={s.card} data-anim="card">
            <p className={s.tag}>{item.tag}</p>
            <h3>{item.title}</h3>
            <p>{item.body}</p>
            {[item.source].flat().map(id => <Source key={id} id={id} />)}
          </article>
        ))}
      </div>
    </section>

    <section className={s.section} id="scamo">
      <p className={s.label}>03 — ScaMo hỗ trợ ở đâu</p>
      <h2 className={s.contextHeading} data-anim="heading"><span className={s.titleLine}>Cảnh báo sớm hơn <span className={s.phrase}>một bước:</span></span><mark>trước khi <span className={s.phrase}>mở MoMo.</span></mark></h2>
      <p className={s.sectionLead}>
        Khi giao dịch bắt đầu, nạn nhân thường đã bị thuyết phục. ScaMo bổ sung một lớp nhắc nhở ở tầng hội thoại, nơi kẻ gian dùng đe dọa và phương thức thao túng.
      </p>

      <div className={s.flow} data-anim="flow">
        <div className={s.node} data-anim="node"><b>1</b>Tin nhắn trên Zalo</div>
        <div className={s.arrow} data-anim="arrow" aria-hidden="true" />
        <div className={`${s.node} ${s.nodeHot}`} data-anim="node"><b>2</b>ScaMo cảnh báo</div>
        <div className={s.arrow} data-anim="arrow" aria-hidden="true" />
        <div className={s.node} data-anim="node"><b>3</b>Mở ứng dụng MoMo</div>
        <div className={s.arrow} data-anim="arrow" aria-hidden="true" />
        <div className={s.node} data-anim="node"><b>4</b>AI của MoMo kiểm tra giao dịch</div>
      </div>

      <div className={s.steps}>
        {STEPS.map(([title, body], index) => (
          <article key={title} className={s.card} data-anim="card">
            <p className={s.stepNo}>0{index + 1}</p>
            <h3>{title}</h3>
            <p>{body}</p>
          </article>
        ))}
      </div>
    </section>

    <section className={s.section} id="tai-ve">
      <div className={s.download} data-anim="download">
        <div>
          <p className={s.label}>04 — Tải về</p>
          <h2><span className={s.phrase}>Cài ScaMo</span>{' '}<span className={s.phrase}>cho Chrome</span></h2>
          <ol className={s.install}>
            <li>Tải tệp ZIP và giải nén.</li>
            <li>Mở <code>chrome://extensions</code>, bật <b>Developer mode</b>.</li>
            <li>Chọn <b>Load unpacked</b>, trỏ đến thư mục vừa giải nén.</li>
            <li>Mở cuộc trò chuyện Zalo, bấm biểu tượng ScaMo, chọn <b>Bật theo dõi</b>.</li>
          </ol>
        </div>
        <div className={s.downloadActions}>
          {download
            ? <a className={`${s.btn} ${s.btnPrimary} ${s.btnBig}`} href={download} download>Tải ScaMo {version} (.zip)</a>
            : <p className={s.missing}>Bản đóng gói chưa có trên máy chủ này. Chạy <code>npm run extension</code> rồi build lại trang.</p>}
          <a className={`${s.btn} ${s.btnBig}`} href={GITHUB_URL} target="_blank" rel="noreferrer">Mã nguồn trên GitHub ↗</a>
          <a className={`${s.btn} ${s.btnGhost}`} href="/thu-ngay">Hoặc dùng thử trên web →</a>
        </div>
      </div>
    </section>

    <SiteFooter />
  </div>;
}
