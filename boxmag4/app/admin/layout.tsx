import type { Metadata } from "next";
import AdminChrome from "./components/AdminChrome";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div lang="ro">
      <AdminChrome>{children}</AdminChrome>
    </div>
  );
}
