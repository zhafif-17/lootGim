import { SellerLayoutShell } from "@/components/layout/SellerNavigation";

export default function SellerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <SellerLayoutShell>{children}</SellerLayoutShell>;
}


