import { Be_Vietnam_Pro, JetBrains_Mono } from 'next/font/google';

const sans = Be_Vietnam_Pro({ subsets: ['vietnamese', 'latin'], weight: ['400', '600', '800', '900'], variable: '--font-sans' });
const mono = JetBrains_Mono({ subsets: ['vietnamese', 'latin'], weight: ['500', '700'], variable: '--font-mono' });

export const metadata = {
  title: 'ScaMo — Dừng lừa đảo ngay trong khung chat',
  description: 'ScaMo nhận diện dấu hiệu thao túng trong hội thoại trước khi bạn chuyển tiền bằng MoMo.'
};

export default function Layout({ children }) {
  return <html lang="vi" className={sans.variable + ' ' + mono.variable}><body>{children}</body></html>;
}
