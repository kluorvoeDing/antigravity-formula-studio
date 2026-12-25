import { svg } from "../ui/dom.js";

// 圖與表共用一次計算。單檔 HTML 序列化本函式，勿依賴模組層級變數。
export function analyticalPlot(type, alt, rows, colors) {
  const [primary, secondary, third] = colors;
  const ink="#41414c", axis="#70707d", grid="#e8e7ec", white="#fff";
  const nodes=[];
  const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const sum=a=>a.reduce((s,v)=>s+v,0);
  const mean=a=>sum(a)/a.length;
  const row=(...cells)=>rows?.push(cells.map(v=>typeof v==="number"?+v.toFixed(4):v));
  const add=(tag,props,...kids)=>nodes.push(svg(tag,props,kids));
  const text=(x,y,v,size=11,anchor="middle",fill=ink)=>add("text",{x,y,fill,"font-size":size,"text-anchor":anchor},String(v));
  const line=(x1,y1,x2,y2,stroke=axis,width=0.85,dash="")=>add("line",{x1,y1,x2,y2,stroke,"stroke-width":width,"stroke-dasharray":dash});
  const rect=(x,y,width,height,fill,opacity=1)=>add("rect",{x,y,width,height,fill,opacity});
  const dot=(cx,cy,fill,r=3,opacity=1)=>add("circle",{cx,cy,r,fill,opacity});
  const curve=(pts,stroke,w=1.8,dash="")=>add("polyline",{points:pts.join(" "),stroke,fill:"none","stroke-width":w,"stroke-linejoin":"round","stroke-dasharray":dash});
  const area=(pts,fill,opacity=0.24)=>add("polygon",{points:pts.join(" "),fill,opacity});
  const key=(x,y,c,label)=>{rect(x,y-8,11,7,c,0.87);text(x+16,y,label,10.5,"start");};
  const range=(a,b,min,max)=>v=>min+(v-a)*(max-min)/(b-a);
  const scale=(values,start,end)=>range(values[0],values.at(-1),start,end);
  const quantile=(sorted,p)=>{
    const j=(sorted.length-1)*p;
    return sorted[Math.floor(j)]*(1-j%1)+sorted[Math.ceil(j)]*(j%1);
  };
  let seed=421;
  const uniform=()=> (seed=seed*16807%2147483647)/2147483647;
  const normal=()=> Math.sqrt(-2*Math.log(uniform()))*Math.cos(2*Math.PI*uniform());
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const readable=(hex,opacity=1)=>{
    const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    return (0.299*r+0.587*g+0.114*b)*opacity+255*(1-opacity)<133 ? white : "#282733";
  };
  let label="", X,Y;
  function title(name,note="") {
    label=name+" "+note;
    text(16,17,name,12,"start");
    text(424,17,note,11,"end",axis);
  }
  function axes(xs,ys,xLabel,yLabel,note="",right=410,xDomain=xs) {
    title(yLabel,note);
    X=scale(xDomain,51,right);Y=scale(ys,221,36);
    for(const v of ys){line(51,Y(v),right,Y(v),grid,0.7);text(43,Y(v)+4,v,11,"end");}
    line(51,36,51,221);line(51,221,right,221);
    for(const v of xs){line(X(v),221,X(v),225);text(X(v),239,v);}
    text((51+right)/2,259,xLabel,12);
  }
  function series(a,color,w=1.6,dash=""){curve(a.map((v,i)=>[X(i),Y(v)]),color,w,dash);}
  function band(lo,hi,c,opacity) {
    area([...lo.map((v,i)=>[X(i),Y(v)]),...hi.map((v,i)=>[X(i),Y(v)]).reverse()],c,opacity);
  }
  const names=["刮傷","凹痕","裂紋","氣泡","色差","其他"];
  const defects=()=>names.map((name,i)=>[name,(alt?[24,21,18,16,12,9]:[42,26,14,9,6,3])[i]]);
  switch(type){
    case "multi-line-sync": {
      title("同步量測","虛線 · 事件起點 10 s");
      const t=seq(41,i=>i/2), step=(x,m)=>1/(1+Math.exp(-3*(x-m)));
      const data=t.map(s=>[26+78*step(s,12),4.2-1.8*step(s,alt?13:10.5),0.1+0.58*step(s,11.5)]);
      row("秒","°C","V","MPa");
      data.forEach((v,i)=>row(t[i],...v));
      X=range(0,20,63,412);
      [["°C",20,110],["V",2,4.5],["MPa",0,0.8]].forEach(([unit,l,h],k)=>{
        const b=82+69*k;Y=range(l,h,b,b-49);
        text(12,b-20,unit,11,"start");text(56,b,l,10,"end");text(56,b-43,h,10,"end");
        line(63,b-49,63,b);line(63,b,412,b);line(63,b-49,412,b-49,grid);
        curve(data.map((v,i)=>[X(t[i]),Y(v[k])]),colors[k],2);
      });
      line(X(10),26,X(10),221,ink,1,"4 3");
      for(const i of [0,5,10,15,20])text(X(i),238,i);
      text(236,258,"時間 (s)",12);
      break;
    }
    case "threshold-band": {
      axes([0,5,10,15,20,25,30],[20,60,100,140,180],"時間 (s)","表面溫度 (°C)","示例門檻 130°C");
      const data=seq(31,i=>30+(alt?88:134)*Math.exp(-(((i-18)/7)**2)));
      row("時間 (s)","溫度 (°C)","高於 130°C");
      data.forEach((v,i)=>row(i,v,v>130?"是":"否"));
      rect(51,36,359,Y(130)-36,primary,0.13);
      line(51,Y(130),410,Y(130),ink,1,"5 4");
      text(60,Y(130)-6,"130°C",11,"start");
      series(data,primary,2.2);
      const peak=Math.max(...data),k=data.indexOf(peak);
      dot(X(k),Y(peak),primary,4);text(X(k)+9,Y(peak)-4,peak+"°C",12,"start");
      const first=data.findIndex(v=>v>130);
      if(first>=0){line(X(first),Y(data[first]),X(first),221,secondary,1,"3 3");text(X(first)+6,209,first+" s",11,"start");}
      break;
    }
    case "drawdown": {
      title("淨值與回撤","起始淨值 100");
      const a=[100,104,108,105,111,115,120,114,108,96,101,107,113,...(alt?[108,111,115,117,116,118]:[118,121,124,121,125,129])];
      let peak=0;row("日","淨值","歷史高點","回撤 (%)");
      const dd=a.map((v,i)=>{peak=Math.max(v,peak);const d=100*(v/peak-1);row(i,v,peak,d);return d;});
      X=range(0,18,54,414);Y=range(90,130,121,33);
      for(const n of [90,110,130]){line(54,Y(n),414,Y(n),grid);text(46,Y(n)+4,n,11,"end");}
      series(a,secondary,2);Y=range(-25,0,222,141);
      for(const n of [-20,-10,0]){line(54,Y(n),414,Y(n),grid);text(46,Y(n)+4,n+"%",11,"end");}
      band(dd,dd.map(()=>0),primary,0.29);series(dd,primary);
      const m=Math.min(...dd),i=dd.indexOf(m);
      dot(X(i),Y(m),primary);text(X(i)+10,Y(m)+5,m.toFixed(1)+"%",11,"start");
      for(let i=0;i<=18;i+=3)text(X(i),238,i);text(234,258,"交易日");
      break;
    }
    case "small-multiples": {
      title("六組試片升溫 (°C)","共用量尺 · 0–20 min");
      row("試片","時間 (min)","溫度 (°C)");
      seq(6,k=>{
        const l=40+(k%3)*136,b=115+Math.floor(k/3)*117;
        X=range(0,20,l,l+106);Y=range(20,100,b,b-70);
        const a=seq(21,i=>25+65/(1+Math.exp(-0.65*(i-(alt&&k===4?5:11+0.6*Math.sin(k)))))+Math.sin(i+k));
        a.forEach((v,i)=>row(k+1,i,v));
        line(l,b,l+106,b);line(l,b,l,b-70);
        text(l+53,b-76,"試片 0"+(k+1),10);
        for(const n of [20,60,100]){line(l,Y(n),l+106,Y(n),grid);if(k%3===0)text(l-6,Y(n)+3,n,10,"end");}
        for(const i of [0,10,20])text(X(i),b+14,i,10);
        series(a,k===4?primary:secondary,1.9);
      });
      break;
    }
    case "box-plot": {
      axes([1,2,3,4,5],[30,40,50,60,70],"生產批次","膜厚 (μm)","每批 36 片 · 1.5 IQR",410,[0.5,5.5]);
      row("批次","試片","膜厚 (μm)","離群");
      seq(5,k=>{
        const a=seq(36,i=>k===2&&i===0?68:clamp(48+k+normal()*(alt&&k===2?6.2:2.1),31,66));
        const sorted=[...a].sort((a,b)=>a-b),[q,m,r]=[0.25,0.5,0.75].map(p=>quantile(sorted,p));
        const inside=v=>v>=q-1.5*(r-q)&&v<=r+1.5*(r-q);
        const regular=sorted.filter(inside),x=X(k+1),c=colors[k%4];
        const lo=Y(regular[0]),hi=Y(regular.at(-1));
        line(x,lo,x,hi);line(x-9,lo,x+9,lo);line(x-9,hi,x+9,hi);
        rect(x-18,Y(r),36,Y(q)-Y(r),c,0.62);
        a.forEach((v,i)=>{row(k+1,i+1,v,inside(v)?"否":"是");dot(x+(i%7-3)*3,Y(v),inside(v)?c:ink,inside(v)?1.7:2.8,inside(v)?0.55:1);});
        line(x-18,Y(m),x+18,Y(m),ink,1.8);
      });
      break;
    }
    case "histogram": {
      const a=seq(200,i=>clamp(50+normal()*(alt?2.2:4)+(alt?(i%2?6:-6):0),35,64.99));
      row("試片","膜厚 (μm)");a.forEach((v,i)=>row(i+1,v));
      axes([35,40,45,50,55,60,65],[0,10,20,30,40],"膜厚 (μm)","件數","n = 200 · 組距 1 μm · 頻寬 1.4 μm");
      const bins=Array(30).fill(0);
      for(const v of a)bins[Math.floor(v-35)]++;
      bins.forEach((n,i)=>rect(X(35+i)+0.45,Y(n),X(36)-X(35)-0.9,Y(0)-Y(n),primary,0.53));
      curve(seq(151,i=>{const t=35+i/5;return [X(t),Y(sum(a.map(v=>Math.exp(-0.5*((v-t)/1.4)**2)))/(1.4*Math.sqrt(2*Math.PI)))];}),secondary,2);
      break;
    }
    case "spc-control": {
      axes([0,5,10,15,20,25,30],[42,46,50,54,58],"抽樣順序","直徑 (mm)","基準 μ = 50 · σ = 2");
      row("樣本","直徑 (mm)","超出界限");
      const a=seq(30,i=>i===20&&alt?57:50+clamp(normal()*1.7,-4.5,4.5));
      rect(51,Y(56),359,Y(44)-Y(56),secondary,0.07);
      for(const [v,name] of [[56,"UCL 56"],[50,"CL 50"],[44,"LCL 44"]]){
        line(51,Y(v),410,Y(v),axis,1,"4 3");text(56,Y(v)-5,name,10,"start");
      }
      curve(a.map((v,i)=>[X(i+1),Y(v)]),secondary,1.4);
      a.forEach((v,i)=>{const out=Math.abs(v-50)>6;row(i+1,v,out?"是":"否");dot(X(i+1),Y(v),out?primary:secondary,out?4.5:2.6);});
      break;
    }
    case "percentile-fan": {
      axes([0,4,8,12,16,20,24],[0,50,100,150,200],"時間 (h)","延遲 (ms)");
      key(186,17,primary,"P10–90");key(265,17,secondary,"P25–75");key(348,17,ink,"中位數");
      row("時刻","P10","P25","P50","P75","P90");
      const values=seq(25,i=>{
        const sample=seq(100,j=>90+10*Math.sin(i/4)+clamp(normal(),-2.8,2.8)*11+(alt&&j<20?65*Math.exp(-(((i-16)/3)**2)):0)).sort((a,b)=>a-b);
        const q=[0.1,0.25,0.5,0.75,0.9].map(t=>quantile(sample,t));row(i,...q);return q;
      });
      const col=k=>values.map(v=>v[k]);
      band(col(0),col(4),primary,0.25);band(col(1),col(3),secondary,0.48);series(col(2),ink,1.55);
      break;
    }
    case "hbar": {
      title("缺陷件數","由高至低 · 共 100 件");
      row("順位","類型","件數");
      const a=defects();if(alt)[a[0][1],a[2][1]]=[a[2][1],a[0][1]];
      X=range(0,50,76,410);
      for(let n=0;n<=50;n+=10){line(X(n),31,X(n),225,grid);text(X(n),240,n);}
      a.sort((a,b)=>b[1]-a[1]).forEach(([name,n],i)=>{
        const y=49+32*i;row(i+1,name,n);
        text(64,y+4,name,12,"end");rect(76,y-10,X(n)-76,20,i?secondary:primary,1-i*0.105);
        text(X(n)+7,y+4,n,12,"start");
      });
      text(245,259,"件數");
      break;
    }
    case "waterfall": {
      const changes=[["訂單",28],["退貨",alt?-32:-8],["人力",-12],["節省",9],["運費",-5]];
      const total=100+sum(changes.map(v=>v[1]));
      title("金額 (萬元)","期末淨變動 "+(total>100?"+":"")+(total-100));
      row("項目","起點","變動","終點");
      Y=range(0,150,219,35);
      for(let n=0;n<=150;n+=30){text(38,Y(n)+4,n,10,"end");line(44,Y(n),421,Y(n),grid);}
      let value=0;
      [["期初",100],...changes,["期末",total]].forEach(([name,amount],i)=>{
        const x=53+53*i;
        const start=i===6?0:value;
        value=start+amount;
        row(name,i===0||i===6?"—":start,i===0||i===6?"—":amount,value);
        rect(x,Y(Math.max(value,start)),37,Math.abs(Y(value)-Y(start)),!start?ink:amount>0?primary:secondary,0.82);
        text(x+18,Y(Math.max(start,value))-6,(start&&amount>0?"+":"")+amount);
        if(i!==6)line(x+37,Y(value),x+53,Y(value),axis,1,"3 2");
        text(x+18,238,name);
      });
      break;
    }
    case "pareto": {
      title("缺陷件數","累積 (%)");
      Y=range(0,50,219,33);X=i=>77+i*56;
      for(let n=0;n<=50;n+=10){line(47,Y(n),388,Y(n),grid);text(40,Y(n)+4,n,11,"end");text(396,Y(n)+4,n*2+"%",10,"start");}
      row("缺陷","件數","累積 (%)");
      let acc=0;
      const pts=defects().map(([name,n],i)=>{
        acc+=n;row(name,n,acc);
        rect(X(i)-19,Y(n),38,Y(0)-Y(n),secondary,0.59);
        text(X(i),238,name);text(X(i),Y(n)-6,n,10);
        return [X(i),Y(acc/2)];
      });
      line(47,Y(40),388,Y(40),ink,1,"4 3");curve(pts,primary,2);
      pts.forEach(([x,y])=>dot(x,y,primary,3.6));
      break;
    }
    case "bullet": {
      title("完成率 (%)","細直線 · 各組目標");
      X=range(0,100,74,405);
      row("組別","實績 (%)","目標 (%)","差距 (百分點)");
      seq(5,i=>{
        const y=48+i*38,name="組別 "+"ABCDE"[i],actual=(alt?[88,77,87,71,90]:[88,90,92,85,90])[i],goal=[85,88,90,80,92][i];
        row(name,actual,goal,actual-goal);text(64,y+4,name,11,"end");
        [100,85,70].forEach((n,j)=>rect(X(0),y-12,X(n)-X(0),24,secondary,0.12+(2-j)*0.04));
        rect(X(0),y-5,X(actual)-X(0),10,actual>=goal?secondary:primary);
        line(X(goal),y-13,X(goal),y+13,ink,2);
        text(412,y+4,actual+"%",10,"start");
      });
      for(let n=0;n<=100;n+=20)text(X(n),235,n);
      key(126,257,secondary,"達標");key(243,257,primary,"低於目標");
      break;
    }
    case "scatter": {
      const n=120;
      const a=seq(n,i=>{const x=10+40*uniform();return [x,18+0.9*x+normal()*3.4+(alt&&i===18?23:0)];});
      const mx=mean(a.map(v=>v[0])),my=mean(a.map(v=>v[1]));
      const xx=sum(a.map(([x])=>(x-mx)**2));
      const slope=sum(a.map(([x,y])=>(x-mx)*(y-my)))/xx;
      const fit=x=>my+slope*(x-mx);
      const rss=sum(a.map(([x,y])=>(y-fit(x))**2)),r2=1-rss/sum(a.map(([,y])=>(y-my)**2));
      // t(118) 的雙尾 95% 平均反應信賴帶。
      const margin=x=>1.9803*Math.sqrt(rss/(n-2)*(1/n+(x-mx)**2/xx));
      axes([10,20,30,40,50],[10,30,50,70,90],"塗布量 (g/m²)","膜厚 (μm)","n = 120   ·   R² = "+r2.toFixed(3)+"   ·   95% CI");
      row("ID","塗布量","厚度","擬合值","殘差");
      const xs=seq(81,i=>10+i/2);
      area([...xs.map(x=>[X(x),Y(fit(x)+margin(x))]),...xs.reverse().map(x=>[X(x),Y(fit(x)-margin(x))])],secondary,0.33);
      a.forEach(([x,y],i)=>{
        row(i+1,x,y,fit(x),y-fit(x));
        dot(X(x),Y(y),primary,2.6,0.59);
        if(alt&&i===18){dot(X(x),Y(y),ink,3);text(X(x),Y(y)-9,"#19");}
      });
      line(X(10),Y(fit(10)),X(50),Y(fit(50)),ink,1.4,"5 3");
      break;
    }
    case "heatmap": {
      const fields=["厚度","重量","孔隙","內阻","容量"],a=seq(80,()=>{
        const x=normal(),v=normal();
        return [x,(alt?-0.9:0.9)*x+0.5*normal(),v,0.51*v-0.42*x+normal()*0.5,0.3*x-v+normal()];
      });
      row("ID",...fields);a.forEach((d,i)=>row(i+1,...d));
      title("標準化量測 · Pearson r","n = 80");
      const cols=fields.map((_,i)=>a.map(d=>d[i]));
      const centered=cols.map(c=>{const m=mean(c);return c.map(v=>v-m);});
      const mag=centered.map(c=>Math.sqrt(sum(c.map(v=>v*v))));
      fields.forEach((name,i)=>{
        text(61,56+41*i,name,11,"end");text(98+57*i,253,name);
        fields.forEach((_,j)=>{
          const r=sum(centered[i].map((v,k)=>v*centered[j][k]))/(mag[i]*mag[j]);
          const c=r>=0?primary:secondary,w=Math.abs(r);
          rect(70+j*57,32+i*41,56,40,c,w);
          text(98+j*57,56+i*41,r.toFixed(2),12,"middle",readable(c,w));
        });
      });
      seq(100,i=>rect(377,35+2*i,10,2.05,i<50?primary:secondary,Math.abs(1-i/50)));
      for(const v of [1,0.5,0,-0.5,-1])text(392,39+(1-v)*100,v,10,"start");
      break;
    }
    case "batch-overlay": {
      axes([0,5,10,15,20],[20,40,60,80,100],"時間 (min)","溫度 (°C)","細線 · 歷史 12 批　粗線 · 本批");
      const batch=seq(13,k=>seq(21,i=>27+50/(1+Math.exp(-(i-9)/2.6))+(k===12?(alt?18*Math.exp(-(((i-13)/3)**2)):0):4*Math.sin(i/3+k)+normal()*1.1)));
      row("時間","本批","歷史最低","歷史最高");
      seq(21,i=>{const a=batch.slice(0,12).map(b=>b[i]);row(i,batch[12][i],Math.min(...a),Math.max(...a));});
      batch.forEach((a,i)=>series(a,i===12?primary:secondary,i===12?2.5:0.55));
      break;
    }
    case "stacked-bar": {
      title("用電結構 (%)","每列 100%");
      const keys=["烘乾","空調","照明","其他"];
      keys.forEach((s,i)=>key(79+i*86,39,colors[i],s));
      row("月份",...keys.map(s=>s+" (%)"));
      seq(5,i=>{
        const a=[36+(alt?6:2)*i,32-(alt?4:1)*i,18-i,14-(alt?i:0)];
        const y=54+34*i;row(i+1,...a);text(48,y+15,i+1+" 月");
        let x=70;a.forEach((n,j)=>{rect(x,y,n*3.42-0.8,23,colors[j],0.8);text(x+n*1.71,y+15,n,10,"middle",readable(colors[j],0.8));x+=n*3.42;});
      });
      for(let n=0;n<=100;n+=20)text(70+3.42*n,242,n+"%");
      break;
    }
    case "treemap": {
      title("部門用電占比","面積 ∝ kWh");
      const groups=alt?[[52,20],[11,9],[5,3]]:[[28,22],[19,13],[10,8]];
      row("部門","設備","用電 (kWh)","占比 (%)");
      let x=16;
      groups.forEach(([a,b],i)=>{
        const width=(a+b)*4.08,name=["生產","廠務","後勤"][i];
        text(x+width/2,40,name,10);
        let y=49;
        [a,b].forEach((n,k)=>{
          const height=199*n/(a+b),opacity=k?0.46:0.84;
          rect(x,y,width-1.5,height-1.5,colors[i],opacity);
          const id="ABC"[i]+(k+1);
          row(name,id,n*10,n);
          text(x+width/2,y+height/2-4,id,11,"middle",readable(colors[i],opacity));
          text(x+width/2,y+height/2+13,n+"%",width<50?10:13,"middle",readable(colors[i],opacity));
          y+=height;
        });x+=width;
      });
      break;
    }
    case "sankey": {
      const pass=alt?65:82,rework=100-pass,repair=alt?19:12;
      title("檢測流程 (件)","投入 100 件");
      row("來源","去向","件數");
      const flow=(x,y,u,v,n,c,from,to)=>{
        const m=(x+u)/2,h=n*1.42;
        row(from,to,n);
        add("path",{d:["M",x,y,"C",m,y,m,v,u,v,"v",h,"C",m,v+h,m,y+h,x,y+h,"Z"].join(" "),fill:c,opacity:0.34});
      };
      flow(37,59,211,43,pass,secondary,"投入","初測合格");
      flow(37,59+1.42*pass,211,211-1.42*rework,rework,primary,"投入","複驗");
      flow(221,43,401,43,pass,secondary,"初測合格","放行");
      flow(221,211-1.42*rework,401,43+pass*1.42,repair,third,"複驗","放行");
      flow(221,211-1.42*(rework-repair),401,228-1.42*(rework-repair),rework-repair,primary,"複驗","淘汰");
      for(const [x,y,n,c] of [[27,59,100,ink],[211,43,pass,secondary],[211,211-1.42*rework,rework,primary],[401,43,pass+repair,secondary],[401,228-1.42*(rework-repair),rework-repair,primary]])rect(x,y,10,n*1.42,c);
      text(26,50,"投入 100",11,"start");text(216,35,"初測合格 "+pass);text(216,228,"複驗 "+rework);text(412,35,"放行 "+(pass+repair),11,"end");text(412,244,"淘汰 "+(100-pass-repair),11,"end");
      break;
    }
    case "compliance-matrix": {
      title("檢測狀態");["通過","未過","待測"].forEach((s,i)=>key(215+i*68,16,[secondary,primary,third][i],s));
      const keys=["外觀","尺寸","重量","阻值","容量"];row("批次",...keys);
      keys.forEach((v,i)=>text(99+i*71,42,v));
      seq(6,i=>{
        const s=keys.map((_,j)=>j===3&&(i===1||alt&&i<5)?1:i===5&&j===4?2:0);
        text(53,67+i*33,"B0"+(i+1),11,"end");
        const words=s.map(k=>["通過","未過","待測"][k]);row(i+1,...words);
        s.forEach((k,j)=>{rect(65+j*71,48+i*33,69,31,[secondary,primary,third][k],k===0?0.19:0.44);text(99+j*71,67+i*33,words[j]);});
      });
      break;
    }
    case "burndown": {
      axes([0,2,4,6,8,10,12,14],[0,20,40,60,80,100],"專案日","剩餘工作量 (點)","虛線 · 計畫　實線 · 實際");
      const data=[98,92,85,77,71,64,54,...(alt?[74,68,62,55,51]:[50,42,33,26,20])];
      row("日","計畫","實際");data.forEach((v,i)=>row(i,98-7*i,v));
      line(X(0),Y(98),X(14),Y(0),ink,1.2,"4 3");
      series(data,primary,2.1);data.forEach((v,i)=>dot(X(i),Y(v),primary,2.7));
      line(X(11),36,X(11),221,secondary,1,"3 3");text(X(11),32,"今天",10);
      break;
    }
    case "gantt": {
      title("排程 (日)","深色 · 已完成　虛線 · 今日");
      X=range(0,20,82,411);
      for(let i=0;i<=20;i+=2){line(X(i),32,X(i),225,grid);text(X(i),242,i);}
      row("任務","起日","迄日","完成 (%)");
      [["規劃",0,4,100],["備料",2,7,100],["試製",6,11,alt?60:100],["驗證",10,16,alt?10:33],["報告",16,19,0]].forEach(([name,s,e,p],i)=>{
        const y=44+i*37,c=colors[i%4];
        row(name,s,e,p);text(68,y+13,name,11,"end");
        rect(X(s),y,X(e)-X(s),19,c,0.23);rect(X(s),y,(X(e)-X(s))*p/100,19,c,0.88);
        text(X(e)+4,y+13,p+"%",10,"start");
      });
      line(X(12),33,X(12),224,ink,1,"4 3");text(X(12),30,"今日",10);
      const x=X(19);
      area([[x,204],[x+5,209],[x,214],[x-5,209]],ink,1);
      break;
    }
    case "calendar-heatmap": {
      title("每日告警次數","2026 年 2 月 2 日起 · 16 週");
      row("日期","星期","告警次數");
      const day=["一","二","三","四","五","六","日"];
      day.forEach((v,j)=>text(42,61+j*23,"週"+v));
      seq(112,i=>{
        const k=Math.floor(i/7),j=i%7;
        const date=new Date(Date.UTC(2026,1,2+i)).toISOString().slice(0,10);
        const n=Math.floor(uniform()*4)+(alt?k===10?6:0:j===2?5:0);
        row(date,day[j],n);
        rect(66+k*22,46+j*23,20,21,secondary,0.07+0.1*n);
        if(j===0&&Number(date.slice(-2))<=7)text(76+k*22,39,Number(date.slice(5,7))+" 月");
      });
      seq(10,n=>{rect(122+n*22,222,21,10,secondary,0.07+n*0.1);text(132+n*22,246,n,10);});
      break;
    }
    default:return null;
  }
  return svg("svg",{viewBox:"0 0 440 266",class:"research-svg",role:"img","aria-label":label,"font-family":"Arial, PingFang TC, sans-serif"},nodes);
}
