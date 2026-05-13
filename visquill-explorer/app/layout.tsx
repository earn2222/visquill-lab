import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "VisQuill Lab",
  description: "VisQuill Lab — interactive demos and reusable components built with the VisQuill GDK",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-slate-50 text-slate-900 overflow-hidden h-screen flex flex-col`}>
        {children}
      </body>
    </html>
  );
}
