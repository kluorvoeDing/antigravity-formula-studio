import { svg } from "../ui/dom.js";

// 以固定序列生成可重現的模擬資料。離線原型也使用此函式。
export function renderPlate(type, alt, rows, colors) {
  const [rose, violet, sand] = colors;
  const ink = "#43434E", grey = "#73737D", rule = "#E9E8ED", paper = "#FFFFFF";
  const nodes = [];
  const add = (tag, props, ...kids) => nodes.push(svg(tag, props, kids));
  const seq = (n, fn) => Array.from({length:n}, (_,i) => fn(i));
  const row = (...cells) => rows?.push(cells.map(c => typeof c === "number" ? +c.toFixed(4) : c));
  const text = (x,y,s,size=11,fill=ink,anchor="middle",extra={}) =>
    add("text",{x,y,fill,"font-size":size,"text-anchor":anchor,...extra},String(s));
  const line = (x1,y1,x2,y2,stroke=grey,w=0.8,dash="") =>
    add("line",{x1,y1,x2,y2,stroke,"stroke-width":w,"stroke-dasharray":dash});
  const poly = (pts,stroke,fill="none",alpha=1,w=1.1) =>
    add(fill==="none"?"polyline":"polygon",{points:pts.map(p=>p.join(",")).join(" "),stroke,fill,"fill-opacity":alpha,"stroke-width":w,"stroke-linejoin":"round"});
  const dot = (cx,cy,r,fill,opacity=1,stroke="none") => add("circle",{cx,cy,r,fill,opacity,stroke,"stroke-width":0.8});
  const rect = (x,y,width,height,fill,opacity=1) => add("rect",{x,y,width,height,fill,opacity});
  const tick = (x,y,v) => { line(x,y,x,y+4); text(x,y+16,v); };
  const yTick = (x,y,v) => { line(x-4,y,x,y); text(x-8,y+4,v,11,ink,"end"); };
  const tag = (x,y,i,s) => { dot(x,y-3,3.6,colors[i]); text(x+8,y,s,11,ink,"start"); };
  const mix = (a,b,t) => "#" + [1,3,5].map(i => {
    const u = parseInt(a.slice(i,i+2),16), v = parseInt(b.slice(i,i+2),16);
    return Math.round(u+(v-u)*Math.min(1,Math.max(0,t))).toString(16).padStart(2,"0");
  }).join("");
  const diverge = t => mix("#FAF9FB",t<0?violet:rose,Math.abs(t));
  const scale = (x,y,h,low,high,shade) => {
    seq(80,i=>rect(x,y+i*h/80,9,h/80+0.3,shade(1-i/79)));
    for (const f of [0,0.25,0.5,0.75,1]) text(x+14,y+f*h+4,+(high-(high-low)*f).toFixed(2),10,grey,"start");
  };
  let seed=37091;
  const random = () => (seed = (seed*16807)%2147483647)/2147483647;
  const normal = () => Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random());
  const mean = a => a.reduce((s,v)=>s+v,0)/a.length;
  const density = (a,x,h) => mean(a.map(v=>Math.exp(-0.5*((v-x)/h)**2)))/(h*Math.sqrt(2*Math.PI));
  const quantile = (sorted,p) => {
    const i=(sorted.length-1)*p;
    return sorted[Math.floor(i)]*(1-i%1)+sorted[Math.ceil(i)]*(i%1);
  };
  const corr = (a,b) => {
    const ma=mean(a), mb=mean(b);
    const cov=mean(a.map((v,i)=>(v-ma)*(b[i]-mb)));
    const vx=mean(a.map(v=>(v-ma)**2)), vy=mean(b.map(v=>(v-mb)**2));
    return { r:cov/Math.sqrt(vx*vy), slope:cov/vx, intercept:mb-ma*cov/vx };
  };
  let label;
  switch(type) {
    case "ridge": {
      label="七批膜厚分布，短線表示中位數";
      row("批次","試片","厚度 (μm)");
      const X = x => 55+5.8*(x-20);
      for(let i=6;i>=0;i--) {
        const base=220-29*i, color=colors[i%4];
        const values=seq(80,j=>{
          const v=40+i*3+(4+i%3)*normal()+(alt&&i===3?(j%2?10:-10):0);
          row(i+1,j+1,v);
          return v;
        }).sort((a,b)=>a-b);
        const q=quantile(values,0.5);
        const curve=seq(161,j=>[X(20+j*0.4),base-485*density(values,20+j*0.4,2.35)]);
        poly(curve,color,color,0.46,0.95);
        text(46,base-3,"批次 0"+(i+1),10,ink,"end");
        line(X(q),base,X(q),base-11,ink,0.85);
        text(X(q)+4,base-5,q.toFixed(1),9,ink,"start");
      }
      line(55,228,426,228);
      for(let i=20;i<=80;i+=10) tick(X(i),228,i);
      text(240,261,"厚度 (μm)   ·   n = 80 / 批",12);
      break;
    }
    case "violins": {
      label="不同固化溫度下的剝離強度分布";
      row("溫度 (°C)","配方","試片","強度 (N/mm)");
      const Y=v=>226-(v-2)*20;
      for(let y=2;y<=12;y+=2) { line(42,Y(y),423,Y(y),rule,0.55); yTick(42,Y(y),y); }
      line(42,26,42,226); line(42,226,423,226);
      text(42,14,"剝離強度 (N/mm)",11,ink,"start");
      seq(3,k=>tag(249+k*61,14,k,"配方 "+"ABC"[k]));
      seq(4,i=>{
        const x=91+95*i;
        tick(x,226,50+i*10);
        seq(3,k=>{
          const a=x+(k-1)*27, color=colors[k];
          const data=seq(36,j=>{
            const v=6.8+0.58*i-k*0.65+normal()*(alt&&k===1&&i===3?1.45:0.68+k*0.1);
            row(50+i*10,"ABC"[k],j+1,v);
            return v;
          }).sort((a,b)=>a-b);
          const w=seq(111,j=>[density(data,2+j/11,0.45)*20,Y(2+j/11)]);
          const shape=w.filter(([d])=>d>0.05);
          poly([...shape.map(([d,y])=>[a-d,y]),...shape.reverse().map(([d,y])=>[a+d,y])],color,color,0.56,0.9);
          line(a,Y(quantile(data,0.25)),a,Y(quantile(data,0.75)),ink,1.8);
          dot(a,Y(quantile(data,0.5)),2.6,paper,1,color);
        });
      });
      text(234,260,"固化溫度 (°C)",12);
      break;
    }
    case "joint": {
      label="塗布量與膜厚的迴歸散點及雙邊密度";
      row("試片","塗布量 (g/m²)","厚度 (μm)");
      const X=v=>48+(v-10)*7, Y=v=>223-(v-20)*3.2;
      const xs=[],ys=[];
      seq(270,i=>{
        const x=32+normal()*5.6, y=45+(x-32)*(alt?0.12:0.99)+normal()*(alt?5.2:3.8);
        xs.push(x);ys.push(y);row(i+1,x,y);
        dot(X(x),Y(y),1.95,rose,0.49);
      });
      const {slope,intercept,r}=corr(xs,ys);
      const x0=Math.min(...xs),x1=Math.max(...xs);
      line(X(x0),Y(slope*x0+intercept),X(x1),Y(slope*x1+intercept),grey,1.25,"5 3");
      line(48,63,48,223);line(48,223,328,223);line(48,55,328,55);line(337,63,337,223);
      poly([[48,55],...seq(161,i=>[X(10+i/4),55-density(xs,10+i/4,2.1)*570]),[328,55]],rose,rose,0.35);
      poly([[337,223],...seq(151,i=>[337+density(ys,20+i/3,2.4)*1000,Y(20+i/3)]),[337,63]],violet,violet,0.42);
      for(let v=10;v<=50;v+=10) tick(X(v),223,v);
      for(let v=20;v<=70;v+=10) yTick(48,Y(v),v);
      text(60,79,"r = "+r.toFixed(3),11,ink,"start");
      text(184,257,"塗布量 (g/m²)",12);
      text(12,144,"厚度 (μm)",11,ink,"middle",{transform:"rotate(-90 12 144)"});
      break;
    }
    case "corr-grid": {
      label="變數分布、散點與 Pearson r";
      row("樣本","X1","X2","X3","X4");
      const cols=[[],[],[],[]];
      seq(110,i=>{
        const x=normal(),b=normal(),c=normal(),d=normal();
        const data=[x,alt?0.6*x*x-0.6+b*0.21:0.81*x+b*0.5,-0.48*x+0.69*c,0.6*b+0.69*d];
        row(i+1,...data);
        data.forEach((v,j)=>cols[j].push(v));
      });
      const pos=cols.map(a=>{const min=Math.min(...a),range=Math.max(...a)-min;return a.map(v=>(v-min)/range);});
      cols.forEach((a,i)=>cols.forEach((b,j)=>{
        const x=67+j*72,y=9+i*59;
        if(i===j) {
          const bins=Array(13).fill(0);
          pos[i].forEach(t=>bins[Math.min(12,Math.floor(t*13))]++);
          bins.forEach((n,k)=>{const h=41*n/Math.max(...bins);rect(x+2+5.2*k,y+56-h,4.8,h,colors[i],0.63);});
          text(x+5,y+12,"X"+(i+1),10,ink,"start");
        } else if (i<j) {
          const {r}=corr(a,b);
          rect(x,y,71,58,diverge(r),0.88);
          text(x+35,y+33,(r>0?"+":"")+r.toFixed(2),13,Math.abs(r)>0.74&&rose==="#1F3B73"?paper:ink);
        } else {
          pos[j].forEach((t,k)=>dot(x+4+t*63,y+54-pos[i][k]*50,1.1,colors[j],0.62));
        }
        line(x,y+58,x+71,y+58,rule);line(x,y,x,y+58,rule);
      }));
      scale(378,45,142,-1,1,t=>diverge(2*t-1));
      text(382,34,"r",12);text(212,260,"Pearson r   ·   n = 110",11);
      break;
    }
    case "surface": {
      label="模型反應曲面與底面等值線投影";
      row("X","Y","Z");
      const P=(i,j,z)=>[194+(i-j)*5.6,88+(i+j)*2.54-(z+1)*39];
      const Z=seq(31,i=>seq(31,j=>{
        const x=i/5-3,y=j/5-3;
        const z=0.96*Math.exp(-((x+1.3)**2+(y-0.4)**2))+(alt?0:0.86)*Math.exp(-((x-1.1)**2+(y+1.3)**2))-0.85*Math.exp(-((x-0.8)**2+(y-1.25)**2));
        row(x,y,z);
        return z;
      }));
      for(let t=0;t<=30;t+=5) {
        line(...P(t,0,-1),...P(t,30,-1),rule);
        line(...P(0,t,-1),...P(30,t,-1),rule);
        for(const [i,j] of [[0,t],[t,0]]) {
          line(...P(i,j,-1),...P(i,j,1),rule);

        }
      }
      for(let k=-1;k<=1;k+=0.5) {
        poly([P(0,30,k),P(0,0,k),P(30,0,k)],rule,"none",1,0.8);
        text(16,P(30,0,k)[1]+3,k,9);
      }
      // 每格求等值線與四條邊的交點，底面和曲面使用同一個 Z。
      const cells=[];
      for(let i=0;i<30;i++) for(let j=0;j<30;j++) {
        const corners=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];
        for(const level of [-0.6,-0.3,0.2,0.45,0.7]) {
          const cross=[];
          corners.forEach(([a,b],k)=>{
            const [c,d]=corners[(k+1)%4],u=Z[a][b],v=Z[c][d];
            if((u>=level)===(v>=level)) return;
            const f=(level-u)/(v-u);
            cross.push(P(a+(c-a)*f,b+(d-b)*f,-1));
          });
          if(cross.length===2) line(...cross[0],...cross[1],diverge(level),0.95);
        }
        cells.push({depth:i+j,pts:corners.map(([a,b])=>P(a,b,Z[a][b])),z:mean(corners.map(([a,b])=>Z[a][b]))});
      }
      cells.sort((a,b)=>a.depth-b.depth).forEach(c=>poly(c.pts,mix(diverge(c.z),grey,0.08),diverge(c.z),0.97,0.52));
      scale(375,39,110,-1,1,t=>diverge(t*2-1));
      text(380,28,"Z",12);text(88,221,"因子 X");text(294,221,"因子 Y");
      break;
    }
    case "radial-map": {
      label="逐月整點溫差，內圈一月、外圈十二月";
      row("月份","時段 (h)","溫差 (°C)");
      const point=(h,r)=>[205+r*Math.cos(h*Math.PI/12-Math.PI/2),131+r*Math.sin(h*Math.PI/12-Math.PI/2)];
      seq(24,h=>{
        seq(12,m=>{
          const v=2.6*Math.cos((h-14-(alt?m*0.45:0))*Math.PI/12)+0.36*Math.sin(m+h*7);
          row(m+1,h,v);
          const r=30+6.7*m;
          poly([...seq(5,k=>point(h-0.5+k/4,r+6.7)),...seq(5,k=>point(h+0.5-k/4,r))],paper,diverge(v/3),1,0.55);
        });
        text(...point(h,121).map((v,i)=>v+(i?3:0)),h,10);
      });
      text(205,128,"時段",11);text(205,143,"h",11,grey);
      scale(361,57,143,-3,3,t=>diverge(t*2-1));text(366,44,"Δ°C");
      text(12,246,"內 → 外",10,ink,"start");text(12,260,"1–12 月",10,ink,"start");
      break;
    }
    case "tornado": {
      label="單因子擾動造成的輸出變化";
      row("參數","調低 10%","調高 10%");
      const data=[["溫度",-12.1,15.3],["壓力",-8.5,7.2],["流量",-6.4,5.9],["時間",-5.2,4.8],["濃度",-3.8,3.1],["轉速",-2.1,1.8]];
      if(alt) data[1]=["壓力",-16,16.8];
      const X=v=>240+v*8.4;
      tag(257,14,2,"輸入 −10%");tag(350,14,1,"輸入 +10%");
      data.sort((a,b)=>b[2]-b[1]-a[2]+a[1]).forEach(([name,l,h],i)=>{
        const y=40+i*31;
        row(name,l,h);
        if(i%2===0) rect(67,y-15,352,30,"#F9F8FA");
        text(57,y+4,name,12,ink,"end");
        rect(X(l),y-9,-l*8.4,18,sand,0.74);rect(240,y-9,h*8.4,18,violet,0.78);
        text(X(l)-4,y+4,l+"%",10,ink,"end");text(X(h)+4,y+4,"+"+h+"%",10,ink,"start");
      });
      line(240,21,240,219);line(72,219,408,219);
      for(let x=-20;x<=20;x+=5) tick(X(x),219,x);
      text(240,256,"相對基準變化 (%)",12);
      break;
    }
    case "confusion": {
      label="實際類別與預測類別（逐列百分比）";
      row("實際","預測","件數","比例 (%)");
      const names=["刮傷","凹痕","裂紋","良品"];
      const matrix=[alt?[61,5,31,3]:[85,5,7,3],[4,90,3,3],[6,4,82,8],[2,3,5,90]];
      matrix.forEach((values,i)=>{
        text(79,52+i*51,names[i],12,ink,"end");
        text(117+i*59,242,names[i],12);
        values.forEach((v,j)=>{
          row(names[i],names[j],v,v);
          rect(88+59*j,22+51*i,58.5,50.5,mix("#F8F7FA",violet,v/100));
          text(117+59*j,52+51*i,v.toFixed(1),13,ink);
        });
      });
      text(205,261,"預測類別",12);text(26,124,"實際類別",12,ink,"middle",{transform:"rotate(-90 26 124)"});
      scale(348,22,204,0,100,t=>mix("#F8F7FA",violet,t));text(352,14,"%",10);
      break;
    }
    case "radar": {
      label="三種方案的六項歸一化指標";
      row("方案","指標","分數");
      const names=["精度","速度","穩定度","可擴充性","節能","易用性"];
      const point=(i,r)=>[208+r*Math.sin(i*Math.PI/3),131-r*Math.cos(i*Math.PI/3)];
      for(let r=20;r<=100;r+=20) {
        dot(208,131,r,"none",1,"#D8D6DF");
        text(214,132-r,r/100,9,grey,"start");
      }
      names.forEach((s,i)=>{
        line(208,131,...point(i,100),rule);
        const [x,y]=point(i,119);
        text(x,y+4,s,11,ink,i===0||i===3?"middle":i<3?"start":"end");
      });
      [[alt?0.61:0.92,alt?0.98:0.86,0.88,0.9,0.82,0.94],[0.83,0.75,0.85,0.59,0.74,0.91],[0.75,0.87,0.7,0.79,0.59,0.72]].forEach((values,k)=>{
        tag(368,27+17*k,k,"方案 "+"ABC"[k]);
        const pts=values.map((v,i)=>{row("ABC"[k],names[i],v);return point(i,100*v);});
        poly(pts,colors[k],colors[k],0.12,k?1.1:2);
        pts.forEach(p=>dot(...p,k?2.1:3,colors[k],1,paper));
      });
      break;
    }
    default: return null;
  }
  return svg("svg",{viewBox:"0 0 440 266",class:"research-svg",role:"img","aria-label":label,"font-family":"Arial, PingFang TC, sans-serif"},nodes);
}
