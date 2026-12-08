// Root layout kosong karena locale layout di app/[locale]/layout.tsx
// yang menangani html, body, ToastProvider, dan NextIntlClientProvider.
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
