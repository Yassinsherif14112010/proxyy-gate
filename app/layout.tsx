import type { Metadata } from 'next';
import { IBM_Plex_Sans_Arabic, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex-arabic',
  display: 'swap',
});

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'بوابة مسار — Masar Web Proxy',
  description:
    'خدمة ويب بروكسي سريعة وآمنة لتصفح المواقع عبر خادم وسيط مع عرض عنوان IP الخادم ورابط الدخول المباشر.',
  openGraph: {
    title: 'بوابة مسار — Masar Web Proxy',
    description:
      'خدمة ويب بروكسي سريعة وآمنة لتصفح المواقع عبر خادم وسيط مع عرض عنوان IP الخادم ورابط الدخول المباشر.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'بوابة مسار — Masar Web Proxy',
    description:
      'خدمة ويب بروكسي سريعة وآمنة لتصفح المواقع عبر خادم وسيط مع عرض عنوان IP الخادم ورابط الدخول المباشر.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${plexArabic.variable} ${plexMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="font-sans bg-slate-50 text-slate-900 antialiased selection:bg-teal-100 selection:text-teal-900"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
