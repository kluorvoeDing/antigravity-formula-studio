import { analyticalPlot } from "./analytical-plots.js";
import { renderPlate } from "./plates.js";
import { svg } from "../ui/dom.js";

// 離線 HTML 也會序列化這個函式。僅依賴共用 svg() 和傳入的案例編號。
export function researchPlot(type, alternate = false, rows = null, palette = ["#E56882","#9894B8","#C5A496","#F09082"]) {
  const [blue,teal,amber] = palette;
  const ink = "#474650", grid = "#ECEBF0";
  const nodes = [];
  const row = (...cells) => rows?.push(cells.map(v => typeof v === "number" ? Number(v.toFixed(4)) : v));
  const add = (tag, props, ...children) => nodes.push(svg(tag, props, children));
  const text = (x, y, value, fill = ink, anchor = "middle", size = 13) =>
    add("text", { x, y, fill, "text-anchor": anchor, "font-size": size, "font-weight": 400 }, String(value));
  const line = (x1, y1, x2, y2, stroke = grid, width = 1, dash = "") =>
    add("line", { x1, y1, x2, y2, stroke, "stroke-width": width, "stroke-dasharray": dash });
  const path = (points, stroke, fill = "none", width = 1.8, opacity = 1) =>
    add("polyline", { points: points.map(p => p.join(",")).join(" "), stroke, fill, "stroke-width": width, "stroke-linejoin": "round", opacity });
  const dot = (cx, cy, fill, r = 3.6) =>
    add("circle", { cx, cy, fill, r, stroke: "white", "stroke-width": 1 });
  const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const alt = alternate;
  const pct = [0, 25, 50, 75, 100];
  let X, Y, label;
  const axes = (xLabel, yLabel, xs, ys, note, xNames, yNames) => {
    label = yLabel + " / " + xLabel + " · " + note;
    X = x => 52 + 358 * (x - xs[0]) / (xs.at(-1) - xs[0]);
    Y = y => 210 - 168 * (y - ys[0]) / (ys.at(-1) - ys[0]);
    line(52,42,52,210,ink,0.8); line(52,210,410,210,ink,0.8);
    text(16, 22, yLabel, ink, "start", 14);
    text(424, 22, note, teal, "end");
    text(230, 255, xLabel, ink, "middle", 14);
    xs.forEach((x, i) => {
      line(X(x), 210, X(x), 214, ink, 0.7);
      text(X(x), 230, xNames?.[i] ?? x);
    });
    ys.forEach((y, i) => {
      line(48, Y(y), 52, Y(y),ink,0.7);
      if (Y(y)<210) line(52, Y(y), 410, Y(y),grid,0.65);
      text(43, Y(y) + 4, yNames?.[i] ?? y, ink, "end");
    });
  };
  const ref = (y, color = amber) => line(52, Y(y), 410, Y(y), color, 1.6, "5 4");
  const vertical = x => line(X(x), 42, X(x), 210, amber, 1.6, "5 4");
  switch (type) {
    case "raincloud": {
      axes("厚度 (μm)", "批次", [35,40,45,50,55,60,65], [0,1,2,3,4], "n = 20 / 批 · h = 1.5 μm", null, ["","B","","A",""]);
      const a = [43,45,46,47,47,48,48,49,49,50,50,51,51,52,52,53,54,54,55,57];
      const b = alt ? [41,42,43,43,44,44,45,45,46,47,53,54,55,55,56,56,57,57,58,59] : [46,47,47,48,48,49,49,49,50,50,50,50,51,51,51,52,52,53,53,54];
      row("批次","試片","厚度 (μm)");
      [a,b].forEach((data, i) => {
        data.forEach((v,j) => row(i?"B":"A", j+1, v));
        const y = Y(i ? 1 : 3), c = i ? teal : blue;
        const cloud = seq(151, j => {
          const x = 35+j/5;
          return [X(x), y-6-data.reduce((s,v) => s+Math.exp(-0.5*((v-x)/1.5)**2), 0)*3.4];
        });
        path([...cloud, [410,y-6], [52,y-6]], c, c, 1, 0.19);
        path(cloud, c, "none", 2);
        const mid = j => X((data[j-1]+data[j])/2);
        line(X(data[0]),y+4,X(data.at(-1)),y+4,c,1.6);
        add("rect", { x:mid(5), y:y-2, width:mid(15)-mid(5), height:12, fill:c });
        line(mid(10),y-2,mid(10),y+10,"white",2);
        data.forEach((v,j) => dot(X(v),y+18+(j%4)*6,c,3.5));
      });
      break;
    }
    case "ecdf": {
      const data = alt ? [26,33,41,48,60,65,73,77,89,96] : [15,22,25,31,36,39,50,60,72,85];
      axes("延遲 (ms)", "累積比例 (%)", [0,20,40,60,80,100], pct, "n = 10 · ≤ 60 ms");
      row("排序","延遲 (ms)","累積比例 (%)");
      data.forEach((v,i)=>row(i+1,v,(i+1)*10));
      const steps = [[52,210]];
      data.forEach((v,i) => steps.push([X(v),Y(i*10)], [X(v),Y((i+1)*10)]));
      vertical(60);
      path([...steps,[410,42],[410,210]],"none",blue,0,0.08);
      path([...steps,[410,42]],blue);
      const rate = data.filter(v => v<=60).length*10;
      dot(X(60),Y(rate),amber,6);
      text(X(60)+10,Y(rate)-9,rate+"%",amber,"start",15);
      break;
    }
    case "qq-normal": {
      axes("常態理論分位數", "標準化誤差", [-2,-1,0,1,2], [-3,-2,-1,0,1,2,3], "n = 21 · y = x");
      line(52,Y(-2),410,Y(2),amber,1.8,"6 4");
      // 標準常態分位數 Φ⁻¹((i−0.5)/21)，取三位小數。
      row("常態分位數","標準化誤差");
      const q = [0.12,0.241,0.366,0.497,0.637,0.792,0.967,1.18,1.465,1.981];
      [...q.slice().reverse().map(v=>-v),0,...q].forEach(x => {
        const error = x+0.05*Math.sin(x*9)+(alt ? 0.12*x**3 : 0);
        row(x,error);
        dot(X(x),Y(error),Math.abs(x)>1.4?teal:blue);
      });
      break;
    }
    case "paired": {
      axes("老化試驗", "內阻 (mΩ)", [0,1,2,3], [10,15,20,25,30], "6 對 · 同一 ID 連線", ["","前測","後測",""]);
      row("ID","前 (mΩ)","後 (mΩ)","差值");
      [12,14,16,18,20,22].forEach((v,i) => {
        const w = (alt ? [18,12,21,24,16,29] : [15,19,21,22,26,29])[i];
        row("C"+(i+1),v,w,w-v);
        const c = w<v ? amber : blue;
        line(X(1),Y(v),X(2),Y(w),c,2.3,w<v?"5 3":"");
        dot(X(1),Y(v),c,5); dot(X(2),Y(w),c,5);
        text(X(1)-12,Y(v)+4,"C"+(i+1),ink,"end",12);
      });
      break;
    }
    case "forest": {
      axes("新 − 舊 (MPa)", "實驗室", [-4,-2,0,2,4,6], [0,1,2,3,4,5,6], "平均差 · 95% CI", null, ["","E","D","C","B","A",""]);
      vertical(0);
      row("實驗室","平均差 (MPa)","下界","上界");
      [[2,alt?3:1],[-1.2,1.1],[0.6,1.4],[2.6,1.8],[-0.4,2.3]].forEach(([m,h],i)=>{
        row("ABCDE"[i],m,m-h,m+h);
        const y = Y(5-i), c = i ? ink : teal;
        line(X(m-h),y,X(m+h),y,c,2);
        for (const v of [m-h,m+h]) line(X(v),y-5,X(v),y+5,c,1.8);
        add("rect",{x:X(m)-5,y:y-5,width:10,height:10,fill:c});
      });
      break;
    }
    case "bland-altman": {
      axes("兩儀器平均 (°C)", "A − B (°C)", [20,40,60,80,100], [-2,-1,0,1,2,3], "n = 20 · 偏差 ± 1.96 SD");
      const d = [-0.4,0.2,-0.7,0.5,0.1,-0.1,0.3,0.6,-0.2,-0.3];
      const diff = [...d,...d.map(v=>-v)].map((v,i)=>0.5+v+(alt?(i-9.5)*0.16:0));
      const mean = diff.reduce((s,v)=>s+v,0)/diff.length;
      const limit = 1.96*Math.sqrt(diff.reduce((s,v)=>s+(v-mean)**2,0)/(diff.length-1));
      ref(mean+limit); ref(mean-limit);
      line(52,Y(mean),410,Y(mean),teal,2);
      row("A (°C)","B (°C)","平均","A − B");
      diff.forEach((v,i)=>{
        const avg = 22+4*i;
        row(avg+v/2,avg-v/2,avg,v);
        dot(X(avg),Y(v),blue);
      });
      break;
    }
    case "residual": {
      axes("擬合強度 (MPa)", "殘差 (MPa)", [20,40,60,80,100], [-4,-2,0,2,4], "n = 48 · 實測 − 擬合");
      ref(0);
      row("擬合 (MPa)","實測 (MPa)","殘差");
      seq(24, i => {
        const x = 22+3.2*i;
        const r = (0.2+0.8*Math.abs(Math.cos(i*2.1)))*(alt?0.25+i*0.15:1);
        row(x,x+r,r); row(x,x-r,-r);
        dot(X(x),Y(r),blue,4); dot(X(x),Y(-r),teal,4);
      });
      break;
    }
    case "interaction": {
      axes("固化溫度 (°C)", "平均強度 (MPa)", [40,50,60,70,80], [20,30,40,50,60], "A 實線 · B 虛線");
      row("配方","溫度 (°C)","平均強度 (MPa)");
      [[25,34,45],alt?[35,31,25]:[35,44,55]].forEach((values,i)=>{
        const c = i?teal:blue;
        values.forEach((v,j)=>{
          row(i?"B":"A",40+j*20,v);
          if(j) line(X(20+j*20),Y(values[j-1]),X(40+j*20),Y(v),c,3,i?"7 4":"");
          dot(X(40+j*20),Y(v),c,6);
        });
      });
      break;
    }
    case "contour": {
      axes("溫度 (°C)", "時間 (min)", [40,50,60,70,80], [10,15,20,25,30], "良率 (%) · ○ 實驗點");
      const t = alt?70:60, m = alt?24:20;
      const x = X(t), y = Y(m);
      row("溫度 (°C)","時間 (min)","預測良率 (%)");
      for (const a of [42,60,78]) for (const b of [12,20,28]) {
        row(a,b,100-5*(((a-t)/10)**2+((b-m)/5)**2));
      }
      // 二次曲面 100 − 5[(ΔT/10)² + (Δt/5)²] 的等值橢圓。
      const bands = [75,80,85,90,95].map((z,i)=>{
        const k = Math.sqrt((100-z)/5);
        return svg("ellipse",{cx:x,cy:y,rx:k*(X(50)-X(40)),ry:k*(Y(10)-Y(15)),
          fill:teal,"fill-opacity":0.15+i*0.12,stroke:"white","stroke-width":0.85});
      });
      add("svg",{x:52,y:42,width:358,height:168,viewBox:"52 42 358 168",overflow:"hidden"},bands);
      [75,80,85,90,95].forEach(z=>{
        const k = Math.sqrt((100-z)/5);
        const a = (z-75)*0.059 + 0.72;
        text(x-Math.cos(a)*(k-0.125)*89.5,y+(alt?1:-1)*Math.sin(a)*(k-0.125)*42+4,z,ink,"middle",10);
      });
      line(x-6,y,x+6,y,ink,2);
      line(x,y-6,x,y+6,ink,2);
      for(const a of [42,60,78]) for(const b of [12,20,28]) add("circle",{cx:X(a),cy:Y(b),r:5,fill:"none",stroke:"#8199ae","stroke-width":1.5});
      break;
    }
    case "kaplan-meier": {
      axes("追蹤時間 (h)", "存活率 (%)", [0,20,40,60,80,100], pct, "n = 8 · + 右設限");
      row("時間 (h)","在險數","失效","設限","存活率 (%)");
      let n=8, s=100;
      const steps=[[52,Y(s)]], marks=[];
      for(const [t,lost] of [[20,0],[30,alt?3:0],[40,0],[60,0],[75,1],[90,0],[100,alt?0:3]]) {
        if ((!alt && t===30) || (alt && t===100)) continue;
        steps.push([X(t),Y(s)]);
        if(lost) marks.push([X(t),Y(s),lost]);
        else { s *= (n-1)/n; steps.push([X(t),Y(s)]); }
        row(t,n,lost?0:1,lost,s);
        n -= lost || 1;
      }
      path(steps,blue);
      for(const [x,y,num] of marks) {
        line(x-6,y,x+6,y,amber,3); line(x,y-6,x,y+6,amber,3);
        text(x-4,y+20,"×"+num,amber);
      }
      break;
    }
    case "weibull-cdf": {
      const beta=alt?3:0.7;
      axes("時間 (h)", "累積失效 (%)", [0,50,100,150,200], pct, "η = 100 h · β = "+beta);
      const f=t=>100*(1-Math.exp(-((t/100)**beta)));
      row("時間 (h)","形狀 β","尺度 η (h)","失效 (%)");
      for(let t=0;t<=200;t+=10) row(t,beta,100,f(t));
      vertical(100); ref(f(100));
      path(seq(201,t=>[X(t),Y(f(t))]),blue);
      dot(X(100),Y(f(100)),amber,5);
      text(X(100)+8,Y(f(100))+18,"63.2%",amber,"start");
      break;
    }
    case "roc": {
      axes("誤報率 FPR", "檢出率 TPR", [0,0.25,0.5,0.75,1], [0,0.25,0.5,0.75,1], "正類 10 · 負類 10");
      line(52,210,410,42,amber,1.6,"5 4");
      const ranks=alt?"11011010101010101000":"11111011100100100000";
      const points=[[52,210]];
      row("分數排名","實際正類","FPR","TPR");
      let fp=0,tp=0,best=0;
      for(const v of ranks) {
        if(v==="1") tp++; else fp++;
        row(fp+tp,Number(v),fp/10,tp/10);
        if(fp<=1) best=tp/10;
        points.push([X(fp/10),Y(tp/10)]);
      }
      path([...points,[410,210]],"none",teal,0,0.12);
      path(points,teal);
      dot(X(0.1),Y(best),amber,6);
      text(X(0.1)+12,Y(best)+18,best.toFixed(2),amber,"start");
      break;
    }
    default: return renderPlate(type, alternate, rows, palette) ?? analyticalPlot(type, alternate, rows, palette);
  }
  return svg("svg", { viewBox:"0 0 440 266", class:"research-svg", role:"img", "aria-label":label,
    "font-family":"Arial, PingFang TC, sans-serif" }, nodes);
}
