import type { Metadata } from "next";
import type { ReactNode } from "react";
import { name as packageName } from "../../package.json";
import { getProjectDisplayName } from "../lib/project-info";
import { AppNavigation } from "./app-navigation";
import "./globals.css";

const appName = getProjectDisplayName(packageName);

export const metadata: Metadata = {
  title: appName,
  description: "수입과 지출을 기록하고 월별 내역을 확인하는 가계부",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <AppNavigation appName={appName} />
        {children}
      </body>
    </html>
  );
}
