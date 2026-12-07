import '../styles.css';

export const metadata = { title: '동의대학교 | AI 검색 프로토타입', icons: { icon: 'data:,' } };

export default function RootLayout({ children }) {
  return <html lang="ko"><body>{children}</body></html>;
}
