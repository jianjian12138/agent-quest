import type { OperatorProfile, OperatorStar } from "./operators";
import type { GameProgress } from "./progressStore";
import { getLocalDateKey } from "./progressStore";

export interface PosterInput {
  operator: OperatorProfile;
  operatorStar: OperatorStar;
  progress: GameProgress;
  totalLevels: number;
  bossClearedCount: number;
  totalBossLevels: number;
  azhiStage: 0 | 1 | 2 | 3 | 4 | 5;
  azhiStageTitle: string;
}

const FONT_SANS = '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
const FONT_MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

function computeAgentCode(progress: GameProgress, operator: OperatorProfile): string {
  const seed = `${operator.codename}:${progress.xp}:${progress.clearedLevelIds.length}:${progress.totalCheckInDays}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = String(Math.abs(hash) % 10000).padStart(4, "0");
  return `AQ-2026-${suffix}`;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  len: number,
  color: string,
  lineWidth = 4
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  // Top-left
  ctx.beginPath();
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);
  ctx.stroke();
  // Top-right
  ctx.beginPath();
  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);
  ctx.stroke();
  // Bottom-left
  ctx.beginPath();
  ctx.moveTo(x, y + h - len);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + len, y + h);
  ctx.stroke();
  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(x + w - len, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - len);
  ctx.stroke();
  ctx.restore();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) * 0.25;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Pure frontend 1080×1440 (3:4) Cyberpunk Battle Report Poster Generator.
 * Uses only HTML5 Canvas & system-safe fonts (zero backend / zero external font errors).
 */
export async function generateBattlePosterDataUrl(
  input: PosterInput
): Promise<string> {
  const W = 1080;
  const H = 1440;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("当前浏览器不支持 Canvas 2D 绘图。");
  }

  const {
    operator,
    operatorStar,
    progress,
    totalLevels,
    bossClearedCount,
    totalBossLevels,
    azhiStage,
    azhiStageTitle,
  } = input;

  // 1. Dark Hangar Background + Subtle Ambient Radial Glow
  ctx.fillStyle = "#080D0B";
  ctx.fillRect(0, 0, W, H);

  const glowColor =
    operatorStar === 3
      ? "rgba(245, 158, 11, 0.20)"
      : "rgba(110, 231, 183, 0.16)";
  const topGlow = ctx.createRadialGradient(W * 0.5, 290, 40, W * 0.5, 290, 560);
  topGlow.addColorStop(0, glowColor);
  topGlow.addColorStop(1, "rgba(8, 13, 11, 0)");
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, W, 900);

  // Micro grid pattern
  ctx.strokeStyle = "rgba(110, 231, 183, 0.055)";
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= W; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 0; gy <= H; gy += 40) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Outer tactical frame
  drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 24);
  ctx.strokeStyle = "rgba(110, 231, 183, 0.26)";
  ctx.lineWidth = 2;
  ctx.stroke();

  drawCornerBrackets(ctx, 36, 36, W - 72, H - 72, 46, "#6EE7B7", 5);
  drawCornerBrackets(ctx, 52, 52, W - 104, H - 104, 24, "#F97316", 3);

  // 2. Top Header
  ctx.fillStyle = "#6EE7B7";
  ctx.font = `700 22px ${FONT_MONO}`;
  ctx.fillText("AGENT QUEST // 产测特战行动档案", 80, 108);

  const agentCode = computeAgentCode(progress, operator);
  ctx.fillStyle = "#9BB0A7";
  ctx.font = `700 20px ${FONT_MONO}`;
  ctx.textAlign = "right";
  ctx.fillText(`ID: ${agentCode}`, W - 80, 108);
  ctx.textAlign = "left";

  // Accent bar
  ctx.fillStyle = "#F97316";
  ctx.fillRect(80, 130, 8, 56);

  ctx.fillStyle = "#E5ECE9";
  ctx.font = `800 44px ${FONT_SANS}`;
  ctx.fillText("特战结业战绩海报", 106, 174);

  // Star pill on top right
  const starBorder =
    operatorStar === 3 ? "#F59E0B" : operatorStar === 2 ? "#6EE7B7" : "#475569";
  const starFill =
    operatorStar === 3
      ? "rgba(245, 158, 11, 0.22)"
      : operatorStar === 2
        ? "rgba(110, 231, 183, 0.18)"
        : "rgba(30, 41, 59, 0.7)";
  const starText =
    operatorStar === 3
      ? "★★★ 满星殿堂"
      : operatorStar === 2
        ? "★★ 精锐晋升"
        : "★ 标准战术";

  drawRoundedRect(ctx, W - 290, 134, 210, 48, 24);
  ctx.fillStyle = starFill;
  ctx.fill();
  ctx.strokeStyle = starBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = operatorStar === 3 ? "#FDE68A" : "#6EE7B7";
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.textAlign = "center";
  ctx.fillText(starText, W - 185, 166);
  ctx.textAlign = "left";

  // 3. Operator Portrait Hangar Frame (16:9 area)
  const frameX = 80;
  const frameY = 220;
  const frameW = W - 160;
  const frameH = 518;

  ctx.save();
  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 20);
  ctx.clip();

  ctx.fillStyle = "#0D1512";
  ctx.fillRect(frameX, frameY, frameW, frameH);

  const img = await loadImage(operator.imagePath);
  if (img) {
    drawCoverImage(ctx, img, frameX, frameY, frameW, frameH);
  } else {
    // Graceful geometric fallback
    const grad = ctx.createRadialGradient(
      frameX + frameW / 2,
      frameY + frameH / 2,
      30,
      frameX + frameW / 2,
      frameY + frameH / 2,
      260
    );
    grad.addColorStop(0, operator.accentHex);
    grad.addColorStop(1, "#0B0F0E");
    ctx.fillStyle = grad;
    ctx.fillRect(frameX, frameY, frameW, frameH);
    ctx.fillStyle = "#E5ECE9";
    ctx.font = `800 72px ${FONT_MONO}`;
    ctx.textAlign = "center";
    ctx.fillText(operator.codename, frameX + frameW / 2, frameY + frameH / 2 + 24);
    ctx.textAlign = "left";
  }

  // Bottom vignette inside portrait
  const vig = ctx.createLinearGradient(0, frameY + frameH - 180, 0, frameY + frameH);
  vig.addColorStop(0, "rgba(8, 13, 11, 0)");
  vig.addColorStop(1, "rgba(8, 13, 11, 0.92)");
  ctx.fillStyle = vig;
  ctx.fillRect(frameX, frameY + frameH - 180, frameW, 180);

  // Operator Name & Title Overlay
  ctx.fillStyle = "#6EE7B7";
  ctx.font = `700 20px ${FONT_MONO}`;
  ctx.fillText(
    `${operator.codeNumber} · ${operator.codename}`,
    frameX + 32,
    frameY + frameH - 86
  );

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 46px ${FONT_SANS}`;
  ctx.fillText(operator.name, frameX + 32, frameY + frameH - 34);

  const badgeRight =
    operatorStar === 3 ? operator.maxStarTitle : operator.title;
  ctx.fillStyle = operatorStar === 3 ? "#FDE68A" : "#CBD7D1";
  ctx.font = `700 24px ${FONT_SANS}`;
  ctx.textAlign = "right";
  ctx.fillText(badgeRight, frameX + frameW - 32, frameY + frameH - 40);
  ctx.textAlign = "left";
  ctx.restore();

  // Star-evolved outer border for portrait
  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 20);
  ctx.save();
  ctx.strokeStyle = starBorder;
  ctx.lineWidth = operatorStar === 1 ? 3 : 5;
  if (operatorStar >= 2) {
    ctx.shadowColor = starBorder;
    ctx.shadowBlur = operatorStar === 3 ? 26 : 18;
  }
  ctx.stroke();
  ctx.restore();

  drawCornerBrackets(ctx, frameX + 12, frameY + 12, frameW - 24, frameH - 24, 24, "#6EE7B7", 3);

  // 4. Core Stats Dashboard (2x3 Grid)
  const stats = [
    {
      label: "已通关卡",
      value: `${progress.clearedLevelIds.length}/${totalLevels}`,
      sub: `完成率 ${totalLevels > 0 ? Math.round((progress.clearedLevelIds.length / totalLevels) * 100) : 0}%`,
      accent: "#6EE7B7",
    },
    {
      label: "击败 AGENT BOSS",
      value: `${bossClearedCount}/${totalBossLevels}`,
      sub: "第 5 大陆终极塔",
      accent: "#A855F7",
    },
    {
      label: "闪电狙击最高分",
      value: `${progress.blitzBestScore}`,
      sub: `累计狙击 ${progress.blitzTotalCleared} 题`,
      accent: "#F59E0B",
    },
    {
      label: "最高连击 COMBO",
      value: `x${progress.maxCombo}`,
      sub: "破甲连斩纪录",
      accent: "#F97316",
    },
    {
      label: "连续作战打卡",
      value: `${progress.streakDays} 天`,
      sub: `累计打卡 ${progress.totalCheckInDays} 天`,
      accent: "#FB923C",
    },
    {
      label: "累计 XP 经验",
      value: `${progress.xp}`,
      sub: `算力币余额 ${progress.computeCoins}`,
      accent: "#2DD4BF",
    },
  ];

  const gridX = 80;
  const gridY = 782;
  const gapX = 28;
  const gapY = 26;
  const cardW = (W - 160 - gapX) / 2;
  const cardH = 148;

  stats.forEach((stat, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = gridX + col * (cardW + gapX);
    const cy = gridY + row * (cardH + gapY);

    drawRoundedRect(ctx, cx, cy, cardW, cardH, 16);
    ctx.fillStyle = "rgba(17, 24, 22, 0.94)";
    ctx.fill();
    ctx.strokeStyle = "rgba(16, 185, 129, 0.25)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Left vertical neon accent
    ctx.fillStyle = stat.accent;
    drawRoundedRect(ctx, cx + 2, cy + 24, 6, cardH - 48, 3);
    ctx.fill();

    ctx.fillStyle = "#8EA39A";
    ctx.font = `700 20px ${FONT_SANS}`;
    ctx.fillText(stat.label, cx + 28, cy + 44);

    ctx.fillStyle = stat.accent;
    ctx.font = `800 50px ${FONT_MONO}`;
    ctx.fillText(stat.value, cx + 28, cy + 100);

    ctx.fillStyle = "#9BB0A7";
    ctx.font = `500 18px ${FONT_SANS}`;
    ctx.fillText(stat.sub, cx + 28, cy + 130);
  });

  // 5. Footer: Azhi Current Evolution Stage & Date
  const footY = 1294;
  drawRoundedRect(ctx, 80, footY, W - 160, 86, 16);
  ctx.fillStyle = "rgba(11, 18, 16, 0.95)";
  ctx.fill();
  ctx.strokeStyle = "rgba(249, 115, 22, 0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#F97316";
  ctx.font = `700 18px ${FONT_MONO}`;
  ctx.fillText(`AZHI EVOLUTION // STAGE ${azhiStage} OF 5`, 110, footY + 33);

  ctx.fillStyle = "#E5ECE9";
  ctx.font = `800 28px ${FONT_SANS}`;
  ctx.fillText(`阿智进化称号：${azhiStageTitle}`, 110, footY + 67);

  ctx.fillStyle = "#8EA39A";
  ctx.font = `600 18px ${FONT_MONO}`;
  ctx.textAlign = "right";
  ctx.fillText(getLocalDateKey(), W - 110, footY + 52);
  ctx.textAlign = "left";

  return canvas.toDataURL("image/png");
}
