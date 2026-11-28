/* =====================================================================
   EDGE LEDGER - UI/UX REFERENCE PROTOTYPE  (AI READERS: READ THIS FIRST)
   =====================================================================
   WHAT THIS IS
   A clickable design reference for a trading-journal web app converted from
   the Excel workbook "Trading_Playbook_Case_Study_Main.xlsx". Use it as the
   source of truth for: layout, where each piece of content sits, labels,
   interactions and business rules. It is NOT production code.

   TECH STACK - IMPORTANT
   This prototype is plain HTML/CSS/vanilla JS with in-memory demo data only
   because it had to run as a static file. DO NOT copy this stack.
   The real project is: https://github.com/Izakami0x/izakami-journal
   (branch: phase-09). The author's intended stack lives there; the person
   who wrote this prototype could not read that repo, so NOTHING about the
   stack is assumed here. Before writing code, inspect the repo:
   package.json, README, folder layout, existing components, styling
   approach, state management, data/API layer, naming and lint rules.
   Then re-implement with THAT framework, language, styling system and
   conventions. If this file and the repo disagree on technology or code
   style, the repo wins. If they disagree on layout, placement, wording or
   behaviour, this prototype wins (unless the author says otherwise).
   Do not add libraries the repo does not already use without asking.

   HOW TO PORT
   1. Map each function marked "COMPONENT:" below to a component/module.
   2. Replace the demo data (C, PB, S, T) with the repo's real data layer.
   3. Keep the formulas in "BUSINESS RULES" exactly (they mirror the Excel).
   4. Re-create the styling with the repo's styling approach; the design
      tokens (colors, radii, spacing) are listed in style.css.
   5. Keep it accessible: keyboard rows, focus rings, aria labels (kept here).

   VISUAL FIDELITY RULE (items to follow in this order)
   1. MATCH THE SCREENSHOTS FIRST, ADAPT TO REPO CONVENTIONS SECOND.
      Screenshots are in ./reference/ (see ./reference/README.md). Open them
      and compare your result side by side before calling a screen done.
   2. ./reference/prototype-*.png are the TARGET LOOK (real renders of this
      prototype at 1440x900, light and dark). ./reference/img1-3.png are the
      author's inspiration (TradeZella-style dashboard, trade table, trade
      preview panel); img4-5.png are earlier renders of the add-trade modal.
   3. INTENTIONAL DIFFERENCES from the inspiration (keep the prototype):
      - "Trade expectancy in R" card replaces the inspiration's score radar.
      - A verdict banner (sample size + t-stat) sits above the KPI row.
      - No promo banner, no icon rail; navigation is text only.
      - Side panel is wider (about 68vw) than the inspiration's, not full screen.
      - Journal table has Adherence and Flags columns instead of insight/scale.
   4. Charts are hand-drawn SVG: gauges, ring, sparkline, cumulative line with
      drawdown strip, daily bars, calendar. If you use a chart library, match
      the geometry/colours in the VISUAL SPEC (style.css header), not the library
      defaults. Numbers use tabular figures; profit green, loss red everywhere.

   SCREEN MAP (top to bottom, left to right)
   APP SHELL   Left nav 200px sticky: Dashboard, Journal, Reports, Playbooks,
               Settings, light/dark toggle. Under 900px it becomes a bottom
               tab bar. Overlays (#ov) mount above everything.
   DASHBOARD   title -> filter bar (playbook, phase, status, from, to) ->
               verdict banner (verdict left, sample-size bar right) -> alert
               chips -> KPI row of 5 (Net P/L+sparkline, Trade win % gauge,
               Profit factor ring, Day win % gauge, Avg win/loss bar) ->
               row of 3 (Trade expectancy in R | Cumulative R + drawdown |
               Net daily R bars) -> row of 2 (Recent trades, 8 rows, click
               opens side panel | Month calendar with weekly totals) ->
               "Playbook analysis": Does discipline pay + Cost of mistakes |
               Which concept carries the edge, then breakdown tabs
               (Playbook/Symbol/Session/Direction/Phase/Status/Weekday) |
               Target test.
   JOURNAL     ("Trade view") title + "+ Add trade" -> filter bar -> KPI row
               of 4 (Net P/L, Profit factor, Win %, Avg win/loss) -> table:
               Open date, Symbol, Status pill, Playbook, Entry, Exit, Net R,
               Net $, Adherence bar, Flags, Notes marker. Row click opens the
               SIDE PANEL.
   SIDE PANEL  right, ~68vw (max 980px), page dimmed behind. Header: prev/next
               arrows, symbol, direction pill, status pill, date, [Edit trade],
               [Close]. Then net-result strip, then tabs: Notes | Stats |
               Playbook. Notes tab = evidence + notes (see below).
   ADD/EDIT    centered modal (max 1180px). Header with [Save trade]. Selector
   MODAL       bar (symbol, Long/Short, date, time, playbook, phase, status).
               Left column 320px: live result, price inputs, mistake tag, then
               the playbook checklist. Right column: Evidence and notes.
   EVIDENCE    toggle "Whole page" | "By timeframe". Sections in order:
   AND NOTES   Summary, Weekly / Daily, 4H / 1H, m15 (full width each), then
               Entry and Exit SIDE BY SIDE. Every section has: many images
               (paste Ctrl+V or drop, each removable), a rich note (bold,
               list, heading, quote, checkbox), and a TradingView link.
               By-timeframe view shows one section at a time with tabs.
   REPORTS     tabs: Overview (two-column stat list), Market behaviour
               (session + weekday), Risk (adherence bands + drawdown),
               Compare (by any dimension).
   PLAYBOOKS   tabs per playbook + "+ New playbook"; thesis and four rule
               fields (entry trigger, stop-loss, target, invalidation); rules
               table grouped by role Required / Any of / Veto / Tag with
               columns: Rule, Used, Role, Input type, Required to save,
               Follow rate, Net R, Profit factor, Win rate.
   SETTINGS    mode, balance, risk per trade, thresholds, sessions, tags.

   DATA MODEL (demo shapes - adapt to the repo's schema)
   Rule (C[]):  {n name, r role Required|Any of|Veto|Tag, t input type
                 Checkbox|Dropdown|Number|Text|Link, q required-to-save, o options}
   Playbook (PB[]): {id, name, uses[] rule indexes, th thesis, en/sl/tg/iv}
   Trade (T[]): {id, dt date, tm time, h hour, sy symbol, d Long|Short,
                 pb playbook id, ph Backtest|Forward test, st Taken|Missed,
                 e entry, s initial stop (=1R), x exit, o MFE price, n MAE price,
                 sz size, fe fees, tag mistake, ch[] rule answers by rule index,
                 ev{section:[image]}, sn{section:html note}, ln{section:url}}
   Settings (S): bal, risk (what 1R is worth), minN, minRow, maxDay, maxWk,
                 follow, adhT, streak.

   BUSINESS RULES (mirror the Excel - keep exactly)
   - R = (exit - entry) / |entry - stop|, sign flipped for shorts. A trade is
     COUNTED only if entry, exit and a stop on the correct side are valid.
   - Adherence = required rules met / required rules, where each "Any of"
     group counts as ONE required item. A ticked Veto breaks the trade.
     "Plan followed" = adherence >= S.follow AND no veto AND no mistake tag.
   - Ticked rule that is not part of the trade's playbook is flagged amber.
   - Expectancy = win% x avg win R - loss% x |avg loss R|.
   - Verdict: fewer than S.minN trades = "Too early to judge"; then positive
     expectancy and PF > 1 -> "Positive, not yet significant" until t-stat >= 2.
   - Rows/groups with fewer than S.minRow trades get a "low sample" flag.
   - MAE/MFE in R come from the MAE/MFE prices against the 1R distance.

   NOT IMPLEMENTED (build for real): persistence, auth, Excel import,
   currency P/L mode, Notion-style "/" block menu, editable sessions/tags,
   real image storage (store files, keep references in the database).
   ===================================================================== */
