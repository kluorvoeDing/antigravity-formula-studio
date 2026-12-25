export const paperId = "dashboard.color.paper";
export const inks = [
  ["blush", "玫瑰霧紫", ["#E56882","#9894B8","#C5A496","#F09082","#BD96B5","#788AA8"]],
  ["denim", "靛藍櫻粉", ["#1F3B73","#E487A2","#5C7FB8","#8AA6CE","#D4C2D2","#EFA5B4"]],
  ["mint", "薄荷杏黃", ["#519D91","#758EB6","#E9AA54","#A6CCAD","#7DBACB","#AD9DBF"]],
  ["graphite", "石墨灰階", ["#313441","#777987","#A4A4AA","#535563","#B6B6BB","#6B6E73"]],
].map(([id,name,hexes]) => ({
  id, name,
  colors: hexes.map((hex,i)=>({ hex, name: ["主色","對照","輔色","第四組","第五組","第六組"][i], share: [25,20,16,14,13,12][i] })),
  tokens: { bg:"#FFFFFF",surface:"#FFFFFF",fg:"#303039",muted:"#60616D",accent:hexes[0] },
}));

export function figureColors(recipe) {
  const choice = recipe.picks.color?.includes(paperId) && inks.find(p => recipe.colorPalette === paperId + ":" + p.id);
  return (choice || inks[0]).colors.map(c => c.hex);
}
