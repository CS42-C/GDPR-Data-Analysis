/* Shared helpers for the rebuilt Power BI dashboards. Colours come from each page's CSS variables. */
(function(){
const K={};
K.$=id=>document.getElementById(id);
K.esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
K.eur=v=>{if(!isFinite(v))return"–";const a=Math.abs(v);return a>=1e9?"€"+(v/1e9).toFixed(2)+"B":a>=1e6?"€"+(v/1e6).toFixed(2)+"M":a>=1e3?"€"+(v/1e3).toFixed(1)+"k":"€"+v.toFixed(0)};
K.money=(v,cur="€")=>{if(!isFinite(v))return"–";const a=Math.abs(v),s=v<0?"−":"";return a>=1e6?s+cur+(a/1e6).toFixed(2)+"M":a>=1e3?s+cur+(a/1e3).toFixed(1)+"k":s+cur+a.toFixed(0)};
K.pct=(v,d=1)=>isFinite(v)?(v*100).toFixed(d)+"%":"–";
K.num=v=>isFinite(v)?Math.round(v).toLocaleString("en-GB"):"–";
K.dec=(v,d=1)=>isFinite(v)?v.toFixed(d):"–";
K.MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
K.sum=(a,k)=>a.reduce((s,r)=>s+(typeof k==="function"?k(r):(+r[k]||0)),0);
K.avg=(a,k)=>{const v=a.map(r=>typeof k==="function"?k(r):r[k]).filter(x=>x!==null&&x!==undefined&&isFinite(x));return v.length?v.reduce((s,x)=>s+x,0)/v.length:NaN};
K.group=(a,k)=>{const m=new Map();for(const r of a){const g=typeof k==="function"?k(r):r[k];if(!m.has(g))m.set(g,[]);m.get(g).push(r)}return m};
K.table2rows=t=>t.rows.map(r=>{const o={};t.cols.forEach((c,i)=>o[c]=r[i]);return o});
K.css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();

/* Horizontal bars as buttons. items: {k,l?,v,c?,segs?:[{v,c}]} */
K.bars=(items,{key="",on="",fmt=K.num,color="var(--c1)",max}={})=>{
 const mx=max||Math.max(...items.map(d=>d.segs?d.segs.reduce((s,x)=>s+x.v,0):d.v),1e-9);
 return `<div class="bars" data-key="${key}">${items.map(d=>`<button class="bar${d.k===on?" on":""}" data-k="${K.esc(d.k)}" type="button"${key?"":" tabindex=\"-1\""}><span class="bl">${K.esc(d.l??d.k)}</span><span class="t">${d.segs?d.segs.map(s=>`<i style="width:${s.v/mx*100}%;background:${s.c}"></i>`).join(""):`<i style="width:${Math.max(0,d.v)/mx*100}%;background:${d.c||color}"></i>`}</span><span class="v">${fmt(d.v,d)}</span></button>`).join("")}</div>`};

/* Grouped bars: two values per row, stacked as two thin bars */
K.pairs=(items,{key="",on="",fmt=K.num,c1="var(--c1)",c2="var(--c2)"}={})=>{
 const mx=Math.max(...items.flatMap(d=>[d.a,d.b]),1e-9);
 return `<div class="bars pairs" data-key="${key}">${items.map(d=>`<button class="bar${d.k===on?" on":""}" data-k="${K.esc(d.k)}" type="button"><span class="bl">${K.esc(d.l??d.k)}</span><span class="t2"><i style="width:${d.a/mx*100}%;background:${c1}"><b>${fmt(d.a)}</b></i><i style="width:${d.b/mx*100}%;background:${c2}"><b>${fmt(d.b)}</b></i></span></button>`).join("")}</div>`};

/* Donut with legend. parts: {k,v,c} */
K.donut=(parts,{key="",on="",fmt=K.num}={})=>{
 const tot=parts.reduce((s,p)=>s+p.v,0)||1;let a0=-Math.PI/2,o="";
 for(const p of parts){if(p.v<=0)continue;const a1=a0+p.v/tot*Math.PI*2-1e-6;const big=a1-a0>Math.PI?1:0;const P=(a,r)=>[(100+r*Math.cos(a)).toFixed(2),(100+r*Math.sin(a)).toFixed(2)];const[x0,y0]=P(a0,92),[x1,y1]=P(a1,92),[x2,y2]=P(a1,58),[x3,y3]=P(a0,58);
  o+=`<path d="M${x0},${y0}A92,92 0 ${big} 1 ${x1},${y1}L${x2},${y2}A58,58 0 ${big} 0 ${x3},${y3}Z" fill="${p.c}" opacity="${on&&on!==p.k?.35:1}"><title>${K.esc(p.k)}: ${fmt(p.v)} (${K.pct(p.v/tot)})</title></path>`;a0=a1}
 return `<div class="donut"><svg viewBox="0 0 200 200" role="img" aria-label="Donut chart">${o}</svg><div class="dl" data-key="${key}">${parts.map(p=>`<button type="button" class="dk${p.k===on?" on":""}" data-k="${K.esc(p.k)}"><i style="background:${p.c}"></i><span>${K.esc(p.k)}</span><b>${K.pct(p.v/tot)}</b></button>`).join("")}</div></div>`};

/* Monthly line chart, drawn later at element width. series: {name,color,v:[12]} */
K.charts=[];
K.line=(id,series,fmt=K.num,{max,target}={})=>{K.charts.push({id,draw:svg=>{
 const w=svg.clientWidth||600,h=230,m={l:56,r:12,t:12,b:26};svg.setAttribute("viewBox",`0 0 ${w} ${h}`);svg.setAttribute("height",h);
 const all=series.flatMap(s=>s.v).filter(isFinite);const mx=max||Math.max(...all,target||0,1e-9)*1.12;
 const x=i=>m.l+i*(w-m.l-m.r)/11,y=v=>h-m.b-(v/mx)*(h-m.t-m.b);
 let g="";for(let k=0;k<=3;k++){const v=mx*k/3;g+=`<line x1="${m.l}" x2="${w-m.r}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${m.l-6}" y="${y(v)+4}" text-anchor="end">${fmt(v)}</text>`}
 if(target!==undefined)g+=`<line x1="${m.l}" x2="${w-m.r}" y1="${y(target)}" y2="${y(target)}" class="target"/><text x="${w-m.r}" y="${y(target)-5}" text-anchor="end" class="tl">target ${fmt(target)}</text>`;
 K.MON.forEach((n,i)=>{if(w>480||i%2===0)g+=`<text x="${x(i)}" y="${h-7}" text-anchor="middle">${n}</text>`});
 for(const s of series){const pts=s.v.map((v,i)=>isFinite(v)?[x(i),y(v)]:null);let d="",pen=false;pts.forEach(p=>{if(!p){pen=false;return}d+=(pen?"L":"M")+p[0].toFixed(1)+","+p[1].toFixed(1);pen=true});
  g+=`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.5"/>`+pts.map((p,i)=>p?`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${s.color}"><title>${K.esc(s.name)} ${K.MON[i]}: ${fmt(s.v[i])}</title></circle>`:"").join("")}
 svg.innerHTML=g}})};
K.legend=items=>`<div class="legend">${items.map(([n,c])=>`<span><i style="background:${c}"></i>${K.esc(n)}</span>`).join("")}</div>`;
K.drawCharts=()=>{K.ros=K.ros||[];while(K.ros.length)K.ros.pop().disconnect();for(const c of K.charts){const svg=K.$(c.id);if(svg){c.draw(svg);const ro=new ResizeObserver(()=>c.draw(svg));ro.observe(svg);K.ros.push(ro)}}K.charts=[]};

/* Monthly series by year from rows with a date field */
K.byMonth=(rows,dateKey,years,val,colors)=>years.map((y,i)=>({name:String(y),color:colors[i%colors.length],v:K.MON.map((_,m)=>{const g=rows.filter(r=>r[dateKey]&&r[dateKey].slice(0,4)===String(y)&&+r[dateKey].slice(5,7)===m+1);return val(g)})}));

/* Choropleth of Europe. values: {countryName:number} */
K.choro=(svgId,geo,values,{nameMap={},key="",on="",color=[ "#fde0dc","#b71c1c"],fmt=K.num,world=false}={})=>{
 const svg=K.$(svgId);if(!svg||!geo||!window.d3)return;
 const W=world?960:800,H=world?480:560;const proj=(world?d3.geoNaturalEarth1():d3.geoMercator()).fitExtent([[0,0],[W,H]],world?{type:"Sphere"}:{type:"MultiPoint",coordinates:[[-11,35.5],[25,35.5],[-11,59],[25,59]]}),path=d3.geoPath(proj);svg.setAttribute("viewBox",`0 0 ${W} ${H}`);
 const vs=Object.values(values),mx=Math.max(...vs,1e-9),mn=Math.min(...vs),sc=d3.scaleLinear().domain([mn===mx?0:mn,mx]).range(color);
 const inv={};for(const[k,v]of Object.entries(nameMap))inv[v]=k;
 svg.innerHTML=geo.features.map(f=>{const d=path(f);if(!d)return"";const nm=inv[f.properties.n]||f.properties.n;const v=values[nm];const has=v!==undefined;
  return `<path d="${d}" fill="${has?sc(v):"#eef0f4"}" stroke="#fff" stroke-width=".8" ${has?`class="cty${nm===on?" on":""}" data-k="${K.esc(nm)}" tabindex="0" role="button" aria-label="${K.esc(nm)}: ${fmt(v)}"`:""}>${has?`<title>${K.esc(nm)}: ${fmt(v)}</title>`:""}</path>`}).join("");
 svg.dataset.key=key};

/* Fetch JSON with visible progress */
K.load=async(url,el)=>{const res=await fetch(url);if(!res.ok)throw new Error(res.status);const total=+res.headers.get("Content-Length")||0;const rd=res.body.getReader();let got=0;const ch=[];
 for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);got+=value.length;if(el)el.textContent=`Loading data… ${Math.round(got/1024)} KB`+(total?` of ${Math.round(total/1024)} KB`:"")}
 return JSON.parse(new TextDecoder().decode(await new Blob(ch).arrayBuffer()))};

K.tip=(e,h)=>{let t=K.$("tip");if(!t){t=document.createElement("div");t.id="tip";t.className="tip";document.body.appendChild(t)}if(!e){t.style.display="none";return}t.innerHTML=h;t.style.display="block";t.style.left=Math.min(e.clientX+14,innerWidth-280)+"px";t.style.top=(e.clientY+14)+"px"};
window.K=K;
})();
