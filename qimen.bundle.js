(function(){var __M={};function require(n){n=n.replace(/^\.\//,'');if(!n.endsWith('.js'))n+='.js';return __M[n].exports;}
__M["solarterms.js"]={exports:{}};(function(module,exports,require){'use strict';
// 24节气：太阳视黄经到达 n*15° 的时刻。返回北京时间。
// 采用低精度太阳黄经公式(Meeus)，误差<1分钟，满足排盘。

// 节气名按黄经 315,330,345,0,... 顺序对应 立春,雨水,惊蛰,春分...
// 这里建立 24 项，index0=小寒(黄经285) 便于按公历年排布。
const TERMS = ['小寒','大寒','立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种','夏至','小暑','大暑','立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪','冬至'];
// 对应黄经：小寒285, 每+15
function termLon(i) { return (285 + i * 15) % 360; }

function rad(x){return x*Math.PI/180;}
function norm360(x){return ((x%360)+360)%360;}

// 太阳视黄经(度) —— VSOP87 截断地球日心黄经 + 光行差/章动, 误差 ~1-2 分钟
// 序列: 每项 [A(1e-8 rad), B(rad), C(rad/千年)];  L = Σ Ln * τ^n ; τ=(JD-2451545)/365250
const _L0 = [
[175347046,0,0],[3341656,4.6692568,6283.07585],[34894,4.6261,12566.1517],[3497,2.7441,5753.3849],
[3418,2.8289,3.5231],[3136,3.6277,77713.7715],[2676,4.4181,7860.4194],[2343,6.1352,3930.2097],
[1324,0.7425,11506.7698],[1273,2.0371,529.691],[1199,1.1096,1577.3435],[990,5.233,5884.927],
[902,2.045,26.298],[857,3.508,398.149],[780,1.179,5223.694],[753,2.533,5507.553],
[505,4.583,18849.228],[492,4.205,775.523],[357,2.92,0.067],[317,5.849,11790.629],
[284,1.899,796.298],[271,0.315,10977.079],[243,0.345,5486.778],[206,4.806,2544.314],
[205,1.869,5573.143],[202,2.458,6069.777],[156,0.833,213.299],[132,3.411,2942.463],
[126,1.083,20.775],[115,0.645,0.98],[103,0.636,4694.003],[102,0.976,15720.839],
[102,4.267,7.114],[99,6.21,2146.17],[98,0.68,155.42],[86,5.98,161000.69],
[85,1.3,6275.96],[85,3.67,71430.7],[80,1.81,17260.15],[79,3.04,12036.46],
[75,1.76,5088.63],[74,3.5,3154.69],[74,4.68,801.82],[70,0.83,9437.76],
[62,3.98,8827.39],[61,1.82,7084.9],[57,2.78,6286.6],[56,4.39,14143.5],
[56,3.47,6279.55],[52,0.19,12139.55],[52,1.33,1748.02],[51,0.28,5856.48],
[49,0.49,1194.45],[41,5.37,8429.24],[41,2.4,19651.05],[39,6.17,10447.39],
[37,6.04,10213.29],[37,2.57,1059.38],[36,1.71,2352.87],[36,1.78,6812.77],
[33,0.59,17789.85],[30,0.44,83996.85],[30,2.74,1349.87],[25,3.16,4690.48]];
const _L1 = [
[628331966747,0,0],[206059,2.678235,6283.07585],[4303,2.6351,12566.1517],[425,1.59,3.523],
[119,5.796,26.298],[109,2.966,1577.344],[93,2.59,18849.23],[72,1.14,529.69],
[68,1.87,398.15],[67,4.41,5507.55],[59,2.89,5223.69],[56,2.17,155.42],
[45,0.4,796.3],[36,0.47,775.52],[29,2.65,7.11],[21,5.34,0.98],
[19,1.85,5486.78],[19,4.97,213.3],[17,2.99,6275.96],[16,0.03,2544.31],
[16,1.43,2146.17],[15,1.21,10977.08],[12,2.83,1748.02],[12,3.26,5088.63],
[12,5.27,1194.45],[12,2.08,4694],[11,0.77,553.57],[10,1.3,6286.6],
[10,4.24,1349.87],[9,2.7,242.73],[9,5.64,951.72],[8,5.3,2352.87],[6,2.65,9437.76],[6,4.67,4690.48]];
const _L2 = [
[52919,0,0],[8720,1.0721,6283.0758],[309,0.867,12566.152],[27,0.05,3.52],[16,5.19,26.3],
[16,3.68,155.42],[10,0.76,18849.23],[9,2.06,77713.77],[7,0.83,775.52],[5,4.66,1577.34],
[4,1.03,7.11],[4,3.44,5573.14],[3,5.14,796.3],[3,6.05,5507.55],[3,1.19,242.73],
[3,6.12,529.69],[3,0.31,398.15],[3,2.28,553.57],[2,4.38,5223.69],[2,3.75,0.98]];
const _L3 = [[289,5.844,6283.076],[35,0,0],[17,5.49,12566.15],[3,5.2,155.42],[1,4.72,3.52],[1,5.3,18849.23],[1,5.97,242.73]];
const _L4 = [[114,3.142,0],[8,4.13,6283.08],[1,3.84,12566.15]];
const _L5 = [[1,3.14,0]];
function _sum(terms, tau){ let s=0; for(const [a,b,c] of terms) s+=a*Math.cos(b+c*tau); return s; }
function sunLongitude(jd){
  const tau=(jd-2451545.0)/365250;
  const L=(_sum(_L0,tau)+_sum(_L1,tau)*tau+_sum(_L2,tau)*tau*tau+_sum(_L3,tau)*tau**3+_sum(_L4,tau)*tau**4+_sum(_L5,tau)*tau**5)/1e8;
  // 地球日心黄经 -> 太阳地心黄经
  let lon = rad2deg(L) + 180;
  // 章动(主项) + 光行差
  const T=(jd-2451545.0)/36525;
  const omega=125.04-1934.136*T;
  const nut = -0.00478*Math.sin(rad(omega)); // 近似章动
  const aberr = -0.00569;                     // 光行差(约20.5")
  return norm360(lon + nut + aberr);
}
function rad2deg(x){return x*180/Math.PI;}
function jdFromDate(dateMs){ return dateMs/86400000 + 2440587.5; }

// 求某年(公历)第 index(0..23) 节气到达的 UTC 毫秒
function termUTC(y, index){
  const target=termLon(index);
  // 初值：按节气大致公历月份估算
  // index0 小寒≈1/6, 每条约15.2天
  let approx = Date.UTC(y,0,6)+ index*15.2184*86400000;
  for(let it=0; it<40; it++){
    const jd=jdFromDate(approx);
    const lon=sunLongitude(jd);
    let diff=target-lon;
    while(diff>180)diff-=360; while(diff<-180)diff+=360;
    // 太阳约每日行 0.9856° -> 1° ≈ 1.0146 天 ≈ 87,665,000 ms
    approx += diff*87665000;
    if(Math.abs(diff)<1e-6) break;
  }
  return approx;
}

// 北京时间 [y,m,d,hh,mm]
function termBeijing(y,index){
  const ms=termUTC(y,index)+8*3600000;
  const dt=new Date(ms);
  return [dt.getUTCFullYear(),dt.getUTCMonth()+1,dt.getUTCDate(),dt.getUTCHours(),dt.getUTCMinutes()];
}
// 返回 [y,m,d] 北京时间
function termDate(y,index){ const b=termBeijing(y,index); return [b[0],b[1],b[2]]; }

// 给定公历日期，返回所处"节"(12节之一)信息。
// 节 index in TERMS: 立春(2),惊蛰(4),清明(6),立夏(8),芒种(10),小暑(12),立秋(14),白露(16),寒露(18),立冬(20),大雪(22),小寒(1)
const JIE = [2,4,6,8,10,12,14,16,18,20,22,1]; // TERMS 索引，按寅月起顺序：立春..小寒
// 对应月支: 立春寅(2) 惊蛰卯(3) 清明辰(4) 立夏巳(5) 芒种午(6) 小暑未(7) 立秋申(8) 白露酉(9) 寒露戌(10) 立冬亥(11) 大雪子(0) 小寒丑(1)
function currentJie(y,m,d){
  const target=Date.UTC(y,m-1,d,12,0,0);
  let bestJieIndex=-1, bestYear=y, bestMs=-Infinity;
  for(const candYear of [y-1,y,y+1]){
    for(let j=0;j<12;j++){
      const termIdx=JIE[j];
      const ms=termUTC(candYear,termIdx); // UTC ms of the 节
      if(ms<=target && ms>bestMs){ bestMs=ms; bestJieIndex=j; bestYear=candYear; }
    }
  }
  // jieIndex 0 => 立春(寅月) ... 11 => 小寒(丑月)
  return { jieIndex: bestJieIndex, stemYear: bestYear };
}
module.exports = { TERMS, termLon, sunLongitude, termUTC, termBeijing, termDate, currentJie, JIE };
})(__M["solarterms.js"],__M["solarterms.js"].exports,require);
__M["ganzhi.js"]={exports:{}};(function(module,exports,require){'use strict';
// 干支：年柱(立春为界)、月柱(节气为界)、日柱、时柱；旬首；空亡
const ST = require('solarterms');

const TG = '甲乙丙丁戊己庚辛壬癸';
const DZ = '子丑寅卯辰巳午未申酉戌亥';

// 日柱：以 1949-10-01 = 甲子日(序0) 为参考。用整数日(JDN)推算。
// 更稳：参考日 2000-01-07 = 甲子日
const JDN2000_01_07 = gregToJdn(2000, 1, 7); // 甲子
function gregToJdn(y, m, d) {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}
// 日干支序号(0=甲子)
function dayGanzhiIndex(y, m, d) {
  const jdn = gregToJdn(y, m, d);
  let idx = ((jdn - JDN2000_01_07) % 60 + 60) % 60;
  return idx;
}
// 某时刻(北京时间)的"日期"可能因23点子时换日：本站子时=当日23:00起为次日子时？
// 站点小时选项 value 0 => 11pm-1am/子，即以 -1..1 边界，子时含前一天23点。日柱以正午为准即可(此处按日输入直接用输入日)。
function gz(idx) { return TG[idx % 10] + DZ[idx % 12]; }
function gzIndex(str) { for (let i=0;i<60;i++) if (gz(i)===str) return i; return -1; }

// 年柱：以立春为界。返回该公历日期所属干支年序号。
function yearIndex(y, m, d, hour = 12) {
  const lichun = ST.termDate(y, 2); // 立春 = 第2个节气(索引: 0小寒? 见 solarterms 定义)
  let yy = y;
  const [ly, lm, ld] = lichun;
  const before = (m < lm) || (m === lm && (d < ld));
  if (before) yy = y - 1;
  // 1984 = 甲子年
  let idx = ((yy - 1984) % 60 + 60) % 60;
  return idx;
}
// 月柱：以节气(节，非中气)为界。月支：寅=正月(立春起)。月干由年干推。
function monthIndex(y, m, d, hour = 12) {
  // 找到当前所处的"节"(12个节: 立春,惊蛰,清明,立夏,芒种,小暑,立秋,白露,寒露,立冬,大雪,小寒)
  const terms = ST.currentJie(y, m, d); // {jieIndex(0=立春..寅月), yearForStem}
  const stemYear = terms.stemYear;
  const yIdx = yearIndex(y, m, d, hour); // 用于年干(已按立春)
  // 月地支: 寅(2)起, jieIndex 0(立春)->寅 ...
  const monthDz = (terms.jieIndex + 2) % 12; // 立春=寅
  // 月天干 = 年干 *2 + 月序 起 寅 之干：五虎遁
  const yearStem = yIdx % 10; // 0甲
  // 甲己之年丙作首(寅月天干=丙=2)
  const startStem = (yearStem % 5) * 2 + 2; // 寅月天干 index
  const monthStem = (startStem + terms.jieIndex) % 10;
  // 干支序号: 天干 monthStem, 地支 monthDz -> 60甲子中匹配
  return gzToIndex(monthStem, monthDz);
}
function gzToIndex(stem, dz) {
  for (let i = 0; i < 60; i++) if (i % 10 === stem && i % 12 === dz) return i;
  throw new Error('bad gz ' + stem + ' ' + dz);
}
// 时柱：地支由小时(奇门12时辰)定，天干由日干五鼠遁
function hourIndex(dayIdx, hour) {
  // hour ∈ {0,2,...,22} 对应 子(0)->...; 站点 value 即起始小时
  const dz = Math.floor(((hour + 1) % 24) / 2); // 23->0(子),1->1(丑)... value0=23点=子
  const dayStem = dayIdx % 10;
  // 甲己还加甲(子时天干=甲), 五鼠遁
  const startStem = (dayStem % 5) * 2; // 子时天干
  const stem = (startStem + dz) % 10;
  return gzToIndex(stem, dz);
}
// 旬首：给定干支序号，返回所属旬的甲子(0/10/20..)
function xunIndex(idx) { return Math.floor(idx / 10) * 10; }
// 旬空(空亡)：旬首 + 两个空地支(序)
function kongwang(idx) {
  const x = xunIndex(idx);
  // 该旬10个干支用地支 x..x+9 mod12，剩两个未用地支即空亡
  const used = new Set();
  for (let k = 0; k < 10; k++) used.add((x + k) % 12);
  const kw = [];
  for (let z = 0; z < 12; z++) if (!used.has(z)) kw.push(z);
  return kw.map(z => DZ[z]).join('');
}
module.exports = {
  TG, DZ, gz, gzIndex, dayGanzhiIndex, yearIndex, monthIndex, hourIndex,
  xunIndex, kongwang, gregToJdn, gzToIndex,
};
})(__M["ganzhi.js"],__M["ganzhi.js"].exports,require);
__M["ju.js"]={exports:{}};(function(module,exports,require){'use strict';
// 定局模块：拆补 / 置闰 / 茅山，时家(局随日)。
const G = require('ganzhi');
const ST = require('solarterms');

const JU = {
  冬至:[1,7,4], 小寒:[2,8,5], 大寒:[3,9,6], 立春:[8,5,2], 雨水:[9,6,3], 惊蛰:[1,7,4],
  春分:[3,9,6], 清明:[4,1,7], 谷雨:[5,2,8], 立夏:[4,1,7], 小满:[5,2,8], 芒种:[6,3,9],
  夏至:[9,3,6], 小暑:[8,2,5], 大暑:[7,1,4], 立秋:[2,5,8], 处暑:[1,4,7], 白露:[9,3,6],
  秋分:[7,1,4], 寒露:[6,9,3], 霜降:[5,8,2], 立冬:[6,9,3], 小雪:[5,8,2], 大雪:[4,7,1],
};
const YANG = new Set(['冬至','小寒','大寒','立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种']);

// 返回给定“伪UTC(北京分量)”时刻所处节气 index 及其交节北京时刻(ms)
function activeTerm(bjms){
  let best=-1,bm=-Infinity;
  const y=new Date(bjms).getUTCFullYear();
  for(const cy of [y-1,y]) for(let i=0;i<24;i++){
    const b=ST.termBeijing(cy,i);
    const tms=Date.UTC(b[0],b[1]-1,b[2],b[3],b[4]);
    if(tms<=bjms && tms>bm){bm=tms;best=i;}
  }
  return {index:best, termMs:bm, b:ST.termBeijing(new Date(bm).getUTCFullYear(),best)};
}
// 符头(最近甲/己日) -> 元类 0上/1中/2下
function yuanClassByFutou(dayIdx){
  const stem=dayIdx%10, dz=dayIdx%12, off=stem%5;
  const ch=G.DZ[((dz-off)%12+12)%12];
  if('子午卯酉'.includes(ch))return 0;
  if('寅申巳亥'.includes(ch))return 1;
  return 2;
}
// 茅山：交节日锚点(<12:00→当日, ≥12:00→次日) + 5-5-5。
// 关键：使用「所查时辰实际瞬间」所在的节气及其交节(与局名同源)，不能用正午。
function yuanClassMaoShan(y,m,d,at){
  const qJdn=G.gregToJdn(y,m,d);
  const b=at.b; // [Y,Mo,D,h,mi] 当前节气的交节(北京)
  const anchor=G.gregToJdn(b[0],b[1],b[2]) + (b[3]>=12?1:0);
  return Math.min(Math.floor((qJdn-anchor)/5), 2); // 节气>15天时, 下元填满
}
function determineJu({y,m,d,hour=12, jutype=0, ymdh=0}){
  const h = hour; const bjms = Date.UTC(y,m-1,d,h,0); // 以「时辰中点(整点小时)」判定节气, 与站点一致
  const at=activeTerm(bjms);
  const termName=ST.TERMS[at.index];
  const dayIdx=G.dayGanzhiIndex(y,m,d);
  if(ymdh===2){ // 月家：阴遁, 局=[7,4,1][年序%3], 值符随月柱
    const Y=G.yearIndex(y,m,d); const r=((Y%3)+3)%3;
    return {dun:'阴',ju:[7,4,1][r],yuan:['上元','下元','中元'][r],termName,termIndex:at.index};
  }
  if(ymdh===3){ // 年家：三元60年循环, 局[阴1,阴4,阴7], 值符随年柱
    const Y=G.yearIndex(y,m,d);
    // 由年干支还原干支公元年：取最近一个>=? 直接用输入y近似(干支年), 但需按甲子块
    const anchorYear = y; // 干支年以立春界定
    const yuanIdx = ((Math.floor((anchorYear-1864)/60)%3)+3)%3;
    const ju=[1,4,7][yuanIdx];
    return {dun:'阴',ju,yuan:['上元','中元','下元'][yuanIdx],termName,termIndex:at.index};
  }
  if(ymdh===1){ // 日家：每4节气(60天)一元, 局[1,7,4], 阳(冬至)/阴(夏至)
    let base, yang;
    if([23,0,1,2,3,4,5,6,7,8,9,10].includes(at.index)){base=23;yang=1;} else {base=11;yang=0;}
    const step=((at.index-base)%24+24)%24;
    const yi=Math.min(Math.floor(step/4),2);
    const ju=[1,7,4][yi];
    return {dun:yang?'阳':'阴',ju,yuan:['上元','中元','下元'][yi],termName,termIndex:at.index};
  }
  let yi = (jutype===1)? yuanClassMaoShan(y,m,d,at) : yuanClassByFutou(dayIdx);
  yi=((yi%3)+3)%3;
  return {dun:YANG.has(termName)?'阳':'阴', ju:JU[termName][yi],
    yuan:['上元','中元','下元'][yi], termName, termIndex:at.index};
}
module.exports={JU,YANG,determineJu,activeTerm,yuanClassByFutou,yuanClassMaoShan};
})(__M["ju.js"],__M["ju.js"].exports,require);
__M["plate.js"]={exports:{}};(function(module,exports,require){'use strict';
// 排盘：转盘(type=0) / 飞盘(type=1)。中宫寄坤2 用于转盘天禽与飞盘显示。
const G = require('ganzhi');
const { determineJu } = require('ju');

const TG = '甲乙丙丁戊己庚辛壬癸';
const DZ = '子丑寅卯辰巳午未申酉戌亥';
const DIPAI = ['戊','己','庚','辛','壬','癸','丁','丙','乙'];
const STAR_HOME = {1:'天蓬',2:'天芮',3:'天冲',4:'天辅',5:'天禽',6:'天心',7:'天柱',8:'天任',9:'天英'};
const MEN_HOME = {1:'休门',8:'生门',3:'伤门',4:'杜门',9:'景门',2:'死门',7:'惊门',6:'开门'};
const HOME_MEN = Object.fromEntries(Object.entries(MEN_HOME).map(([k,v])=>[v,+k]));
const RING = [1,8,3,4,9,2,7,6];
const ridx = g => RING.indexOf(g);
const rring = i => RING[((i%8)+8)%8];
const XUN_DUN = {0:'戊',10:'己',20:'庚',30:'辛',40:'壬',50:'癸'};
const GONG_DZ = {子:1,丑:8,寅:8,卯:3,辰:4,巳:4,午:9,未:2,申:2,酉:7,戌:6,亥:6};
// 神盘序列
const SHEN_ZHUAN = ['值符','腾蛇','太阴','六合','白虎','玄武','九地','九天'];
const SHEN_FEI_YANG = ['值符','腾蛇','太阴','六合','勾陈','太常','朱雀','九地','九天'];
const SHEN_FEI_YIN  = ['值符','腾蛇','太阴','六合','白虎','太常','玄武','九地','九天'];

const num9 = (x) => ((x-1)%9+9)%9 + 1;   // 1..9 环绕
const buildEarth = (dun,ju) => { const di={}; let p=ju; for(const g of DIPAI){di[p]=g; p=dun==='阳'?(p%9)+1:(p===1?9:p-1);} return di; };

function castChart(inp){
  const {year,month,day}=inp; const y=inp.y||year, m=inp.m||month, d=inp.d||day;
  const hour=inp.hour??12, type=inp.type??0, jutype=inp.jutype??0, ymdh=inp.ymdh??0;
  const J=determineJu({y,m,d,hour,jutype,ymdh}); const {dun,ju}=J;
  const di=buildEarth(dun,ju);
  const dayIdx=G.dayGanzhiIndex(y,m,d);
  const hrIdx=G.hourIndex(dayIdx,hour);
  // 驱动柱：时家=时柱, 日家=日柱, 月家=月柱, 年家=年柱
  let driver = hrIdx;
  if(ymdh===1) driver=dayIdx;
  else if(ymdh===2) driver=G.monthIndex(y,m,d);
  else if(ymdh===3) driver=G.yearIndex(y,m,d);
  const hourStem=TG[driver%10], hourBranch=DZ[driver%12];
  const xun=G.xunIndex(driver); const dunGan=XUN_DUN[xun];
  const posInXun=driver-xun;
  const benGong=+Object.keys(di).find(k=>di[k]===dunGan);
  const zhifuStar=STAR_HOME[benGong];
  const targetGan=hourStem==='甲'?dunGan:hourStem;
  const zfGongRaw=+Object.keys(di).find(k=>di[k]===targetGan);
  const zfGong=zfGongRaw===5?2:zfGongRaw;
  // 值使门 & 落宫
  const zhiHome=benGong===5?2:benGong;
  let zhishiMen = (type!==0 && benGong===5) ? '中门' : MEN_HOME[zhiHome];
  let raw=benGong; for(let k=0;k<posInXun;k++) raw=dun==='阳'?(raw%9)+1:(raw===1?9:raw-1);
  const zsGongRaw=raw; const zsGong=raw===5?2:raw; // 转盘显示寄坤, 飞盘用 raw

  const tian={},starAt={},menAt={},shenAt={};
  if(type===0){ // 转盘
    const shift=((ridx(zfGong)-ridx(benGong===5?2:benGong))%8+8)%8;
    for(let i=0;i<8;i++){const P=rring(i),src=rring(i-shift);tian[P]=di[src];starAt[P]=STAR_HOME[src];}
    tian[5]=di[5]; for(const P of [1,8,3,4,9,2,7,6]) if(starAt[P]==='天芮')starAt[P]='禽芮';
    const menShift=((ridx(zsGong)-ridx(HOME_MEN[zhishiMen]))%8+8)%8;
    for(let i=0;i<8;i++){const P=rring(i),home=rring(i-menShift);menAt[P]=MEN_HOME[home];}
    const dir=dun==='阳'?1:-1, base=ridx(zfGong);
    for(let s=0;s<8;s++) shenAt[rring(base+dir*s)]=SHEN_ZHUAN[s];
  } else { // 飞盘（中宫为实宫, 不寄）
    const sNum=((zfGongRaw-benGong)%9+9)%9; // 星飞布位移
    for(const H of [1,2,3,4,6,7,8,9]){ const P=num9(H+sNum); starAt[P]=(H===2?'禽芮':STAR_HOME[H]); tian[P]=di[H]; }
    tian[num9(5+sNum)] = di[5]; starAt[num9(5+sNum)] = '';
    // 八门飞布：常规值使门 home=HOME_MEN；若值使=中门(benGong5) 则中门 home=5
    const menHome = zhishiMen==='中门' ? 5 : HOME_MEN[zhishiMen];
    const mNum=((zsGongRaw-menHome)%9+9)%9;
    for(let H=1;H<=9;H++){ const P=num9(H+mNum); menAt[P]=(H===5?'中门':MEN_HOME[H]); }
    const seq=dun==='阳'?SHEN_FEI_YANG:SHEN_FEI_YIN; const dir=dun==='阳'?1:-1;
    for(let s=0;s<9;s++) shenAt[num9(zfGongRaw + dir*s)]=seq[s];
  }
  const MA={子:8,辰:8,申:8,寅:2,午:2,戌:2,巳:6,酉:6,丑:6,亥:4,卯:4,未:4};
  const maGong=MA[hourBranch];
  const used=new Set(); for(let k=0;k<10;k++)used.add((xun+k)%12);
  const kong=new Set(); for(let z=0;z<12;z++) if(!used.has(z)) kong.add(GONG_DZ[DZ[z]]);
  // 隐藏干(暗干)：hide@宫 = 地盘干[宫 + k]，k=值符宫-值使宫(相等时取值符宫+4)。
  // 转盘成立(值符不落坤2时100%)；飞盘暂不输出。
  let hideAt={};
  if(type===0){
    const zfMap=zfGong, zsMap=zsGong;
    const hk = (zfMap===zsMap)? num9(zfMap+4) : num9(zfMap-zsMap);
    for(let g=1;g<=9;g++) hideAt[g]=di[num9(g+hk)]||'';
  }
  const cells={};
  for(let g=1;g<=9;g++){
    const tg=tian[g]||'';
    cells[g]={gong:g, shen:shenAt[g]||'', star:starAt[g]||'', tg, di:di[g]||'',
      hide: type===1? tg : (hideAt[g]||''), men: (type===0&&g===5)?'' : (menAt[g]||''),
      mark:g===maGong?'马':'', kong:kong.has(g)};
  }
  return {type,dun,ju,yuan:J.yuan,termName:J.termName,hourGz:hourStem+hourBranch,
    xundun:'甲'+DZ[xun%12]+'遁'+dunGan, zhifu:{star:zhifuStar,gong:(type===0?zfGong:zfGongRaw)},
    zhishi:{men:zhishiMen,gong:(type===0?zsGong:zsGongRaw)}, cells, di, tian};
}
module.exports={castChart,buildEarth,XUN_DUN,RING,STAR_HOME,MEN_HOME};
})(__M["plate.js"],__M["plate.js"].exports,require);
__M["lunar.js"]={exports:{}};(function(module,exports,require){'use strict';
// 农历 <-> 公历 换算（数据表由 lunar-javascript 生成并逐日校验；范围 1900-2100）
const lunarInfo=[0x4bd8,0x4ae0,0xa570,0x54d5,0xd260,0xd950,0x16554,0x56a0,0x9ad0,0x55d2,0x4ae0,0xa5b6,0xa4d0,0xd250,0x1d255,0xb540,0xd6a0,0xada2,0x95b0,0x14977,0x4970,0xa4b0,0xb4b5,0x6a50,0x6d40,0x1ab54,0x2b60,0x9570,0x52f2,0x4970,0x6566,0xd4a0,0xea50,0x16a95,0x5ad0,0x2b60,0x186e3,0x92e0,0x1c8d7,0xc950,0xd4a0,0x1d8a6,0xb550,0x56a0,0x1a5b4,0x25d0,0x92d0,0xd2b2,0xa950,0xb557,0x6ca0,0xb550,0x15355,0x4da0,0xa5b0,0x14573,0x52b0,0xa9a8,0xe950,0x6aa0,0xaea6,0xab50,0x4b60,0xaae4,0xa570,0x5260,0xf263,0xd950,0x5b57,0x56a0,0x96d0,0x4dd5,0x4ad0,0xa4d0,0xd4d4,0xd250,0xd558,0xb540,0xb6a0,0x195a6,0x95b0,0x49b0,0xa974,0xa4b0,0xb27a,0x6a50,0x6d40,0xaf46,0xab60,0x9570,0x4af5,0x4970,0x64b0,0x74a3,0xea50,0x6b58,0x5ac0,0xab60,0x96d5,0x92e0,0xc960,0xd954,0xd4a0,0xda50,0x7552,0x56a0,0xabb7,0x25d0,0x92d0,0xcab5,0xa950,0xb4a0,0xbaa4,0xad50,0x55d9,0x4ba0,0xa5b0,0x15176,0x52b0,0xa930,0x7954,0x6aa0,0xad50,0x5b52,0x4b60,0xa6e6,0xa4e0,0xd260,0xea65,0xd530,0x5aa0,0x76a3,0x96d0,0x4afb,0x4ad0,0xa4d0,0x1d0b6,0xd250,0xd520,0xdd45,0xb5a0,0x56d0,0x55b2,0x49b0,0xa577,0xa4b0,0xaa50,0x1b255,0x6d20,0xada0,0x14b63,0x9370,0x49f8,0x4970,0x64b0,0x168a6,0xea50,0x6aa0,0x1a6c4,0xaae0,0x92e0,0xd2e3,0xc960,0xd557,0xd4a0,0xda50,0x5d55,0x56a0,0xa6d0,0x55d4,0x52d0,0xa9b8,0xa950,0xb4a0,0xb6a6,0xad50,0x55a0,0xaba4,0xa5b0,0x52b0,0xb273,0x6930,0x7337,0x6aa0,0xad50,0x14b55,0x4b60,0xa570,0x54e4,0xd160,0xe968,0xd520,0xdaa0,0x16aa6,0x56d0,0x4ae0,0xa9d4,0xa2d0,0xd150,0xf252,0xd520];
const GREG_BASE=Date.UTC(1900,0,31); // 农历 1900 正月初一 = 公历 1900-01-31
function leapMonth(y){return lunarInfo[y-1900]&0xf;}
function leapDays(y){return leapMonth(y)?((lunarInfo[y-1900]&0x10000)?30:29):0;}
function monthDays(y,m){return (lunarInfo[y-1900]&(0x10000>>m))?30:29;}
function yearDays(y){let s=348;for(let i=0x8000;i>0x8;i>>=1)s+=(lunarInfo[y-1900]&i)?1:0;return s+leapDays(y);}
// 农历(y, m=1..12, d, isLeap) -> 公历 {year,month,day}
function lunarToSolar(y,m,d,isLeap){
  if(y<1900||y>2100)throw new Error('农历仅支持 1900-2100');
  if(m<1||m>12)throw new Error('农历月须 1-12');
  let offset=0;
  for(let i=1900;i<y;i++)offset+=yearDays(i);
  const lm=leapMonth(y);
  for(let i=1;i<m;i++){ offset+=monthDays(y,i); if(lm===i)offset+=leapDays(y); }
  if(isLeap){ offset+=monthDays(y,m); } // 目标为闰 m 月，先跳过正常 m 月
  offset+=d-1;
  const dt=new Date(GREG_BASE+offset*86400000);
  return {year:dt.getUTCFullYear(),month:dt.getUTCMonth()+1,day:dt.getUTCDate()};
}
// 公历 -> 农历 {year,month,day,isLeap}
function solarToLunar(y,m,d){
  const g=Date.UTC(y,m-1,d);
  let offset=Math.round((g-GREG_BASE)/86400000);
  let yy=1900;
  for(;yy<2101;yy++){const len=yearDays(yy);if(offset<len)break;offset-=len;}
  const lm=leapMonth(yy);
  let isLeap=false, mm=1;
  for(;mm<13;mm++){
    let len=monthDays(yy,mm);
    if(offset<len)break;
    offset-=len;
    if(lm===mm){
      const ll=leapDays(yy);
      if(offset<ll){isLeap=true;break;}
      offset-=ll;
    }
  }
  return {year:yy,month:mm,day:offset+1,isLeap};
}
module.exports={lunarToSolar,solarToLunar,leapMonth,leapDays,monthDays,yearDays};
})(__M["lunar.js"],__M["lunar.js"].exports,require);
__M["yunshi.js"]={exports:{}};(function(module,exports,require){'use strict';
// 奇门「命盘 + 十年大运 + 流年运势」——离线确定性复现（方案A）
// 依据已验证的排盘引擎 castChart；大运采用「每宫管 10 年」的传统十年大运法。
const { castChart } = require('plate');
const G = require('ganzhi');

// —— 五行 ——
const WX = { 木:'木',火:'火',土:'土',金:'金',水:'水' };
const GAN_WX = {甲:'木',乙:'木',丙:'火',丁:'火',戊:'土',己:'土',庚:'金',辛:'金',壬:'水',癸:'水'};
const ZHI_WX = {子:'水',丑:'土',寅:'木',卯:'木',辰:'土',巳:'火',午:'火',未:'土',申:'金',酉:'金',戌:'土',亥:'水'};
const GONG_WX = {1:'水',2:'土',3:'木',4:'木',5:'土',6:'金',7:'金',8:'土',9:'火'};
const GONG_NAME = {1:'坎一宫',2:'坤二宫',3:'震三宫',4:'巽四宫',5:'中五宫',6:'乾六宫',7:'兑七宫',8:'艮八宫',9:'离九宫'};
// 相生 a→b
const SHENG = {木:'火',火:'土',土:'金',金:'水',水:'木'};
// 相克 a→克→b
const KE = {木:'土',土:'水',水:'火',火:'金',金:'木'};
// 流年(干支)五行 对 宫五行 的作用分
function wxRel(fYear, fGong){
  if(fYear===fGong) return 0;            // 比和
  if(SHENG[fYear]===fGong) return 8;     // 生入（吉）
  if(SHENG[fGong]===fYear) return -5;    // 泄（我生流年）
  if(KE[fYear]===fGong) return -10;      // 克入（凶）
  if(KE[fGong]===fYear) return -3;       // 我克流年（耗）
  return 0;
}

// —— 本命盘各要素吉凶分 ——
const STAR_SCORE = {天蓬:-1,天芮:-1,禽芮:-1,天冲:0,天辅:2,天禽:1,天心:2,天柱:-1,天任:1,天英:0};
const MEN_SCORE  = {开门:2,休门:1,生门:2,伤门:-1,杜门:0,景门:0,死门:-2,惊门:-1,'中门':0,'':0};
const SHEN_SCORE = {值符:2,腾蛇:-1,太阴:1,六合:1,白虎:-2,玄武:-1,九地:0,九天:1,'':0};
const GAN_SCORE  = {乙:1,丙:1,丁:1,戊:1,己:0,庚:-2,辛:-1,壬:0,癸:-1,甲:0,'':0};

// 单宫本命评分（基础）
function palaceBase(cell){
  let s = (STAR_SCORE[cell.star]||0)+(MEN_SCORE[cell.men]||0)+(SHEN_SCORE[cell.shen]||0)+(GAN_SCORE[cell.tg]||0);
  // 吉格：三奇得使/门奇相配 简单加权
  if(['乙','丙','丁'].includes(cell.tg) && ['开','休','生'].includes((cell.men||'')[0])) s += 2;
  // 凶格：庚格/门迫
  if(cell.tg==='庚') s -= 1;
  return s; // 约 -6..+8
}
function toScore(base){ // 归一到 0-100
  return Math.max(5, Math.min(95, Math.round((base+6)/14*90+10)));
}
function levelOf(sc){ return sc>=70?'大吉':sc>=55?'吉':sc>=45?'平':sc>=30?'凶':'大凶'; }

// 点评关键词
const STAR_TXT={天蓬:'智谋暗藏、防小人盗失',天芮:'病符缠绕、宜调养',禽芮:'厚积待时、防迟滞',天冲:'冲动进取、忌躁',天辅:'文昌辅弼、利学业贵人',天禽:'中正得位、逢凶化吉',天心:'谋断明晰、利医道决策',天柱:'口舌是非、宜守',天任:'厚重勤恳、利财守成',天英:'文彩声名、防虚耗'};
const MEN_TXT={开门:'事业开拓、贵人显达',休门:'休养安泰、贵人和合',生门:'生发获利、置产进益',伤门:'竞争损伤、防意外',杜门:'闭塞蛰伏、宜守密',景门:'文书显扬、防虚火',死门:'滞塞守成、忌妄动',惊门:'惊恐口舌、防讼非','中门':'中正平稳'};

// 大运顺/逆：阳遁男顺女逆、阴遁男逆女顺；沿洛书数 1..9 循环，每宫10年
function dayunOrder(mingGong, dun, male){
  const dir = (dun==='阳' && male) || (dun==='阴' && !male) ? 1 : -1;
  const seq=[]; let g=mingGong;
  for(let i=0;i<9;i++){ seq.push(g); g = dir>0 ? (g%9)+1 : (g===1?9:g-1); }
  return seq;
}

function fortune({y,m,d,hour=12,gender='male',startYear=null}){
  const chart = castChart({y,m,d,hour,type:0,jutype:0,ymdh:0}); // 以生时起奇门命局（转盘·拆补·时家）
  const mingGong = chart.zhifu.gong;
  const male = (gender==='male'||gender===1||gender==='男'||gender==='1');
  const seq = dayunOrder(mingGong, chart.dun, male);
  const cells = chart.cells;

  // 大运表：每宫10年，第0步=命宫(1-10岁)
  const dayun = seq.map((g,i)=>{
    const cell = (g===5? cells[2] : cells[g]); // 中五宫寄坤二，取坤二内容论断
    const base = palaceBase(cell);
    const sc = toScore(base);
    const startAge = i*10+1, endAge = (i+1)*10;
    return {
      idx:i, startAge, endAge, gong:g, gongName:GONG_NAME[g]+(g===5?'(寄坤二)':''),
      star:cell.star, men:cell.men, shen:cell.shen, tg:cell.tg, di:cell.di,
      score:sc, level:levelOf(sc),
      text:[STAR_TXT[cell.star]||'', MEN_TXT[cell.men]||''].filter(Boolean).join('；'),
    };
  });

  // 流年：默认当前十年（startYear..startYear+9），逐年定位大运宫并加五行生克
  const sy = startYear || new Date().getFullYear();
  const yearly = [];
  for(let i=0;i<10;i++){
    const yr = sy+i;
    const age = yr - y; // 周岁近似
    const di = Math.max(0, Math.min(8, Math.floor((age-1)/10)));
    const du = dayun[di];
    const gongWx = GONG_WX[du.gong===5?2:du.gong];
    // 流年干支
    const yi = G.yearIndex(yr,6,15);
    const gz = G.gz(yi);
    const fYear = ZHI_WX[gz[1]] || '土'; // 以流年地支五行为主
    const adj = wxRel(fYear, gongWx);
    const sc = Math.max(5, Math.min(95, du.score + adj));
    yearly.push({year:yr, age, ganzhi:gz, dayunIdx:di, gong:du.gong, base:du.score, adj, score:sc, level:levelOf(sc)});
  }

  const avg = Math.round(yearly.reduce((a,b)=>a+b.score,0)/yearly.length);
  return {
    chart, mingGong, mingGongName:GONG_NAME[mingGong], dun:chart.dun, ju:chart.ju, yuan:chart.yuan,
    direction: ((chart.dun==='阳'&&male)||(chart.dun==='阴'&&!male))?'顺行':'逆行',
    dayun, yearly, decade:{startYear:sy, avgScore:avg, avgLevel:levelOf(avg)},
  };
}
module.exports={fortune, dayunOrder, palaceBase, toScore, levelOf, GONG_WX, GONG_NAME, wxRel};
})(__M["yunshi.js"],__M["yunshi.js"].exports,require);
__M["index.js"]={exports:{}};(function(module,exports,require){'use strict';
// 奇门遁甲排盘引擎（逆向自 qimenpai.com）——简体中文输出
// 支持：时家/日家/月家/年家 × 转盘/飞盘/鸣法 × 拆补/茅山/置闰
const G = require('ganzhi');
const ST = require('solarterms');
const { castChart } = require('plate');
const { determineJu } = require('ju');
const { lunarToSolar } = require('lunar');

// 统一入口历法：cal='lunar' 时先把农历转公历
function toSolar(inp){
  const y=inp.y||inp.year, m=inp.m||inp.month, d=inp.d||inp.day;
  if(inp.cal==='lunar'){ const s=lunarToSolar(y,m,d,!!inp.isLeap); return {y:s.year,m:s.month,d:s.day,converted:true,lunar:{y,m,d,isLeap:!!inp.isLeap}}; }
  return {y,m,d,converted:false};
}

// 干支四柱
function pillars(y,m,d,hour){
  const dy=G.dayGanzhiIndex(y,m,d);
  return {
    year:G.gz(G.yearIndex(y,m,d)), month:G.gz(G.monthIndex(y,m,d)),
    day:G.gz(dy), hour:G.gz(G.hourIndex(dy,hour)),
    dayIdx:dy, hourIdx:G.hourIndex(dy,hour),
  };
}
const JIE_NAMES=['小寒','大寒','立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种','夏至','小暑','大暑','立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪','冬至'];
function nearbyTerms(y,m,d,hour=12){
  const bjms=Date.UTC(y,m-1,d,hour,0); const res=[];
  // 当前节气 + 下一节气
  let cur=null;
  for(const cy of[y-1,y,y+1]) for(let i=0;i<24;i++){const b=ST.termBeijing(cy,i);const tms=Date.UTC(b[0],b[1]-1,b[2],b[3],b[4]);
    if(tms<=bjms && (!cur||tms>cur.ms)) cur={name:ST.TERMS[i],ms:tms}; }
  res.push(cur);
  let nxt=null; for(const cy of[y,y+1]) for(let i=0;i<24;i++){const b=ST.termBeijing(cy,i);const tms=Date.UTC(b[0],b[1]-1,b[2],b[3],b[4]);
    if(tms>bjms && (!nxt||tms<nxt.ms)) nxt={name:ST.TERMS[i],ms:tms}; }
  res.push(nxt);
  return res;
}

function paipan(inp){
  const sv=toSolar(inp);
  const y=sv.y, m=sv.m, d=sv.d;
  const hour=inp.hour??12, type=inp.type??0, jutype=inp.jutype??0, ymdh=inp.ymdh??0;
  const P=pillars(y,m,d,hour);
  const J=determineJu({y,m,d,hour,jutype});
  const chart=castChart({y,m,d,hour,type,jutype});
  const terms=nearbyTerms(y,m,d,hour);
  const fmtT=t=>`${t.name} ${String(new Date(t.ms).getUTCFullYear())}-${String(new Date(t.ms).getUTCMonth()+1).padStart(2,'0')}-${String(new Date(t.ms).getUTCDate()).padStart(2,'0')}`;
  return {
    input:{y,m,d,hour,type,jutype,ymdh},
    ganzhi:[P.year,P.month,P.day,P.hour],
    xunshou:[P.year,P.month,P.day,P.hour].map(g=>G.gz(G.xunIndex(G.gzIndex(g)))),
    kongwang:[P.year,P.month,P.day,P.hour].map(g=>G.kongwang(G.gzIndex(g))),
    ju:{dun:chart.dun,ju:chart.ju,yuan:chart.yuan,termName:J.termName,xundun:chart.xundun},
    zhifu:chart.zhifu, zhishi:chart.zhishi,
    terms:terms.map(fmtT),
    cells:[1,2,3,4,5,6,7,8,9].map(g=>chart.cells[g]),
    chart,
  };
}
const _fortune=require('yunshi').fortune;
const lunar=require('lunar');
function fortune(inp){ const sv=toSolar(inp); return _fortune(Object.assign({},inp,{y:sv.y,m:sv.m,d:sv.d})); }
module.exports={paipan,pillars,castChart,determineJu,fortune,lunarToSolar:lunar.lunarToSolar,solarToLunar:lunar.solarToLunar,lunarMonthDays:lunar.monthDays,lunarLeapMonth:lunar.leapMonth,lunarLeapDays:lunar.leapDays};
})(__M["index.js"],__M["index.js"].exports,require);
window.QiMen=require('index.js');})();
