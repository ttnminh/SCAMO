// Navigation and footer shared by the landing page and the editor page.
import s from './landing.module.css';

export const GITHUB_URL = 'https://github.com/ttnminh/momo-pls-hire-us';

// `home` is '' on the landing page and '/' elsewhere, so section links work on both pages.
export function SiteNav({ home = '' }) {
  return <nav className={s.nav} data-anim="nav">
    <a href={home ? '/' : '#top'} className={s.brand} aria-label="ScaMo, về trang chủ">
      <img src="/brand/scamo-mark.svg" alt="" width="40" height="40" />
      <span>Sca<em>Mo</em></span>
    </a>
    <div className={s.navLinks}>
      <a href={home + '#thuc-trang'}>Thực trạng</a>
      <a href={home + '#momo'}>MoMo đã làm</a>
      <a href={home + '#scamo'}>ScaMo làm gì</a>
      <a href={home + '#tai-ve'}>Tải về</a>
      <a href="/thu-ngay">Dùng thử</a>
    </div>
    <a className={`${s.btn} ${s.btnSmall}`} href={GITHUB_URL} target="_blank" rel="noreferrer">GitHub ↗</a>
  </nav>;
}

export function SiteFooter() {
  return <footer className={s.footer}>
    <div className={s.brand}>
      <img src="/brand/scamo-mark.svg" alt="" width="32" height="32" />
      <span>Sca<em>Mo</em></span>
    </div>
    <p>
      ScaMo là dự án độc lập hỗ trợ người dùng MoMo, không phải sản phẩm chính thức của MoMo.
      Hội thoại mẫu trên trang là ví dụ hư cấu. Số liệu lấy từ các nguồn được dẫn kèm.
    </p>
    <a href={GITHUB_URL} target="_blank" rel="noreferrer">GitHub ↗</a>
  </footer>;
}