const $=(s,e=document)=>e.querySelector(s);let sd=11;const rn=()=>(sd=sd*16807%2147483647)/2147483647;
// ---- DEMO DATA (replace with the repo's data layer) ----
// C = global rule library from the workbook (roles/types). Last two rules
// show non-checkbox inputs (Dropdown, Number) and the Required-to-save flag.
const C=[["Bias determined (W/D structure)","Required"],["HTF FVG","Any of"],["HTF Swing","Any of"],["HTF OB","Any of"],["FVG (m15)","Any of"],["BSL (m15)","Any of"],["SSL (m15)","Any of"],["Equal Swing (m15)","Any of"],["m15 LQ sweep at/near HTF PD array","Required"],["CHoCH on m15 at HTF PD array","Required"],["Taken during impulse","Required"],["No high-impact news (CPI)","Required"],["Consolidating market","Veto"],["2022 Model entry (m5–m2)","Required"],["Failed Auction","Tag"]].map(c=>({n:c[0],r:c[1],t:"Checkbox",q:false}));
C.push({n:"Entry timeframe",r:"Tag",t:"Dropdown",q:true,o:["m5","m3","m2"]},{n:"Risk per trade (%)",r:"Required",t:"Number",q:true});
// PB = playbooks. 'uses' lists which rules each playbook includes.
const PB=[{id:"PB01",name:"Playbook 1 – Reversal Setup",uses:[0,1,2,3,4,5,6,7,8,10,11,12,13,14,15,16],th:"W/D bias → 4H/1H PD array → m15 liquidity sweep → m5–m2 entry.",en:"m5–m2 entry (2022 Model) after the m15 sweep at the PD array",sl:"Define before the forward test",tg:"Assess in Reports › Risk › Target test",iv:"Consolidating market"},{id:"PB02",name:"Playbook 2 – Asia Sweep Fade",uses:[0,8,9,10,11,12,13,16],th:"Fade the Asia high/low sweep into London.",en:"",sl:"",tg:"",iv:""}];
const SY=["EURUSD","GBPUSD","XAUUSD","NQ"],TG=["FOMO / chased","Revenge trade","Moved stop","Exited early","Held loser too long","Oversized","Hesitated / late entry","Other rule break"],EV=["Weekly / Daily","4H / 1H","m15","Entry","Exit"],SE=[["Asia",0],["London",7],["New York",13],["After-hours",21]];
// S = user settings; every threshold used by the UI comes from here.
const S={bal:10000,risk:200,mode:"R only",minN:30,minRow:10,maxDay:5,maxWk:20,follow:1,adhT:.7,streak:3};
const fd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
// ---- BUSINESS RULES: keep these formulas (see header) ----
const rOf=t=>{const k=Math.abs(t.e-t.s);if(!(k>0)||isNaN(t.x)||(t.d=="Long"?t.s>=t.e:t.s<=t.e))return null;return(t.d=="Long"?t.x-t.e:t.e-t.x)/k};
const exc=(t,p)=>{const k=Math.abs(t.e-t.s);return isNaN(p)||!k?null:Math.max(0,(t.d=="Long"?p-t.e:t.e-p)/k)};
const mfe=t=>exc(t,t.o),mae=t=>exc(t,2*t.e-t.n);
// adh = adherence score, veto, outside-playbook and missing-required counts.
const adh=t=>{const p=PB.find(p=>p.id==t.pb);if(!p)return{a:0,veto:0,out:0,req:0,met:0,miss:0};let req=0,met=0,any=0,aT=0,veto=0,out=0,miss=0;C.forEach((c,k)=>{const on=t.ch[k],u=p.uses.includes(k);if(!u){if(on)out++;return}if(c.q&&!on)miss++;if(c.r=="Required"){req++;if(on)met++}else if(c.r=="Any of"){any=1;if(on)aT=1}else if(c.r=="Veto"&&on)veto=1});req+=any;met+=aT;return{a:req?met/req:1,veto,out,req,met,miss}};
const fol=t=>{const a=adh(t);return a.a>=S.follow&&!a.veto&&(!t.tag||t.tag=="None")};
// T = 38 generated demo trades (seeded). Drop this generator in the real app.
const T=[];let dt=new Date(2026,8,14);
for(let i=0;i<38;i++){dt=new Date(+dt+(rn()<.55?1:2)*864e5);while(dt.getDay()%6==0)dt=new Date(+dt+864e5);
const pb=rn()<.75?0:1,d=rn()<.5?"Long":"Short",e=+(1.1+rn()*.01).toFixed(5),k=.0008+rn()*.0007,h=7+Math.floor(rn()*9);
const t={id:i+1,dt:new Date(dt),h,tm:String(h).padStart(2,"0")+":"+String(Math.floor(rn()*60)).padStart(2,"0"),sy:SY[Math.floor(rn()*4)],d,pb:PB[pb].id,ph:i<18?"Backtest":"Forward test",st:rn()<.1?"Missed":"Taken",e,s:+(d=="Long"?e-k:e+k).toFixed(5),sz:.1,fe:8,tag:"None",ev:{},ln:{},sn:{},ch:C.map((c,j)=>PB[pb].uses.includes(j)?(c.t=="Dropdown"?"m5":c.t=="Number"?1:c.r=="Veto"?rn()<.1:rn()<.9):false)};
const a=adh(t);if(rn()<.22)t.tag=TG[Math.floor(rn()*8)];
const w=rn()<.3+.35*a.a-(t.tag!="None"?.12:0)-(a.veto?.2:0),R=w?.9+rn()*2.3:-(.95+rn()*.1),mf=w?R+rn()*.7:rn()*.7,ma=w?rn()*.55:1;
t.x=+(d=="Long"?e+R*k:e-R*k).toFixed(5);t.o=+(d=="Long"?e+mf*k:e-mf*k).toFixed(5);t.n=+(d=="Long"?e-ma*k:e+ma*k).toFixed(5);T.push(t)}
T[T.length-1].sn={Summary:"<b>Win, but I chased this one (FOMO).</b> Next time wait for the retrace.","m15":"Buy-side liquidity swept into the 4H order block.",Entry:"CHoCH on m5, entered on the 2022 Model.",Exit:"Closed into sell-side liquidity."};
const f2=x=>isFinite(x)?x.toFixed(2):"–",sg=x=>(x>0?"+":x<0?"−":"")+Math.abs(x).toFixed(2),pct=x=>(x*100).toFixed(0)+"%",pfm=x=>x==Infinity?"no losses":f2(x),cl=x=>x>0?"pos":x<0?"neg":"";
const mny=r=>(r<0?"−$":"$")+Math.abs(r*S.risk).toLocaleString("en",{maximumFractionDigits:0});
const sum=a=>a.reduce((x,y)=>x+y,0),avg=a=>a.length?sum(a)/a.length:0;
const F={pb:"All",ph:"All",st:"All",a:"",b:""};let rt=location.hash.slice(1)||"dashboard",sel=T.length,es="Summary",vw="page",bd="Playbook",rp="overview",pbs="PB01",CM=new Date(T[T.length-1].dt.getFullYear(),T[T.length-1].dt.getMonth(),1),cd="Playbook";
const flt=()=>T.filter(t=>rOf(t)!=null&&(F.pb=="All"||t.pb==F.pb)&&(F.ph=="All"||t.ph==F.ph)&&(F.st=="All"||t.st==F.st)&&(!F.a||fd(t.dt)>=F.a)&&(!F.b||fd(t.dt)<=F.b)).sort((a,b)=>a.dt-b.dt||a.id-b.id);
// st = statistics for a list of trades (win rate, PF, expectancy, drawdown, t-stat...).
function st(L){const R=L.map(rOf),n=R.length,W=R.filter(r=>r>0),Ls=R.filter(r=>r<0),m=avg(R),v=n>1?Math.sqrt(sum(R.map(r=>(r-m)**2))/(n-1)):0;let eq=0,pk=0,dd=0,eqs=[],ds=[],sw=0,sl=0,mw=0,ml=0;R.forEach(r=>{eq+=r;pk=Math.max(pk,eq);dd=Math.min(dd,eq-pk);eqs.push(eq);ds.push(eq-pk);if(r>0){sw++;sl=0}else if(r<0){sl++;sw=0}else sw=sl=0;mw=Math.max(mw,sw);ml=Math.max(ml,sl)});
return{n,R,w:W.length,l:Ls.length,wr:n?W.length/n:0,net:sum(R),avg:m,pf:Ls.length?sum(W)/-sum(Ls):W.length?Infinity:0,aw:avg(W),al:avg(Ls),dd,eqs,ds,mw,ml,cs:sw||-sl,t:n>2&&v?m/(v/Math.sqrt(n)):0,ad:avg(L.map(t=>adh(t).a)),fo:L.filter(fol).length,mx:Math.max(0,...R),mn:Math.min(0,...R)}}
// vd = verdict text shown in the dashboard banner.
const vd=s=>!s.n?["No trades yet","Log a trade to start"]:s.n<S.minN?["Too early to judge",s.n+" of "+S.minN+" trades logged"]:s.avg>0&&s.pf>1?s.t>=2?["Positive edge, significant","t-stat "+f2(s.t)]:["Positive, not yet significant","t-stat "+f2(s.t)+", needs 2.0"]:["No edge so far","expectancy "+sg(s.avg)+"R"];
const tb=(h,r)=>`<div class="tw"><table><thead><tr>${h.map(x=>`<th>${x}</th>`).join("")}</tr></thead><tbody>${r.map(x=>`<tr>${x.map((c,i)=>`<td${i?' class="nm"':""}>${c}</td>`).join("")}</tr>`).join("")||'<tr><td colspan="9" class="mu">No trades match these filters.</td></tr>'}</tbody></table></div>`;
const grp=(L,fn)=>{const m={};L.forEach(t=>(m[fn(t)]=m[fn(t)]||[]).push(t));return Object.entries(m).map(([k,v])=>[k,st(v)])};
const gt=(L,fn)=>tb(["","Trades","Win rate","Avg R","Profit factor","Adherence"],grp(L,fn).map(([k,s])=>[k+(s.n<S.minRow?' <i class="lo">low sample</i>':""),s.n,pct(s.wr),`<span class="${cl(s.avg)}">${sg(s.avg)}</span>`,pfm(s.pf),pct(s.ad)]));
const ses=t=>SE.filter(s=>s[1]<=t.h).pop()[0],pbn=id=>(PB.find(p=>p.id==id)||{name:id}).name;
const DM={Playbook:t=>pbn(t.pb),Symbol:t=>t.sy,Session:ses,Direction:t=>t.d,Phase:t=>t.ph,Status:t=>t.st,Weekday:t=>t.dt.toLocaleDateString("en",{weekday:"long"})};
// COMPONENT: CumulativeChart - equity in R with drawdown strip underneath (dashboard row of 3, middle).
function chart(s){const w=640,h=190,n=s.eqs.length;if(n<2)return'<p class="mu">Need at least two trades for a curve.</p>';const mx=Math.max(...s.eqs,.5),mn=Math.min(...s.eqs,0),x=i=>20+i*(w-30)/(n-1),y=v=>10+(mx-v)*(h-30)/((mx-mn)||1),dm=Math.min(...s.ds,-.01),dy=v=>h+10+v/dm*40;
const p=s.eqs.map((v,i)=>(i?"L":"M")+x(i)+" "+y(v)).join("");return`<svg viewBox="0 0 ${w} ${h+55}" class="ch" role="img" aria-label="Equity curve in R with drawdown"><line x1="20" x2="${w-10}" y1="${y(0)}" y2="${y(0)}" class="zl"/><path d="${p}L${x(n-1)} ${y(0)}L${x(0)} ${y(0)}Z" class="ar"/><path d="${p}" class="ln2"/><text x="22" y="14" class="tx">peak ${sg(mx)}R</text><path d="${s.ds.map((v,i)=>(i?"L":"M")+x(i)+" "+dy(v)).join("")}L${x(n-1)} ${h+10}L${x(0)} ${h+10}Z" class="dd"/><text x="22" y="${h+54}" class="tx">drawdown, worst ${f2(s.dd)}R</text></svg>`}
// COMPONENT: MonthCalendar - day cells show R and trade count; last column is the week total (dashboard row of 2, right).
function cal(L){const y=CM.getFullYear(),m=CM.getMonth(),off=new Date(y,m,1).getDay(),dn=new Date(y,m+1,0).getDate(),mp={};L.forEach(t=>(mp[fd(t.dt)]=mp[fd(t.dt)]||[]).push(rOf(t)));let h=["Sun","Mon","Tue","Wed","Thu","Fri","Sat","Week"].map(x=>`<span class="hd">${x}</span>`).join("");
for(let r=0;r<Math.ceil((off+dn)/7);r++){let wk=0,wn=0,c="";for(let k=0;k<7;k++){const d=r*7+k-off+1;if(d<1||d>dn){c+="<i></i>";continue}const a=mp[y+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0")];if(a){const s=sum(a);wk+=s;wn+=a.length;c+=`<b class="${s>0?"g":s<0?"r":""}"><small>${d}</small>${sg(s)}R<em>${a.length} trade${a.length>1?"s":""}</em></b>`}else c+=`<i><small>${d}</small></i>`}h+=c+`<u>${wn?"<b>"+sg(wk)+"R</b><em>"+wn+"</em>":""}</u>`}
return`<div class="bar" style="margin-top:0;justify-content:space-between"><h3 style="margin:0">${CM.toLocaleDateString("en",{month:"long",year:"numeric"})}</h3><span><button data-cm="-1" aria-label="Previous month">‹</button> <button data-cm="1" aria-label="Next month">›</button></span></div><div class="cal">${h}</div>`}
// SCREEN: Dashboard. Order of blocks = vertical order on screen (see SCREEN MAP in the header).
// Everything is driven by the filtered trade list flt().
function dash(){const L=flt(),s=st(L),v=vd(s),K=kpis(L,s),X=dx(L,s),A=L.map(adh),dys=grp(L,t=>fd(t.dt)),fl=st(L.filter(fol)),nf=st(L.filter(t=>!fol(t)));
const k=(a,b,c,x)=>`<div class="card k"><span>${a}</span><b class="${x||""}">${b}</b><span>${c}</span></div>`;
const al=[];if(s.cs<=-S.streak)al.push("Losing streak of "+-s.cs+": step back");const dv=dys.filter(d=>d[1].n>S.maxDay).length;if(dv)al.push(dv+" day(s) over the "+S.maxDay+"-trade limit");const vt=A.filter(a=>a.veto).length;if(vt)al.push(vt+" trade(s) with a veto ticked");const ms=L.filter(t=>t.tag!="None").length;if(ms)al.push(ms+" trade(s) with a mistake tag");
const cc=C.map((c,j)=>[c,j]).filter(([c])=>c.t=="Checkbox").map(([c,j])=>{const w=st(L.filter(t=>t.ch[j])),o=st(L.filter(t=>!t.ch[j]));return w.n?[c,w,o]:null}).filter(Boolean);
const tg=[1,1.5,2,3].map(x=>{const m=L.filter(t=>mfe(t)!=null),p=m.length?m.filter(t=>mfe(t)>=x).length/m.length:0;return[x+"R",m.length,pct(p),`<span class="${cl(p*x-(1-p))}">${sg(p*x-(1-p))}R</span>`]});
return`<h2>Dashboard</h2><p class="mu" style="margin:0">Does this playbook pay, and do you follow it?</p>
<div class="bar">${sel1("pb","Playbook",["All",...PB.map(p=>p.id)],F.pb,id=>id=="All"?"All playbooks":pbn(id))}${sel1("ph","Phase",["All","Backtest","Forward test"],F.ph)}${sel1("st","Status",["All","Taken","Missed"],F.st)}<label>From <input type="date" data-flt="a" value="${F.a}"></label><label>To <input type="date" data-flt="b" value="${F.b}"></label></div>
<div class="card hero sm"><div><span class="mu">Verdict on ${L.length} counted of ${T.length} logged trades</span><h2>${v[0]}</h2><span class="mu">${v[1]}</span></div><div><span class="mu">Sample size</span><div class="pg"><i style="width:${Math.min(100,s.n/S.minN*100)}%"></i></div><span class="mu">${s.n} of ${S.minN} trades for a verdict</span></div></div>
<div class="al">${al.map(a=>`<span>${a}</span>`).join("")}</div>
<div class="k5">${K.net}${K.win}${K.pf}${K.day}${K.awl}</div>
<div class="g3c">${expc(s)}<div class="card"><h3>Cumulative R</h3>${chart(s)}</div><div class="card"><h3>Net daily R</h3>${bars(X.dv)}</div></div>
<div class="g2b"><div class="card"><h3>Recent trades</h3><div class="tw"><table class="tv"><thead><tr><th>Date</th><th>Symbol</th><th>Net R</th></tr></thead><tbody>${X.rec.map(t=>`<tr data-sel="${t.id}" tabindex="0"><td>${fd(t.dt)}</td><td>${t.sy}</td><td class="${cl(rOf(t))}">${sg(rOf(t))}R</td></tr>`).join("")}</tbody></table></div></div><div class="card">${cal(L)}</div></div>
<h2 style="margin:26px 0 0;font-size:18px">Playbook analysis</h2>
<div class="g2"><div class="card"><h3>Does discipline pay?</h3>${tb(["","Trades","Win rate","Avg R","Profit factor"],[["Plan followed",fl.n,pct(fl.wr),sg(fl.avg),pfm(fl.pf)],["Plan not followed",nf.n,pct(nf.wr),sg(nf.avg),pfm(nf.pf)]])}<h3 style="margin-top:16px">Cost of mistakes</h3>${gt(L,t=>t.tag)}</div>
<div class="card"><h3>Which concept carries the edge?</h3><p class="mu" style="margin:0 0 8px">Avg R with the box ticked vs. not ticked.</p>${cc.map(([c,w,o])=>{const d=w.avg-(o.n?o.avg:0),wd=Math.min(50,Math.abs(d)*25);return`<div style="display:grid;grid-template-columns:1fr 110px 44px;gap:8px;align-items:center;margin-bottom:6px"><span>${c.n} <span class="mu">${c.r} · n ${w.n}</span></span><div class="dv"><s class="${d<0?"n":""}" style="${d<0?"right":"left"}:50%;width:${wd}%"></s></div><span class="nm ${cl(d)}">${o.n?sg(d):"–"}</span></div>`}).join("")}</div></div>
<div class="g2"><div class="card"><div class="tabs">${Object.keys(DM).map(x=>`<button data-bd="${x}" class="${x==bd?"on":""}">${x}</button>`).join("")}</div>${gt(L,DM[bd])}</div><div class="card"><h3>Target test</h3><p class="mu" style="margin:0 0 8px">How often MFE reached a fixed target. Optimistic upper bound.</p>${tb(["Target","With MFE","Reached","Est. expectancy"],tg)}</div></div>`}
const sel1=(k,l,o,v,f=x=>x)=>`<label>${l} <select data-flt="${k}">${o.map(x=>`<option value="${x}" ${x==v?"selected":""}>${f(x)}</option>`).join("")}</select></label>`;
const cur=()=>T.find(t=>t.id==sel);
// COMPONENT: LiveResult - R, $, MAE, MFE, capture, rules met, adherence bar. Top of the left column in modal and the Stats tab.
function live(t){const r=rOf(t),a=adh(t),m=mfe(t),e=mae(t),why=r==null?"Excluded from stats: enter entry, a stop on the correct side, and exit.":"Counted in stats.";
return`<div class="live"><span class="mu">Result</span><br><b class="${r==null?"":cl(r)}">${r==null?"–":sg(r)+"R"}</b> <span class="mu">${r==null?"":mny(r)}</span><div class="two" style="margin-top:8px"><span>MAE ${e==null?"–":f2(e)+"R"}</span><span>MFE ${m==null?"–":f2(m)+"R"}</span><span>Capture ${r>0&&m?pct(r/m):"–"}</span><span>Rules ${a.met}/${a.req}</span></div><div class="pg"><i style="width:${a.a*100}%;background:${a.a>=S.follow?"var(--gn)":"var(--rd)"}"></i></div><span class="mu">Adherence ${pct(a.a)} ${a.veto?"· veto ticked":""} ${a.miss?"· "+a.miss+" required field(s) empty":""}</span><p class="mu" style="margin:8px 0 0">${why}</p></div>`}
// COMPONENT: ChecklistItem - checkbox/dropdown/number/text by rule type. States: green ok, red missing required,
// dark red veto, amber outside playbook. Required-to-save shows a red label when empty.
function item(t,k,u){const c=C[k],v=t.ch[k],mis=c.q&&!v&&u;if(c.t=="Checkbox"){const cls=!u?(v?"out":""):c.r=="Veto"?(v?"veto":""):c.r=="Tag"?(v?"tag on":"tag"):v?"ok":c.r=="Required"?"miss":"";return`<label class="ck ${cls}"><input type="checkbox" data-k="${k}" ${v?"checked":""}>${c.n}${!u&&v?"<em>not in this playbook</em>":c.q&&!v?"<em>required to save</em>":c.r=="Required"&&!v?"<em>required</em>":""}</label>`}
const inp=c.t=="Dropdown"?`<select data-k="${k}"><option value="">Choose…</option>${c.o.map(o=>`<option ${v==o?"selected":""}>${o}</option>`).join("")}</select>`:`<input data-k="${k}" type="${c.t=="Number"?"number":"text"}" value="${v||""}">`;return`<label class="fl">${c.n}${mis?' <em style="color:var(--rd);font-style:normal">required to save</em>':""}${inp}</label>`}
const gauge=f=>`<svg viewBox="0 0 100 56" aria-hidden="true"><path d="M10 50A40 40 0 0 1 90 50" fill="none" stroke="var(--rd)" stroke-width="9"/><path d="M10 50A40 40 0 0 1 90 50" fill="none" stroke="var(--gn)" stroke-width="9" stroke-dasharray="${(125.66*f).toFixed(1)} 200"/></svg>`,
ring=f=>`<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="32" fill="none" stroke="var(--rd)" stroke-width="9"/><circle cx="40" cy="40" r="32" fill="none" stroke="var(--gn)" stroke-width="9" stroke-dasharray="${(201*f).toFixed(1)} 201" transform="rotate(-90 40 40)"/></svg>`,
spark=s=>{const n=s.eqs.length;if(n<2)return"";const mx=Math.max(...s.eqs,0),mn=Math.min(...s.eqs,0);return`<svg class="sp" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><path d="${s.eqs.map((v,i)=>(i?"L":"M")+(i*100/(n-1)).toFixed(1)+" "+(32-(v-mn)/((mx-mn)||1)*30).toFixed(1)).join("")}" fill="none" stroke="var(--gn)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`};
// COMPONENT: KpiCards - net, win, pf, day, awl. Dashboard uses all 5; Journal uses 4 (no Day win %).
function kpis(L,s){const dy=grp(L,t=>fd(t.dt)),dw=dy.filter(d=>d[1].net>0).length,dl=dy.filter(d=>d[1].net<0).length,ab=Math.abs(s.al),kc=(a,b,c,g)=>`<div class="card kc"><div><span class="mu">${a}</span><b>${b}</b><span class="mu">${c}</span></div>${g}</div>`;
return{net:`<div class="card"><span class="mu">Net P/L</span><span class="cnt">${s.n}</span><div class="k"><b class="${cl(s.net)}">${mny(s.net)}</b><span>${sg(s.net)}R</span></div>${spark(s)}</div>`,win:kc("Trade win %",pct(s.wr),s.w+"W · "+s.l+"L",gauge(s.wr)),pf:kc("Profit factor",pfm(s.pf),"gross win ÷ gross loss",ring(s.pf==Infinity?1:s.pf/(1+s.pf))),day:kc("Day win %",dw+dl?pct(dw/(dw+dl)):"–",dw+"W · "+dl+"L days",gauge(dw+dl?dw/(dw+dl):0)),
awl:`<div class="card"><span class="mu">Avg win/loss trade</span><div class="kc"><b style="font-size:26px">${ab?f2(s.aw/ab):"–"}</b><div style="flex:1"><div class="wl"><i style="width:${s.aw+ab?s.aw/(s.aw+ab)*100:50}%"></i></div><div class="mu" style="display:flex;justify-content:space-between"><span class="pos">${sg(s.aw)}R</span><span class="neg">${sg(s.al)}R</span></div></div></div></div>`}}
function dx(L,s){const dv=grp(L,t=>fd(t.dt)).sort((a,b)=>a[0]<b[0]?-1:1).map(d=>d[1].net),c=x=>Math.max(0,Math.min(100,x||0)),sc=[c(s.wr/.6*100),c((s.pf==Infinity?3:s.pf)/3*100),c(s.al?Math.abs(s.aw/s.al)/3*100:0),c(s.dd?s.net/-s.dd/3*100:s.net>0?100:0),c(100+s.dd*10),c(s.ad*100)];return{dv,sc,scr:Math.round(avg(sc)),rec:[...L].reverse().slice(0,8)}}
// COMPONENT: TradeExpectancyCard - headline R per trade, formula, winners-add vs losers-take bars, next-100 projection, break-even win rate.
function expc(s){if(!s.n)return'<div class="card"><h3>Trade expectancy</h3><p class="mu">No trades yet.</p></div>';const w=s.wr,l=1-w,aw=s.aw,al=Math.abs(s.al),cw=w*aw,cx=l*al,mx=Math.max(cw,cx,.01),bar=(lab,v,c)=>`<div style="display:grid;grid-template-columns:92px 1fr 56px;gap:8px;align-items:center;margin-bottom:6px"><span class="mu">${lab}</span><div class="dv" style="min-width:0"><s style="left:0;width:${v/mx*100}%;background:${c}"></s></div><span class="nm">${sg(c=="var(--gn)"?v:-v)}R</span></div>`;
return`<div class="card"><h3>Trade expectancy</h3><b class="${cl(s.avg)}" style="font-size:38px;letter-spacing:-.02em">${sg(s.avg)}R</b><span class="mu"> per trade · ${mny(s.avg)}</span><p class="mu" style="margin:6px 0 14px">(${pct(w)} × ${sg(aw)}R) − (${pct(l)} × ${f2(al)}R)</p>${bar("Winners add",cw,"var(--gn)")}${bar("Losers take",cx,"var(--rd)")}<div class="two" style="margin-top:12px"><span class="mu">Next 100 trades<br><b class="${cl(s.avg)}">${sg(s.avg*100)}R</b></span><span class="mu">Break-even win rate<br><b>${al+aw?pct(al/(al+aw)):"–"}</b></span></div></div>`}
function radar(sc){const ax=["Win %","Profit factor","Avg win/loss","Recovery","Drawdown","Discipline"],pt=(i,v)=>{const a=-Math.PI/2+i*Math.PI/3;return[(110+Math.cos(a)*72*v/100).toFixed(1),(100+Math.sin(a)*72*v/100).toFixed(1)]};
return`<svg viewBox="0 0 220 200" class="ch" role="img" aria-label="Edge score radar">${[100,66,33].map(r=>`<polygon points="${ax.map((_,i)=>pt(i,r).join(",")).join(" ")}" fill="none" stroke="var(--ln)"/>`).join("")}<polygon points="${sc.map((v,i)=>pt(i,v).join(",")).join(" ")}" fill="var(--acs)" fill-opacity=".8" stroke="var(--ac)" stroke-width="2"/>${ax.map((a,i)=>{const[x,y]=pt(i,125);return`<text x="${x}" y="${y}" class="tx" text-anchor="middle">${a}</text>`}).join("")}</svg>`}
function bars(dv){const n=dv.length;if(!n)return"";const mx=Math.max(...dv.map(Math.abs),.5),w=640,h=170,bw=(w-30)/n;return`<svg viewBox="0 0 ${w} ${h}" class="ch" role="img" aria-label="Net daily R"><line x1="20" x2="${w-10}" y1="${h/2}" y2="${h/2}" class="zl"/>${dv.map((v,i)=>{const bh=Math.abs(v)/mx*(h/2-6);return`<rect x="${22+i*bw}" y="${v>=0?h/2-bh:h/2}" width="${Math.max(2,bw-4)}" height="${bh}" rx="2" fill="${v>=0?"var(--gn)":"var(--rd)"}"/>`}).join("")}</svg>`}
const stp=t=>{const r=rOf(t);return t.st=="Missed"?'<span class="pill m">MISSED</span>':r==null?'<span class="pill n">DRAFT</span>':r>0?'<span class="pill g">WIN</span>':r<0?'<span class="pill r">LOSS</span>':'<span class="pill m">BE</span>'};
const fb=()=>`<div class="bar">${sel1("pb","Playbook",["All",...PB.map(p=>p.id)],F.pb,id=>id=="All"?"All playbooks":pbn(id))}${sel1("ph","Phase",["All","Backtest","Forward test"],F.ph)}${sel1("st","Status",["All","Taken","Missed"],F.st)}<label>From <input type="date" data-flt="a" value="${F.a}"></label><label>To <input type="date" data-flt="b" value="${F.b}"></label></div>`;
// SCREEN: Journal / Trade view - KPI row, then table. Row click -> side panel (ov = {m:'drawer'}).
function tvw(){const L=flt(),s=st(L),K=kpis(L,s),rows=T.filter(t=>(F.pb=="All"||t.pb==F.pb)&&(F.ph=="All"||t.ph==F.ph)&&(F.st=="All"||t.st==F.st)&&(!F.a||fd(t.dt)>=F.a)&&(!F.b||fd(t.dt)<=F.b)).sort((a,b)=>b.dt-a.dt||b.id-a.id);
return`<div class="bar" style="justify-content:space-between"><div><h2>Trade view</h2><span class="mu">Click a trade to open its screenshots, notes and checklist.</span></div><button class="pr" data-new="1">+ Add trade</button></div>${fb()}<div class="k5">${K.net}${K.pf}${K.win}${K.awl}</div>
<div class="card" style="margin-top:14px;padding:6px 10px"><div class="tw"><table class="tv"><thead><tr><th>Open date</th><th>Symbol</th><th>Status</th><th>Playbook</th><th>Entry</th><th>Exit</th><th>Net R</th><th>Net $</th><th>Adherence</th><th>Flags</th><th>Notes</th></tr></thead><tbody>${rows.map(t=>{const r=rOf(t),a=adh(t),fg=a.veto+(t.tag!="None"?1:0)+a.miss,hn=Object.values(t.sn).some(x=>x)||Object.values(t.ev).some(x=>x.length);return`<tr data-sel="${t.id}" tabindex="0"><td>${fd(t.dt)}</td><td>${t.sy} ${t.d=="Long"?"▲":"▼"}</td><td>${stp(t)}</td><td>${t.pb}</td><td>${isNaN(t.e)?"–":t.e}</td><td>${isNaN(t.x)?"–":t.x}</td><td class="${cl(r)}">${r==null?"–":sg(r)+"R"}</td><td class="${cl(r)}">${r==null?"–":mny(r)}</td><td><span class="sb"><i style="width:${a.a*100}%;background:${a.a>=S.follow?"var(--gn)":"var(--rd)"}"></i></span>${pct(a.a)}</td><td>${fg||"–"}</td><td>${hn?"▤":""}</td></tr>`}).join("")||'<tr><td colspan="11" class="mu">No trades match these filters.</td></tr>'}</tbody></table></div></div>`}
const hb=t=>`<div class="card bar" style="margin:12px 0 0"><select data-f="sy" style="width:105px">${[...SY,"ES","BTCUSD","AAPL"].map(o=>`<option ${o==t.sy?"selected":""}>${o}</option>`).join("")}</select><div class="sg">${["Long","Short"].map(o=>`<button data-dir="${o}" class="${o==t.d?"on":""}">${o}</button>`).join("")}</div><input type="date" data-f="dt" value="${fd(t.dt)}"><input type="time" data-f="tm" value="${t.tm}"><select data-f="pb">${PB.map(o=>`<option value="${o.id}" ${o.id==t.pb?"selected":""}>${o.name}</option>`).join("")}</select><select data-f="ph">${["Backtest","Forward test"].map(o=>`<option ${o==t.ph?"selected":""}>${o}</option>`).join("")}</select><select data-f="st">${["Taken","Missed"].map(o=>`<option ${o==t.st?"selected":""}>${o}</option>`).join("")}</select></div>`;
function stats(t){const fi=(l,f)=>`<label class="fl">${l}<input type="number" step="any" data-f="${f}" value="${isNaN(t[f])?"":t[f]}"></label>`;return`<div id="live">${live(t)}</div><div class="two">${fi("Entry price","e")}${fi("Initial stop (1R)","s")}${fi("Exit price","x")}${fi("Size","sz")}${fi("MAE price","n")}${fi("MFE price","o")}</div>${fi("Fees + slippage","fe")}<label class="fl">Mistake tag<select data-f="tag">${["None",...TG].map(o=>`<option ${o==t.tag?"selected":""}>${o}</option>`).join("")}</select></label>`}
function chk(t){const p=PB.find(p=>p.id==t.pb)||PB[0],RD={Required:"must be present","Any of":"need at least one",Veto:"breaks the playbook if present",Tag:"descriptive only"};
return`<h3>Playbook checklist</h3><span class="mu">${p.name}</span>${["Required","Any of","Veto","Tag"].map(r=>{const ks=C.map((c,k)=>k).filter(k=>C[k].r==r&&p.uses.includes(k));return ks.length?`<div class="gl">${r} <span>${RD[r]}${r=="Any of"?" · "+ks.filter(k=>t.ch[k]).length+" ticked":""}</span></div><div class="cg">${ks.map(k=>item(t,k,1)).join("")}</div>`:""}).join("")}<details style="margin-top:10px"><summary class="mu">Concepts outside this playbook</summary><div class="cg" style="margin-top:6px">${C.map((c,k)=>k).filter(k=>!p.uses.includes(k)).map(k=>item(t,k,0)).join("")}</div></details>`}
// COMPONENT: SidePanel (drawer) - header, net-result strip, tabs Notes | Stats | Playbook. Shares stats(), chk(), evh() with the modal.
function drawH(t){const r=rOf(t),a=adh(t),tabs=["Notes","Stats","Playbook"],body=ov.tab=="Stats"?`<div class="card">${stats(t)}</div>`:ov.tab=="Playbook"?`<div class="card">${chk(t)}</div>`:`<div class="card" id="evc">${evh(t)}</div>`;
return`<div class="oh"><button data-nv="-1" aria-label="Newer trade">‹</button><button data-nv="1" aria-label="Older trade">›</button><h2>${t.sy}</h2><span class="pill n">${t.d.toUpperCase()}</span>${stp(t)}<span class="mu">${fd(t.dt)} ${t.tm} · ${t.ph}</span><span class="x"><button data-edit="1">Edit trade</button> <button data-close="1">Close</button></span></div><div class="np ${r<0?"l":""}"><span class="mu">NET RESULT</span><br><b class="${cl(r)}">${r==null?"–":sg(r)+"R"}</b> <span class="mu">${r==null?"enter prices to count this trade":mny(r)+" · adherence "+pct(a.a)+" · rules "+a.met+"/"+a.req}</span></div><div class="tabs">${tabs.map(x=>`<button data-ot="${x}" class="${x==ov.tab?"on":""}">${x}</button>`).join("")}</div>${body}`}
// COMPONENT: TradeEditorModal - add/edit layout: selector bar, left column (stats + checklist), right column (evidence and notes).
const modalH=t=>`<div class="oh"><h2>${ov.nw?"Add trade":"Edit trade"}</h2><span class="mu">Unfinished trades stay out of the stats until prices are filled.</span><span class="x"><button class="pr" data-save="1">Save trade</button> <button data-close="1" aria-label="Close">×</button></span></div>${hb(t)}<div class="eg" style="margin-top:12px"><aside class="card">${stats(t)}<hr style="border:0;border-top:1px solid var(--ln);margin:6px 0 12px">${chk(t)}</aside><section><div class="card" id="evc">${evh(t)}</div></section></div>`;
let ov=null;
function ovH(){if(!ov)return"";const t=cur();return ov.m=="modal"?`<div class="bd mid" data-bd2><div class="md" role="dialog" aria-modal="true" aria-label="Trade editor">${modalH(t)}</div></div>`:`<div class="bd" data-bd2><div class="dw" role="dialog" aria-modal="true" aria-label="Trade preview">${drawH(t)}</div></div>`}
function renderOv(){const o=document.querySelector("#ov .dw,#ov .md"),y=o?o.scrollTop:0;$("#ov").innerHTML=ovH();fillNotes();const n=document.querySelector("#ov .dw,#ov .md");if(n)n.scrollTop=y}
// ---- EVIDENCE AND NOTES (shared by side panel Notes tab and Add/Edit modal) ----
// SEC = section order. Summary + 3 timeframes stack full width; Entry and Exit are side by side in 'Whole page' view.
// secH = one section (images, paste/drop zone, note, TradingView link). evh = whole card with the view toggle.
const SEC=["Summary",...EV],HR='<hr style="border:0;border-top:1px solid var(--ln);margin:6px 0 12px">';
function secH(t,s){const im=t.ev[s]||[];return`<div class="sec ${s==es?"act":""}" data-sec="${s}"><h3>${s}</h3><div class="imgs">${im.map((u,i)=>`<figure><img src="${u}" alt="${s} screenshot ${i+1}"><button data-rm="${s}|${i}" aria-label="Remove image ${i+1}">×</button></figure>`).join("")}</div><div class="pz ${im.length?"sm":""}" tabindex="0" data-sec="${s}"><span>${im.length?"Add another image: click, then Ctrl+V, or drop":"Click here, then Ctrl+V to paste screenshots, or drop images"}</span></div><div class="sn" contenteditable="true" data-sn="${s}" data-ph="Note for ${s}…"></div><label class="fl">TradingView link<input data-ln="${s}" value="${t.ln[s]||""}" placeholder="https://www.tradingview.com/x/…"></label></div>`}
function evh(t){const tl=[["bold","B"],["insertUnorderedList","• List"],["formatBlock:h3","Heading"],["formatBlock:blockquote","Quote"],["insertText:☐ ","☐ Check"]].map(([c,l])=>`<button data-cmd="${c}">${l}</button>`).join(""),dot=s=>(t.ev[s]||[]).length||t.sn[s]||t.ln[s]?" ●":"";
const body=vw=="page"?["Summary","Weekly / Daily","4H / 1H","m15"].map(s=>secH(t,s)).join(HR)+HR+`<div class="col2">${secH(t,"Entry")}${secH(t,"Exit")}</div>`:secH(t,es);
return`<div class="bar" style="margin-top:0;justify-content:space-between"><h3 style="margin:0">Evidence and notes</h3><div class="sg">${[["page","Whole page"],["tabs","By timeframe"]].map(([k,l])=>`<button data-vw="${k}" class="${k==vw?"on":""}">${l}</button>`).join("")}</div></div>${vw=="tabs"?`<div class="tabs">${SEC.map(s=>`<button data-es="${s}" class="${s==es?"on":""}">${s}${dot(s)}</button>`).join("")}</div>`:""}<div class="tl">${tl}</div>${body}`}
function fillNotes(){const t=cur();document.querySelectorAll("[data-sn]").forEach(n=>n.innerHTML=t.sn[n.dataset.sn]||"")}
function renderEv(){$("#evc").innerHTML=evh(cur());fillNotes()}

// SCREEN: Reports - tabs Overview, Market behaviour, Risk, Compare.
function rep(){const L=flt(),s=st(L),dy=Object.values(Object.fromEntries(grp(L,t=>fd(t.dt)).map(([k,v])=>[k,v.net]))),W=L.filter(t=>rOf(t)>0),Lo=L.filter(t=>rOf(t)<0),m=a=>avg(a.map(x=>x).filter(x=>x!=null));
const rows=[["Net P/L",mny(s.net)],["Total R",sg(s.net)+"R"],["Trades",s.n],["Win rate",pct(s.wr)],["Winners / losers",s.w+" / "+s.l],["Average winner",sg(s.aw)+"R"],["Average loser",sg(s.al)+"R"],["Largest win",sg(s.mx)+"R"],["Largest loss",sg(s.mn)+"R"],["Profit factor",pfm(s.pf)],["Expectancy",sg(s.avg)+"R"],["Max win streak",s.mw],["Max loss streak",s.ml],["Trading days",dy.length],["Winning / losing days",dy.filter(x=>x>0).length+" / "+dy.filter(x=>x<0).length],["Best / worst day",sg(Math.max(0,...dy))+" / "+sg(Math.min(0,...dy))+"R"],["Avg MAE of winners",f2(m(W.map(mae)))+"R"],["Avg MFE of winners",f2(m(W.map(mfe)))+"R"],["Avg MFE of losers",f2(m(Lo.map(mfe)))+"R"],["Winners capture",pct(avg(W.filter(t=>mfe(t)>0).map(t=>rOf(t)/mfe(t))))]];
const body={overview:`<div class="card"><h3>Your stats</h3><div class="st">${rows.map(([a,b])=>`<div><span class="mu">${a}</span><b>${b}</b></div>`).join("")}</div></div>`,
time:`<div class="g2" style="grid-template-columns:1fr 1fr"><div class="card"><h3>By session</h3>${gt(L,ses)}</div><div class="card"><h3>By weekday</h3>${gt(L,DM.Weekday)}</div></div>`,
risk:`<div class="g2" style="grid-template-columns:1fr 1fr"><div class="card"><h3>Adherence bands</h3>${gt(L,t=>{const a=adh(t).a;return a>=1?"100% of rules":a>=.75?"75–99%":a>=.5?"50–74%":"Below 50%"})}</div><div class="card"><h3>Drawdown</h3>${chart(s)}</div></div>`,
compare:`<div class="card"><div class="tabs">${Object.keys(DM).map(x=>`<button data-cd="${x}" class="${x==cd?"on":""}">${x}</button>`).join("")}</div>${gt(L,DM[cd])}</div>`};
return`<h2>Reports</h2><p class="mu" style="margin:0">Same filters as the dashboard. Currently ${L.length} trades.</p><div class="tabs" style="margin-top:14px">${[["overview","Overview"],["time","Market behaviour"],["risk","Risk"],["compare","Compare"]].map(([k,l])=>`<button data-rp="${k}" class="${k==rp?"on":""}">${l}</button>`).join("")}</div>${body[rp]}`}
// SCREEN: Playbooks - playbook tabs, written rules, rules table grouped by role with performance columns.
function pbv(){const p=PB.find(x=>x.id==pbs),L=T.filter(t=>t.pb==p.id&&rOf(t)!=null).sort((a,b)=>a.dt-b.dt),v=vd(st(L)),RD={Required:"must be present","Any of":"at least one of the group",Veto:"breaks the playbook if present",Tag:"descriptive only"};
const wf=(l,f)=>`<label class="fl">${l}<textarea rows="2" data-pf="${f}">${p[f]}</textarea></label>`;
const rows=["Required","Any of","Veto","Tag"].map(r=>`<tr class="gh"><td colspan="9"><b>${r}</b> <span class="mu">${RD[r]}</span></td></tr>`+C.map((c,k)=>k).filter(k=>C[k].r==r).map(k=>{const c=C[k],u=p.uses.includes(k),w=st(L.filter(t=>t.ch[k]));return`<tr class="${u?"":"off"}"><td><input class="ni" data-nm="${k}" value="${c.n}" aria-label="Rule name"></td><td><input type="checkbox" data-use="${k}" ${u?"checked":""} aria-label="Used"></td><td><div class="sg">${["Required","Any of","Tag","Veto"].map(o=>`<button data-role="${k}|${o}" class="${o==c.r?"on":""}">${o}</button>`).join("")}</div></td><td><select data-ty="${k}" style="width:105px">${["Checkbox","Dropdown","Number","Text","Link"].map(o=>`<option ${o==c.t?"selected":""}>${o}</option>`).join("")}</select></td><td><input type="checkbox" data-q="${k}" ${c.q?"checked":""} aria-label="Required to save"></td><td class="nm">${L.length?pct(L.filter(t=>t.ch[k]).length/L.length):"–"}</td><td class="nm ${cl(w.net)}">${w.n?sg(w.net)+"R":"–"}</td><td class="nm">${w.n?pfm(w.pf):"–"}</td><td class="nm">${w.n?pct(w.wr):"–"}</td></tr>`}).join("")).join("");
return`<h2>Playbooks</h2><p class="mu" style="margin:0">Define each setup once. The journal checklist is built from it.</p><div class="tabs" style="margin-top:14px">${PB.map(x=>`<button data-pb="${x.id}" class="${x.id==pbs?"on":""}">${x.name}</button>`).join("")}<button data-npb="1">+ New playbook</button></div>
<div class="card"><div class="two"><div><h3>${p.name}</h3><span class="mu">${v[0]} · ${v[1]}</span></div><label class="fl">Thesis<textarea rows="2" data-pf="th">${p.th}</textarea></label></div><div class="two">${wf("Entry trigger","en")}${wf("Stop-loss rule","sl")}${wf("Target / exit rule","tg")}${wf("Invalidation","iv")}</div></div>
<div class="card" style="margin-top:14px"><div class="bar" style="margin-top:0;justify-content:space-between"><h3 style="margin:0">Rules</h3><button data-add="1">+ Create new rule</button></div><div class="tw"><table><thead><tr><th>Rule</th><th>Used</th><th>Role</th><th>Input</th><th>Required to save</th><th>Follow rate</th><th>Net R</th><th>Profit factor</th><th>Win rate</th></tr></thead><tbody>${rows}</tbody></table></div></div>`}
// SCREEN: Settings.
function setv(){const f=(l,k,h)=>`<label class="fl">${l}<input type="number" step="any" data-set="${k}" value="${S[k]}"><span>${h}</span></label>`;return`<h2>Settings</h2><div class="card" style="margin-top:14px;max-width:760px"><label class="fl">P/L mode<select data-set="mode">${["R only","Currency P/L"].map(o=>`<option ${o==S.mode?"selected":""}>${o}</option>`).join("")}</select><span>R only: log prices, R is computed. Currency P/L: uses size, fees and contract value.</span></label><div class="two">${f("Starting balance","bal","Base for equity and return %")}${f("Assumed risk per trade","risk","What 1R is worth in R-only mode")}${f("Min. trades for a verdict","minN","Fewer shows Too early")}${f("Min. trades per row","minRow","Smaller rows get a low sample flag")}${f("Max trades per day","maxDay","Overtrading limit")}${f("Max trades per week","maxWk","Weekly limit")}${f("Plan followed at adherence","follow","1 = every required rule")}${f("Adherence target","adhT","Shown green when met")}${f("Losing-streak alert","streak","Consecutive losses")}</div><h3>Sessions (start hour)</h3><div class="al" style="margin:0 0 12px">${SE.map(s=>`<span style="background:var(--acs);color:var(--ac)">${s[0]} ${s[1]}:00</span>`).join("")}</div><h3>Mistake tags</h3><div class="al" style="margin:0">${TG.map(s=>`<span style="background:var(--bg);color:var(--ink)">${s}</span>`).join("")}</div></div>`}
// ---- APP SHELL: nav + current screen + overlay. Hash routing (#dashboard, #journal, ...). ----
function render(){const N=[["dashboard","Dashboard"],["journal","Journal"],["reports","Reports"],["playbooks","Playbooks"],["settings","Settings"]];$("#nv").innerHTML=`<h1>Edge <span>Ledger</span></h1>${N.map(([k,l])=>`<a href="#${k}" class="${k==rt?"on":""}">${l}</a>`).join("")}<button data-theme="1">Light / dark</button>`;
$("#mn").innerHTML={dashboard:dash,journal:tvw,reports:rep,playbooks:pbv,settings:setv}[rt]();renderOv()}
addEventListener("hashchange",()=>{rt=location.hash.slice(1)||"dashboard";ov=null;render()});
// ---- EVENTS: one delegated listener per type, driven by data-* attributes.
// Buttons that carry only a flag use data-x="1" (an empty attribute value is falsy in JS).
document.addEventListener("click",e=>{if(e.target.matches&&e.target.matches("[data-bd2]")){ov=null;render();return}const b=e.target.closest("button,[data-sel]");if(!b)return;const d=b.dataset;
if(d.theme){const r=document.documentElement;r.dataset.theme=(r.dataset.theme||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"))=="dark"?"light":"dark";return}
if(d.cmd){const[c,v]=d.cmd.split(":");document.execCommand(c,false,v);const n=document.activeElement.closest&&document.activeElement.closest("[data-sn]");if(n)cur().sn[n.dataset.sn]=n.innerHTML;return}
if(d.vw){vw=d.vw;renderEv();return}if(d.es){es=d.es;renderEv();return}
if(d.rm){const[s,i]=d.rm.split("|");cur().ev[s].splice(+i,1);renderEv();return}
if(d.close||d.save){ov=null;render();return}if(d.edit){ov.m="modal";render();return}if(d.ot){ov.tab=d.ot;render();return}if(d.nv){const q=T.map(t=>t.id).reverse(),i=q.indexOf(sel)+ +d.nv;if(q[i]){sel=q[i];render()}return}if(d.sel){sel=+d.sel;ov={m:"drawer",tab:"Notes"}}else if(d.es)es=d.es;else if(d.dir)cur().d=d.dir;else if(d.bd)bd=d.bd;else if(d.cd)cd=d.cd;else if(d.rp)rp=d.rp;else if(d.pb)pbs=d.pb;else if(d.cm)CM=new Date(CM.getFullYear(),CM.getMonth()+ +d.cm,1);
else if(d.role){const[k,r]=d.role.split("|");C[k].r=r}
else if(d.add){C.push({n:"New rule",r:"Tag",t:"Checkbox",q:false});T.forEach(t=>t.ch.push(false))}
else if(d.npb){const id="PB0"+(PB.length+1);PB.push({id,name:"Playbook "+(PB.length+1)+" – untitled",uses:[],th:"",en:"",sl:"",tg:"",iv:""});pbs=id}
else if(d.new){const l=T[T.length-1];T.push({id:l.id+1,dt:new Date(),h:9,tm:"09:00",sy:"EURUSD",d:"Long",pb:PB[0].id,ph:"Forward test",st:"Taken",e:NaN,s:NaN,x:NaN,sz:.1,fe:0,n:NaN,o:NaN,tag:"None",ev:{},ln:{},sn:{},ch:C.map(()=>false)});sel=l.id+1;ov={m:"modal",nw:1}}else return;render()});
document.addEventListener("mousedown",e=>{if(e.target.closest("[data-cmd]"))e.preventDefault()});
document.addEventListener("input",e=>{const x=e.target,t=ov?cur():0;
if(x.dataset.sn!=null){t.sn[x.dataset.sn]=x.innerHTML;return}if(x.dataset.ln!=null){t.ln[x.dataset.ln]=x.value;return}
if(x.dataset.f&&x.type=="number"){t[x.dataset.f]=parseFloat(x.value);$("#live").innerHTML=live(t);return}
if(x.dataset.nm){C[x.dataset.nm].n=x.value}if(x.dataset.pf){PB.find(p=>p.id==pbs)[x.dataset.pf]=x.value}});
document.addEventListener("change",e=>{const x=e.target,d=x.dataset,t=ov?cur():0;
if(d.flt){F[d.flt]=x.value}else if(d.set){S[d.set]=x.type=="number"?parseFloat(x.value):x.value}
else if(d.k!=null){t.ch[d.k]=x.type=="checkbox"?x.checked:x.type=="number"?parseFloat(x.value)||"":x.value}
else if(d.f&&t){t[d.f]=d.f=="dt"?new Date(x.value+"T00:00"):x.value;if(d.f=="tm")t.h=+x.value.split(":")[0]}
else if(d.use!=null){const p=PB.find(p=>p.id==pbs),k=+d.use;p.uses=x.checked?[...p.uses,k]:p.uses.filter(j=>j!=k)}
else if(d.ty){C[d.ty].t=x.value;if(x.value=="Dropdown")C[d.ty].o=C[d.ty].o||["Option A","Option B"]}else if(d.q!=null){C[d.q].q=x.checked}else return;render()});
const rd=(f,t,s)=>{const r=new FileReader();r.onload=()=>{(t.ev[s]=t.ev[s]||[]).push(r.result);if($("#evc"))renderEv()};r.readAsDataURL(f)};
addEventListener("paste",e=>{if(!$("#evc"))return;const im=[...e.clipboardData.items].filter(i=>i.type.startsWith("image/"));if(!im.length)return;e.preventDefault();im.forEach(i=>rd(i.getAsFile(),cur(),es))});
addEventListener("focusin",e=>{const s=e.target.closest&&e.target.closest("[data-sec]");if(s&&$("#evc")){es=s.dataset.sec;document.querySelectorAll(".sec").forEach(x=>x.classList.toggle("act",x.dataset.sec==es))}});
addEventListener("dragover",e=>e.preventDefault());addEventListener("drop",e=>{if(!$("#evc"))return;e.preventDefault();const s=(e.target.closest&&e.target.closest("[data-sec]")||{dataset:{sec:es}}).dataset.sec;[...e.dataTransfer.files].filter(f=>f.type.startsWith("image/")).forEach(f=>rd(f,cur(),s))});
addEventListener("keydown",e=>{if(e.key=="Escape"&&ov){ov=null;render()}if(e.key=="Enter"&&e.target.matches&&e.target.matches("tr[data-sel]"))e.target.click()});
render();
