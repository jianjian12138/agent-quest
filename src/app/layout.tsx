import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AgentQuest | 产测双雄：从 Python 小白到 AI Agent 架构师",
  description:
    "纯前端 RPG 交互式编程学习游戏，暗黑机械朋克战术风，零基础产品经理与测试工程师的浏览器 Python & AI Agent 闯关实战。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="dark">
      <body className="min-h-screen bg-[#0B0F0E] text-[#E5ECE9]">
        {children}
      </body>
    </html>
  );
}
