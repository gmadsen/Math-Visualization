// ABOUTME: Two JSXGraph boards share a projective map and a separate prediction.
'use strict';
const el = id => document.getElementById(id);
const {through, ratio, distance, separation} = Projective;
const names = ['A','B','C','D','A′','B′','C′','Guess'];
const colors = ['#72dacf','#fa96bf','#b7afff','#ffda70'];
const radius = 3.25;
const visible = z => z && z.every(x => Math.abs(x)<radius);
const number = x => Number(x.toPrecision(5)).toString();
function fmt(z) {
  if (!z) return z === null ? '∞' : 'undefined';
  const [a,b] = z;
  return number(a) + (b ? (b<0?' − ':' + ')+number(Math.abs(b))+'i' : '');
}

const boards = ['source','image'].map(id => JXG.JSXGraph.initBoard(id,{
  boundingbox:[-radius,radius,radius,-radius], keepaspectratio:true,
  showNavigation:false,showCopyright:false,pan:{enabled:false},zoom:{enabled:false},
  axis:true,defaultAxes:Object.fromEntries(['x','y'].map(k=>[k,{
    strokeColor:'#a6bcd3',ticks:{minorTicks:0,drawLabels:true,label:{strokeColor:'#c4d4e8'}}
  }]))
}));
boards.forEach(b=>b.suspendUpdate());
const grid = [];
for (let k=-6;k<=6;k++) for (const vertical of [true,false]) {
  const style = {fixed:true,highlight:false,strokeWidth:k===0?1.8:1,
    strokeColor:vertical?'#5caeca':'#ba98dc',strokeOpacity:k === 0 ? .9 : .43};
  const at = t => vertical ? [k/2,t] : [t,k/2];
  boards[0].create('segment',[at(-3),at(3)],style);
  const curve = boards[1].create('curve',[[],[]],style);
  const samples = Array.from({length:193},(_,i)=>at((i-96)/32));
  grid.push({curve,samples});
}
function warp(map) {
  for (const {curve,samples} of grid) {
    const xs = [], ys = [];
    let last;
    if (map) for (const z of samples) {
      const w = map(z);
      // Leave a gap at a pole or an under-resolved stretch.
      if (!w || (last && Math.hypot(w[0]-last[0],w[1]-last[1])>1)) {
        xs.push(NaN);
        ys.push(NaN);
      }
      if (w) { xs.push(w[0]); ys.push(w[1]); }
      last = w;
    }
    curve.dataX = xs;
    curve.dataY = ys;
  }
}
let points, revealed, map;
const handles = names.map((name,i)=>{
  el('which').add(new Option(name,i));
  const color = colors[i%4];
  const handle = boards[i>>2].create('point',[0,0],{
    name,size:5,strokeColor:color,fillColor:i===7?'#152131':color,
    label:{strokeColor:color,fontSize:15,offset:[9,12]}
  });
  handle.on('drag',()=>{
    points[i] = [handle.X(),handle.Y()];
    el('which').value = i;
    if (i === 3) revealed = false;
    refresh(i%4!==3);
  });
  return handle;
});
const answer = boards[1].create('point',[0,0],{name:'D′',fixed:true,face:'diamond',
  size:6,strokeColor:'#fff',fillColor:'#ffda70',label:{strokeColor:'#fff',offset:[10,-14]}});
const gap = boards[1].create('segment',[handles[7],answer],{
  strokeColor:'#ffda70',dash:2,fixed:true,highlight:false
});
function edit() {
  const z = points[el('which').value];
  el('inf').checked = !z;
  el('re').value = z?.[0] ?? 0;
  el('im').value = z?.[1] ?? 0;
  el('re').disabled = el('im').disabled = !z;
}
function refresh(remap=true) {
  const s = points.slice(0,3), t = points.slice(4,7);
  const sep = Math.min(separation(s),separation(t));
  if (remap) {
    revealed = false;
    map = sep > 1e-10 ? through(s,t) : null;
    warp(map);
  }
  edit();
  const w = map && map(points[3]);
  const show = Boolean(revealed && visible(w));
  answer.setAttribute({visible:show});
  if (show) answer.moveTo(w);
  gap.setAttribute({visible:Boolean(show && visible(points[7]))});
  el('check').disabled = !map;
  el('check').textContent = revealed ? 'Hide answer' : 'Check prediction';
  for (const [offset,id] of [[0,'left'],[4,'right']]) {
    el(id).textContent = points.slice(offset,offset+4).map((z,i)=>
      names[i+offset]+' = '+fmt(z)+(z&&!visible(z)?' (outside)':'')).join('   ·   ');
  }
  const a = ratio(points.slice(0,4)), b = ratio(points.slice(4));
  el('ratios').textContent = map ? 'Cross-ratio  ·  source '+fmt(a)+'   /   guess '+fmt(b)
    +(revealed?'   /   image '+fmt(ratio([...t,w])):'') : '';
  let message = 'Place your guess on the image grid or enter its coordinates.';
  if (!map) message = 'Anchors coincide or are too close to resolve. Separate them with Set point.';
  else if (revealed) {
    const hit = distance(a,b)<.015 && distance(points[7],w)<.03;
    message = (hit?'Within tolerance. ':'Try again. ')+'D′ = '+fmt(w)+(w&&!visible(w)?' (outside the chart)':'');
  }
  if (map && sep<.001) message += ' Nearly coincident anchors make the map sensitive.';
  if (map && s.some(z=>distance(z,points[3])===0)) message += ' D shares an anchor and follows it.';
  el('result').textContent = message;
  boards.forEach(b=>b.update());
}
function sync() {
  boards.forEach(b=>b.suspendUpdate());
  handles.forEach((h,i)=>{
    h.setAttribute({visible:Boolean(visible(points[i]))});
    if (visible(points[i])) h.moveTo(points[i]);
  });
  refresh();
  boards.forEach(b=>b.unsuspendUpdate());
}
function preset(id) {
  const s = [[-1.5,-1],[0,1.5],[1.5,-1],[.5,0]];
  points = [...s,[-2,0],[.5,1],[1,-1.5],[-.5,-1]];
  if (id==='identity') points = [...s,...s.slice(0,3),[-.5,-1]];
  if (id==='inverse') points = [[0,0],[1,0],null,[2,0],null,[1,0],[0,0],[-1,1]];
  el('which').value = 7;
  sync();
}
for (const id of ['reset','identity','inverse']) el(id).onclick = ()=>preset(id);
el('which').onchange = edit;
el('inf').onchange = ()=>{ el('re').disabled = el('im').disabled = el('inf').checked; };
el('apply').onclick = ()=>{
  const z = [el('re').valueAsNumber,el('im').valueAsNumber];
  if (!el('inf').checked && !z.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e12)) {
    el('result').textContent = 'Enter coordinates between −10¹² and 10¹².';
    return;
  }
  points[el('which').value] = el('inf').checked ? null : z;
  sync();
};
el('check').onclick = ()=>{ revealed = !revealed; refresh(false); };
preset('reset');
