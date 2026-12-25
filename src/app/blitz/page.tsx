import type { Metadata } from "next";
import { BlitzArenaView } from "@/components/BlitzArenaView";

export const metadata: Metadata = {
  title: "60 秒闪电 Bug 狙击 · AgentQuest",
  description: "快节奏 Python 与 AI Agent 实战 Bug 狙击挑战，支持 1/2/3/4 秒答与算力币结算。",
};

export default function BlitzPage() {
  return <BlitzArenaView />;
}
