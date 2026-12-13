import type { Metadata } from "next";
import { FreshFlowProvider } from "@/context/FreshFlowContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "FreshFlow | スーパーやまぶき 惣菜AI製造・見切り最適化",
  description:
    "4週同曜日平均・天気リカバリー・チーフ暗黙知学習・QR事前予約を統合した惣菜ロス削減プロトタイプ",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#f8fafc] text-[#0f172a]">
        <FreshFlowProvider>{children}</FreshFlowProvider>
      </body>
    </html>
  );
}
