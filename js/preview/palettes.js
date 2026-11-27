// 每個「色彩策略」模組底下的具體建議配色組合（共 10 組策略 × 4 組具體色票 = 40 組）。

export const COLOR_PALETTES = {
  "web.color.mono-accent": [
    {
      id: "cobalt-ink",
      name: "極簡白 × 鈷藍",
      colors: [{ hex: "#FFFFFF", name: "背景", share: 60 }, { hex: "#E5E7EB", name: "邊框", share: 12 }, { hex: "#171717", name: "文字", share: 20 }, { hex: "#2563EB", name: "強調", share: 8 }],
      tokens: { bg: "#FFFFFF", surface: "#F6F7F9", fg: "#171717", muted: "#52525B", accent: "#2563EB" },
    },
    {
      id: "emerald-paper",
      name: "紙灰 × 翡翠綠",
      colors: [{ hex: "#FAFAFA", name: "背景", share: 60 }, { hex: "#E4E4E7", name: "邊框", share: 12 }, { hex: "#18181B", name: "文字", share: 20 }, { hex: "#059669", name: "強調", share: 8 }],
      tokens: { bg: "#FAFAFA", surface: "#F4F4F5", fg: "#18181B", muted: "#52525B", accent: "#059669" },
    },
    {
      id: "vermilion-swiss",
      name: "瑞士灰 × 朱砂紅",
      colors: [{ hex: "#F7F7F5", name: "背景", share: 60 }, { hex: "#D4D4D0", name: "邊框", share: 12 }, { hex: "#111111", name: "文字", share: 20 }, { hex: "#DC2626", name: "強調", share: 8 }],
      tokens: { bg: "#F7F7F5", surface: "#FFFFFF", fg: "#111111", muted: "#57534E", accent: "#DC2626" },
    },
    {
      id: "amber-charcoal",
      name: "深炭灰 × 琥珀金",
      colors: [{ hex: "#141417", name: "背景", share: 60 }, { hex: "#2A2A30", name: "表面", share: 15 }, { hex: "#F4F4F5", name: "文字", share: 17 }, { hex: "#F59E0B", name: "強調", share: 8 }],
      tokens: { bg: "#141417", surface: "#1F1F25", fg: "#F4F4F5", muted: "#A1A1AA", accent: "#F59E0B" },
    },
  ],
  "web.color.duotone": [
    {
      id: "coral-navy",
      name: "珊瑚橘 × 午夜藍",
      colors: [{ hex: "#FF7A59", name: "主色一", share: 50 }, { hex: "#12305C", name: "主色二", share: 40 }, { hex: "#FFFFFF", name: "留白", share: 10 }],
      tokens: { bg: "#FFF6F3", surface: "#FFFFFF", fg: "#12305C", muted: "#475569", accent: "#E14B28" },
    },
    {
      id: "cobalt-lemon",
      name: "鈷藍 × 檸檬黃",
      colors: [{ hex: "#1D4ED8", name: "主色一", share: 50 }, { hex: "#FEF08A", name: "主色二", share: 40 }, { hex: "#0F172A", name: "深墨字", share: 10 }],
      tokens: { bg: "#FEF9C3", surface: "#FFFFFF", fg: "#1E3A8A", muted: "#334155", accent: "#1D4ED8" },
    },
    {
      id: "emerald-cream",
      name: "翡翠綠 × 奶油白",
      colors: [{ hex: "#047857", name: "主色一", share: 50 }, { hex: "#FEFCE8", name: "主色二", share: 40 }, { hex: "#064E3B", name: "深綠字", share: 10 }],
      tokens: { bg: "#FEFCE8", surface: "#FFFFFF", fg: "#064E3B", muted: "#3F6212", accent: "#047857" },
    },
    {
      id: "crimson-ink",
      name: "朱紅 × 墨炭黑",
      colors: [{ hex: "#DC2626", name: "主色一", share: 45 }, { hex: "#18181B", name: "主色二", share: 45 }, { hex: "#FAFAFA", name: "淺底", share: 10 }],
      tokens: { bg: "#FFF5F5", surface: "#FFFFFF", fg: "#18181B", muted: "#52525B", accent: "#DC2626" },
    },
  ],
  "web.color.black-and-white": [
    {
      id: "newsprint",
      name: "純白報紙 × 純黑",
      colors: [{ hex: "#FFFFFF", name: "白", share: 60 }, { hex: "#000000", name: "黑", share: 30 }, { hex: "#6B6B6B", name: "中灰", share: 10 }],
      tokens: { bg: "#FFFFFF", surface: "#F5F5F5", fg: "#000000", muted: "#525252", accent: "#000000" },
    },
    {
      id: "ivory-ink",
      name: "柔白紙張 × 濃墨",
      colors: [{ hex: "#F7F6F2", name: "象牙白", share: 60 }, { hex: "#1A1A1A", name: "濃墨", share: 30 }, { hex: "#737373", name: "石板灰", share: 10 }],
      tokens: { bg: "#F7F6F2", surface: "#FFFFFF", fg: "#1A1A1A", muted: "#666666", accent: "#1A1A1A" },
    },
    {
      id: "obsidian-bw",
      name: "黑曜底 × 亮灰字",
      colors: [{ hex: "#0A0A0A", name: "曜石黑", share: 60 }, { hex: "#F5F5F5", name: "白文字", share: 30 }, { hex: "#A3A3A3", name: "銀灰", share: 10 }],
      tokens: { bg: "#0A0A0A", surface: "#171717", fg: "#F5F5F5", muted: "#A3A3A3", accent: "#FFFFFF" },
    },
    {
      id: "graphite-duo",
      name: "極淺銀灰 × 石墨黑",
      colors: [{ hex: "#EDEDEB", name: "銀灰", share: 55 }, { hex: "#1F2023", name: "石墨黑", share: 35 }, { hex: "#5C5E63", name: "次文字", share: 10 }],
      tokens: { bg: "#EDEDEB", surface: "#FFFFFF", fg: "#1F2023", muted: "#5C5E63", accent: "#1F2023" },
    },
  ],
  "web.color.analogous": [
    {
      id: "ocean-teal",
      name: "晴海藍綠（藍／青綠）",
      colors: [{ hex: "#F4F8F8", name: "中性底", share: 40 }, { hex: "#1D4E89", name: "海藍", share: 25 }, { hex: "#1F8A9E", name: "藍綠", share: 20 }, { hex: "#2A9D7F", name: "青綠", share: 15 }],
      tokens: { bg: "#F4F8F8", surface: "#FFFFFF", fg: "#0F2942", muted: "#3D5A73", accent: "#1D4E89" },
    },
    {
      id: "amber-sunset",
      name: "暖陽琥珀（紅／橘／金）",
      colors: [{ hex: "#FFFDF7", name: "暖米底", share: 40 }, { hex: "#B45309", name: "焦糖棕", share: 25 }, { hex: "#D97706", name: "琥珀橘", share: 20 }, { hex: "#DC2626", name: "暖紅", share: 15 }],
      tokens: { bg: "#FFFDF7", surface: "#FFFFFF", fg: "#451A03", muted: "#78350F", accent: "#B45309" },
    },
    {
      id: "forest-moss",
      name: "森林苔蘚（深綠／葉綠）",
      colors: [{ hex: "#F5F7F2", name: "霧綠底", share: 40 }, { hex: "#14532D", name: "松針綠", share: 25 }, { hex: "#15803D", name: "森林綠", share: 20 }, { hex: "#4D7C0F", name: "苔蘚黃綠", share: 15 }],
      tokens: { bg: "#F5F7F2", surface: "#FFFFFF", fg: "#143620", muted: "#3F6212", accent: "#15803D" },
    },
    {
      id: "twilight-indigo",
      name: "暮光靛紫（藍／靛／紫）",
      colors: [{ hex: "#F6F7FB", name: "冷白底", share: 40 }, { hex: "#312E81", name: "深靛", share: 25 }, { hex: "#4F46E5", name: "亮靛藍", share: 20 }, { hex: "#0284C7", name: "天青藍", share: 15 }],
      tokens: { bg: "#F6F7FB", surface: "#FFFFFF", fg: "#1E1B4B", muted: "#4338CA", accent: "#4F46E5" },
    },
  ],
  "web.color.sixty-thirty-ten": [
    {
      id: "sand-slate-rust",
      name: "燕麥 × 石板藍 × 鐵鏽紅",
      colors: [{ hex: "#F7F3EC", name: "主調 60%", share: 60 }, { hex: "#2F4858", name: "輔助 30%", share: 30 }, { hex: "#C2410C", name: "點綴 10%", share: 10 }],
      tokens: { bg: "#F7F3EC", surface: "#FFFFFF", fg: "#1E2F3A", muted: "#4A606E", accent: "#C2410C" },
    },
    {
      id: "chalk-forest-lime",
      name: "石膏白 × 深松綠 × 萊姆綠",
      colors: [{ hex: "#F4F5F2", name: "主調 60%", share: 60 }, { hex: "#1B3B2B", name: "輔助 30%", share: 30 }, { hex: "#65A30D", name: "點綴 10%", share: 10 }],
      tokens: { bg: "#F4F5F2", surface: "#FFFFFF", fg: "#1B3B2B", muted: "#4D5F54", accent: "#4D7C0F" },
    },
    {
      id: "slate-dark-cyan",
      name: "夜幕灰 × 石墨卡片 × 冰青",
      colors: [{ hex: "#0F172A", name: "主調 60%", share: 60 }, { hex: "#1E293B", name: "輔助 30%", share: 30 }, { hex: "#38BDF8", name: "點綴 10%", share: 10 }],
      tokens: { bg: "#0F172A", surface: "#1E293B", fg: "#F8FAFC", muted: "#94A3B8", accent: "#38BDF8" },
    },
    {
      id: "cream-plum-gold",
      name: "奶油紙 × 濃梅紫 × 銅金",
      colors: [{ hex: "#FAF7F2", name: "主調 60%", share: 60 }, { hex: "#3B1D3E", name: "輔助 30%", share: 30 }, { hex: "#B45309", name: "點綴 10%", share: 10 }],
      tokens: { bg: "#FAF7F2", surface: "#FFFFFF", fg: "#2E1530", muted: "#6B4E6E", accent: "#B45309" },
    },
  ],
  "web.color.pastel": [
    {
      id: "macaron-mix",
      name: "淡粉 × 粉藍 × 薄荷（深墨字）",
      colors: [{ hex: "#F9D5E5", name: "淡粉", share: 28 }, { hex: "#CDE4F7", name: "淡藍", share: 28 }, { hex: "#D4F0DC", name: "淡綠", share: 24 }, { hex: "#2D2A32", name: "深墨字", share: 20 }],
      tokens: { bg: "#FFF5F9", surface: "#FFFFFF", fg: "#2D2A32", muted: "#5B5468", accent: "#9D174D" },
    },
    {
      id: "butter-sky",
      name: "奶油黃 × 晴空藍（深靛字）",
      colors: [{ hex: "#FEF3C7", name: "奶油黃", share: 40 }, { hex: "#DBEAFE", name: "晴空藍", share: 40 }, { hex: "#1E293B", name: "深靛字", share: 20 }],
      tokens: { bg: "#FEF9E7", surface: "#FFFFFF", fg: "#1E293B", muted: "#475569", accent: "#1D4ED8" },
    },
    {
      id: "lavender-mint",
      name: "薰衣草紫 × 薄荷綠",
      colors: [{ hex: "#EDE9FE", name: "淡薰衣草", share: 40 }, { hex: "#D1FAE5", name: "淡薄荷", share: 40 }, { hex: "#312E81", name: "深紫字", share: 20 }],
      tokens: { bg: "#F5F3FF", surface: "#FFFFFF", fg: "#2E1065", muted: "#5B21B6", accent: "#6D28D9" },
    },
    {
      id: "peach-sage",
      name: "蜜桃粉 × 鼠尾草綠",
      colors: [{ hex: "#FFE4D6", name: "蜜桃粉", share: 40 }, { hex: "#DCE7DD", name: "鼠尾草", share: 40 }, { hex: "#3B2820", name: "深可可", share: 20 }],
      tokens: { bg: "#FFF7F2", surface: "#FFFFFF", fg: "#3B2820", muted: "#6B5248", accent: "#C2410C" },
    },
  ],
  "web.color.earth-tones": [
    {
      id: "terracotta-olive",
      name: "陶土橘 × 橄欖綠 × 米白",
      colors: [{ hex: "#F3ECE0", name: "米白", share: 45 }, { hex: "#B5603C", name: "陶土", share: 15 }, { hex: "#6B7A3A", name: "橄欖綠", share: 15 }, { hex: "#3B2A20", name: "深棕", share: 25 }],
      tokens: { bg: "#F3ECE0", surface: "#FAF6EE", fg: "#3B2A20", muted: "#6E5A4C", accent: "#B5603C" },
    },
    {
      id: "matcha-walnut",
      name: "抹茶綠 × 胡桃木 × 宣紙白",
      colors: [{ hex: "#F4F1EA", name: "宣紙", share: 45 }, { hex: "#4A6B4A", name: "抹茶", share: 20 }, { hex: "#7C5836", name: "胡桃木", share: 15 }, { hex: "#28221D", name: "濃炭", share: 20 }],
      tokens: { bg: "#F4F1EA", surface: "#FCFBF8", fg: "#28221D", muted: "#5F564D", accent: "#4A6B4A" },
    },
    {
      id: "desert-ochre",
      name: "赭石黃 × 咖啡棕 × 淺沙",
      colors: [{ hex: "#EFE6D8", name: "淺沙", share: 45 }, { hex: "#C2822E", name: "赭石", share: 20 }, { hex: "#5C4033", name: "咖啡棕", share: 35 }],
      tokens: { bg: "#EFE6D8", surface: "#FBF8F1", fg: "#3A261B", muted: "#6B5142", accent: "#9A5B13" },
    },
    {
      id: "clay-espresso",
      name: "濃義式咖啡 × 焦糖暖杏",
      colors: [{ hex: "#231B16", name: "濃縮黑", share: 45 }, { hex: "#332720", name: "木紋表面", share: 25 }, { hex: "#F5ECE2", name: "暖杏字", share: 20 }, { hex: "#D97742", name: "焦糖", share: 10 }],
      tokens: { bg: "#231B16", surface: "#332720", fg: "#F5ECE2", muted: "#C9B8A8", accent: "#E08B55" },
    },
  ],
  "web.color.vibrant-multicolor": [
    {
      id: "primary-bauhaus",
      name: "三原色拼貼（紅／黃／藍）",
      colors: [{ hex: "#FFFFFF", name: "純白", share: 64 }, { hex: "#E1261C", name: "紅", share: 12 }, { hex: "#F6C200", name: "黃", share: 12 }, { hex: "#1D4ED8", name: "藍", share: 12 }],
      tokens: { bg: "#FAF8F2", surface: "#FFFFFF", fg: "#111111", muted: "#444444", accent: "#E1261C" },
    },
    {
      id: "pop-arcade",
      name: "高飽和潮流四色（桃／青／黃／紫）",
      colors: [{ hex: "#FFFDF5", name: "背景", share: 60 }, { hex: "#FF3B7F", name: "桃紅", share: 12 }, { hex: "#00B4D8", name: "亮青", share: 10 }, { hex: "#FFB703", name: "太陽黃", share: 9 }, { hex: "#7209B7", name: "亮紫", share: 9 }],
      tokens: { bg: "#FFFDF5", surface: "#FFFFFF", fg: "#18181B", muted: "#52525B", accent: "#E11D63" },
    },
    {
      id: "summer-festival",
      name: "夏日祭典（橘／翠綠／寶藍）",
      colors: [{ hex: "#FFFFFF", name: "白底", share: 60 }, { hex: "#F97316", name: "亮橘", share: 14 }, { hex: "#10B981", name: "翠綠", share: 13 }, { hex: "#2563EB", name: "寶藍", share: 13 }],
      tokens: { bg: "#FFFFFF", surface: "#F8FAFC", fg: "#0F172A", muted: "#475569", accent: "#EA580C" },
    },
    {
      id: "sticker-dark",
      name: "暗夜霓虹貼紙（黃／粉／綠／青）",
      colors: [{ hex: "#11131A", name: "夜黑", share: 60 }, { hex: "#FACC15", name: "電黃", share: 10 }, { hex: "#FB7185", name: "珊瑚粉", share: 10 }, { hex: "#34D399", name: "螢光綠", share: 10 }, { hex: "#38BDF8", name: "電青", share: 10 }],
      tokens: { bg: "#11131A", surface: "#1B1F2B", fg: "#F8FAFC", muted: "#94A3B8", accent: "#FACC15" },
    },
  ],
  "web.color.tinted-neutrals": [
    {
      id: "warm-stone",
      name: "暖米石調（偏暖微色相灰階）",
      colors: [{ hex: "#F7F6F3", name: "背景", share: 40 }, { hex: "#ECEBE6", name: "表面", share: 20 }, { hex: "#D6D3CB", name: "邊框", share: 10 }, { hex: "#6F6A5F", name: "次文字", share: 12 }, { hex: "#24221D", name: "主文字", share: 18 }],
      tokens: { bg: "#F7F6F3", surface: "#FFFFFF", fg: "#24221D", muted: "#6F6A5F", accent: "#B45309" },
    },
    {
      id: "cool-nordic",
      name: "冷杉石板（偏青藍灰階）",
      colors: [{ hex: "#F4F6F9", name: "背景", share: 40 }, { hex: "#E8EDF3", name: "表面", share: 20 }, { hex: "#CBD5E1", name: "邊框", share: 10 }, { hex: "#475569", name: "次文字", share: 12 }, { hex: "#0F172A", name: "主文字", share: 18 }],
      tokens: { bg: "#F4F6F9", surface: "#FFFFFF", fg: "#0F172A", muted: "#475569", accent: "#0284C7" },
    },
    {
      id: "sage-neutral",
      name: "薄霧灰綠（偏鼠尾草灰階）",
      colors: [{ hex: "#F4F6F4", name: "背景", share: 40 }, { hex: "#E5EAE5", name: "表面", share: 20 }, { hex: "#C8D3C8", name: "邊框", share: 10 }, { hex: "#506050", name: "次文字", share: 12 }, { hex: "#1B261B", name: "主文字", share: 18 }],
      tokens: { bg: "#F4F6F4", surface: "#FFFFFF", fg: "#1B261B", muted: "#506050", accent: "#15803D" },
    },
    {
      id: "zinc-midnight",
      name: "深夜藍灰（暗色冷調灰階）",
      colors: [{ hex: "#0F131A", name: "背景", share: 45 }, { hex: "#171C26", name: "表面", share: 25 }, { hex: "#8B95A8", name: "次文字", share: 12 }, { hex: "#E6ECF5", name: "主文字", share: 18 }],
      tokens: { bg: "#0F131A", surface: "#171C26", fg: "#E6ECF5", muted: "#8B95A8", accent: "#60A5FA" },
    },
  ],
  "web.color.brand-led": [
    {
      id: "fintech-blue",
      name: "科技深藍階（主藍 #1F5AE0）",
      colors: [{ hex: "#FFFFFF", name: "白底", share: 30 }, { hex: "#E8EFFD", name: "最淺階", share: 20 }, { hex: "#1F5AE0", name: "品牌藍", share: 30 }, { hex: "#0E2F7A", name: "深階", share: 20 }],
      tokens: { bg: "#F8FAFF", surface: "#FFFFFF", fg: "#0E2F7A", muted: "#475569", accent: "#1F5AE0" },
    },
    {
      id: "ruby-craft",
      name: "工藝緋紅階（主紅 #C81E3A）",
      colors: [{ hex: "#FFF8F9", name: "粉白底", share: 30 }, { hex: "#FDE8EC", name: "最淺階", share: 20 }, { hex: "#C81E3A", name: "緋紅", share: 30 }, { hex: "#6B0F20", name: "深酒紅", share: 20 }],
      tokens: { bg: "#FFF8F9", surface: "#FFFFFF", fg: "#4A0A16", muted: "#7F3B47", accent: "#C81E3A" },
    },
    {
      id: "pine-growth",
      name: "永續松綠階（主綠 #0F766E）",
      colors: [{ hex: "#F4FBF9", name: "薄霧底", share: 30 }, { hex: "#CCFBF1", name: "最淺階", share: 20 }, { hex: "#0F766E", name: "深青綠", share: 30 }, { hex: "#134E4A", name: "墨綠", share: 20 }],
      tokens: { bg: "#F4FBF9", surface: "#FFFFFF", fg: "#134E4A", muted: "#3E6B66", accent: "#0F766E" },
    },
    {
      id: "indigo-saas",
      name: "精密靛紫階（主靛 #4338CA）",
      colors: [{ hex: "#F8F8FF", name: "極淺底", share: 30 }, { hex: "#E0E7FF", name: "最淺階", share: 20 }, { hex: "#4338CA", name: "品牌靛", share: 30 }, { hex: "#1E1B4B", name: "深靛墨", share: 20 }],
      tokens: { bg: "#F8F8FF", surface: "#FFFFFF", fg: "#1E1B4B", muted: "#4C4980", accent: "#4338CA" },
    },
  ],
  "web.color.high-contrast": [
    {
      id: "hc-white-cobalt",
      name: "純白黑字 × 皇家藍",
      colors: [{ hex: "#FFFFFF", name: "白底", share: 55 }, { hex: "#000000", name: "黑字框", share: 30 }, { hex: "#0033CC", name: "高對比藍", share: 15 }],
      tokens: { bg: "#FFFFFF", surface: "#FFFFFF", fg: "#000000", muted: "#1F2937", accent: "#0033CC" },
    },
    {
      id: "hc-black-yellow",
      name: "純黑亮白 × 警示黃",
      colors: [{ hex: "#000000", name: "黑底", share: 55 }, { hex: "#FFFFFF", name: "白字框", share: 30 }, { hex: "#FFE600", name: "警示黃", share: 15 }],
      tokens: { bg: "#000000", surface: "#0D0D0D", fg: "#FFFFFF", muted: "#E5E7EB", accent: "#FFE600" },
    },
    {
      id: "hc-black-cyan",
      name: "純黑亮白 × 螢光青",
      colors: [{ hex: "#000000", name: "黑底", share: 55 }, { hex: "#FFFFFF", name: "白字框", share: 30 }, { hex: "#00F0FF", name: "螢光青", share: 15 }],
      tokens: { bg: "#000000", surface: "#0D0D0D", fg: "#FFFFFF", muted: "#E5E7EB", accent: "#00F0FF" },
    },
    {
      id: "hc-cream-crimson",
      name: "柔白濃墨 × 深緋紅",
      colors: [{ hex: "#FFFDF5", name: "柔白底", share: 55 }, { hex: "#0A0A0A", name: "濃墨框", share: 30 }, { hex: "#B91C1C", name: "深緋紅", share: 15 }],
      tokens: { bg: "#FFFDF5", surface: "#FFFFFF", fg: "#0A0A0A", muted: "#262626", accent: "#B91C1C" },
    },
  ],
};

export function getPalettes(moduleId) {
  return COLOR_PALETTES[moduleId] ?? null;
}

export function findPalette(moduleId, paletteId) {
  return COLOR_PALETTES[moduleId]?.find((p) => p.id === paletteId) ?? null;
}

/** 解析 "web.color.analogous:amber-sunset" 為具體配色；不合法則回傳 null。 */
export function parseColorPalette(value) {
  if (typeof value !== "string" || !value.includes(":")) return null;
  const idx = value.lastIndexOf(":");
  const moduleId = value.slice(0, idx);
  const paletteId = value.slice(idx + 1);
  const palette = findPalette(moduleId, paletteId);
  return palette ? { moduleId, paletteId, palette } : null;
}
