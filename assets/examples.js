'use strict';

// The example is local to this tab. All coordinates use the same 1000 × 667 image space.
function roofEditor() {
  const scene = document.querySelector('#roof-scene');
  const outline = document.querySelector('#outline');
  const vertices = scene.querySelector('.vertices');
  const layer = scene.querySelector('.layers');
  const draw = document.querySelector('#draw');
  const approve = document.querySelector('#approve');
  const help = document.querySelector('#roof-help');
  const original = [[121,119],[859,179],[819,569],[545,548],[557,433],[95,391]];
  const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
  let points, drawing, approved, visible, cursor;

  function redraw() {
    const coords = points.map(p => p.join(',')).join(' ');
    const color = approved ? '#6dff92' : '#43f8ff';
    const shape = drawing ? 'polyline' : 'polygon';
    outline.innerHTML = '<' + shape + ' points="' + coords + '" fill="' + color + '" fill-opacity=".21" stroke="' + color + '" stroke-width="6" stroke-linejoin="round"/>';
    if (drawing) {
      outline.innerHTML += '<circle cx="' + cursor[0] + '" cy="' + cursor[1] + '" r="17" stroke="white" stroke-width="4" fill="#16263e" />';
      for (const [x,y] of points) outline.innerHTML += '<circle cx="' + x + '" cy="' + y + '" r="10" fill="white"/>';
    }
    for (const [i, button] of [...vertices.children].entries()) {
      button.style.left = points[i][0]/10 + '%';
      button.style.top = points[i][1]/6.67 + '%';
    }
  }

  function position(event) {
    const box = scene.getBoundingClientRect();
    return [clamp((event.clientX-box.left)/box.width*1000, 30,970),clamp((event.clientY-box.top)/box.height*667,30,637)];
  }

  function move(event, point) {
    const step = event.shiftKey ? 20 : 5;
    const delta = {ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[event.key];
    if (!delta) return;
    event.preventDefault();
    point[0] = clamp(point[0]+delta[0],30,970);
    point[1] = clamp(point[1]+delta[1],30,637);
    redraw();
  }

  function corner(p, index) {
    const button = document.createElement('button');
    button.className = 'vertex';
    button.setAttribute('aria-label', 'Move corner ' + (index+1) + ' with arrow keys');
    button.onkeydown = event => move(event,p);
    button.onpointerdown = event => button.setPointerCapture(event.pointerId);
    button.onpointermove = event => {
      if (!button.hasPointerCapture(event.pointerId)) return;
      [p[0],p[1]] = position(event);
      redraw();
    };
    vertices.append(button);
  }

  function render() {
    layer.setAttribute('aria-pressed', visible);
    layer.hidden = drawing;
    outline.style.visibility = visible ? 'visible' : 'hidden';
    vertices.replaceChildren();
    if (!drawing && visible && !approved) points.forEach(corner);
    scene.classList.toggle('drawing', drawing);
    scene.tabIndex = drawing ? 0 : -1;
    draw.lastChild.textContent = drawing ? 'Finish' : 'Draw';
    approve.lastChild.textContent = approved ? 'Edit' : 'Approve';
    approve.disabled = drawing || !visible;
    if (drawing) help.textContent = 'Tap each corner, then select Finish. You can also move the dot with arrow keys and press Enter.';
    else if (!visible) help.textContent = 'Example image. Select Outline to see the roof label.';
    else if (approved) help.textContent = 'Outline approved in this example. Select Edit to adjust it.';
    else help.textContent = 'Example image. Drag a corner or use the arrow keys.';
    redraw();
  }
  function reset() {
    points = original.map(p => [...p]);
    drawing = approved = false;
    visible = true;
    render();
  }

  function addPoint(p) {
    if (points.some(q => Math.hypot(p[0]-q[0],p[1]-q[1]) < 30)) {
      help.textContent = 'Choose a different corner. Select Finish to close the outline.';
      return;
    }
    points.push([...p]);
    help.textContent = points.length + ' corners. ' + (points.length < 3 ? 'Add at least three corners in total.' : 'Select Finish to close the outline.');
    redraw();
  }
  scene.onclick = e => {
    if (drawing) {
      cursor = position(e);
      addPoint(cursor);
    }
  };
  scene.onkeydown = e => {
    if (!drawing) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      addPoint(cursor);
    } else if (e.key === 'Escape') reset();
    else move(e,cursor);
  };
  layer.onclick = () => { visible = !visible; render(); };
  draw.onclick = () => {
    if (drawing && points.length < 3) {
      help.textContent = 'Add at least three corners to finish the outline.';
      return;
    }
    drawing = !drawing;
    approved = false;
    visible = true;
    if (drawing) {
      points = [];
      cursor = [500,330];
      scene.setAttribute('aria-label', 'Draw a roof outline with arrow keys and Enter');
    } else scene.removeAttribute('aria-label');
    render();
    if (drawing) scene.focus({preventScroll:true});
  };
  approve.onclick = () => { approved = !approved; render(); };
  document.querySelector('#reset').onclick = reset;
  reset();
}
roofEditor();

// A repeatable scene keeps the houses and their labels in the same place.
function randomSource(seed) {
  return () => {
    seed = (Math.imul(1664525, seed)+1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function neighborhood() {
  const canvas = document.querySelector('#district');
  const ctx = canvas.getContext('2d');
  const labels = document.querySelector('#labels');
  let scene = 1;
  function render() {
    const random = randomSource(scene*4542);
    const marked = labels.getAttribute('aria-pressed') === 'true';
    function rect(x,y,w,h,fill) {
      ctx.fillStyle = fill;
      ctx.fillRect(x,y,w,h);
    }
    function poly(points,color) {
      ctx.beginPath();
      points.forEach(([x,y]) => ctx.lineTo(x,y));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    function tree(x,y,r) {
      const gradient = ctx.createRadialGradient(x-r*.45,y-r*.45,0,x,y,r);
      gradient.addColorStop(0,'#aebb59');
      gradient.addColorStop(.65,'#537940');
      gradient.addColorStop(1,'#214b38');
      ctx.fillStyle = '#102c2499';
      ctx.beginPath();
      ctx.arc(x+r*.5,y+r*.55,r,0,Math.PI*2);
      ctx.fill();
      ctx.fillStyle = gradient;
      ctx.beginPath();
      for(let a=0; a<6.28; a+=.2) {
        const d = r*(.83+random()*.23);
        ctx.lineTo(x+d*Math.cos(a), y+d*Math.sin(a));
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.save();
    ctx.translate(600,400);
    ctx.rotate(.115+(scene%4)*.045);
    rect(-800,-650,1600,1300,'#79818a');
    const roofs = [];
    for(let j=-1;j<=1;j++) {
      for(let i=-2;i<=2;i++) {
        const x = i*306-151, y = j*454-178;
        rect(x,y,305,356,'#e3dcd1');
        rect(x+1,y+12,303,332,random()>.5?'#91ab67':'#7b9a59');
        rect(x+196,y+197,69,163,'#c6c5bb');
        rect(x+190,y+344,82,2,'#b0afa8');
        const width = 155+random()*55, left = x+151-width/2, top = y+96+random()*32;
        const depth = 90+random()*36;
        const extension = (i===0 && j===0) || random()>.45;
        const l = left, t = top, r = l+width, b = t+depth, m = (t+b)/2;
        const roof = [[l,t],[r,t],[r,b]];
        if(extension) roof.push([r,b+52],[r-71,b+52],[r-71,b]);
        roof.push([l,b]);
        roofs.push(roof);
        poly(roof.map(([a,b])=>[a+13,b+15]),'#14233270');
        const palette = random()>.63 ? ['#d99b76','#98553f','#ba7553','#633e36'] : ['#a6acb0','#575e67','#828891','#424851'];
        poly(roof,palette[1]);
        poly([[l,t],[r,t],[r-43,m],[l+43,m]],palette[0]);
        poly([[l,t],[l+43,m],[l,b]],palette[2]);
        poly([[r,t],[r-43,m],[r,b]],palette[3]);
        if (extension) {
          poly([[r-71,b],[r-36,m],[r-36,b+23],[r-71,b+52]],palette[2]);
          poly([[r,b],[r-36,m],[r-36,b+23],[r,b+52]],palette[3]);
        }
        rect(l+56,t+15,11,11,'#e7e6e3');
        if(random()>.52) {
          rect(x+123,y+30,96,50,'#e5dac5');
          rect(x+129,y+36,84,38,'#39b5c9');
        }
        for(let k=0;k<11;k++) {
          const dx = k<6 ? 13+random()*28 : 272+random()*27;
          tree(x+dx,y+25+random()*280,15+random()*25);
        }
        tree(x+90,y+290,29);
        tree(x+89,y+56,43);
      }
    }
    if(marked) {
      rect(-800,-650,1600,1300,'#0e192dd1');
      roofs.forEach(roof=>{
        poly(roof,'#46ded3');
        ctx.strokeStyle='#adfffa';
        ctx.lineWidth=3;
        ctx.stroke();
      });
    }
    ctx.restore();
    document.querySelector('#district-help').textContent = 'Fictional neighborhood ' + scene + (marked ? '. Blue shapes mark the roofs.' : '. Generate a new layout or show the roof labels.');
  }
  document.querySelector('#generate').onclick = () => {scene++;render()};
  labels.onclick = () => {labels.setAttribute('aria-pressed',labels.getAttribute('aria-pressed') !== 'true');render()};
  render();
}
neighborhood();

// Illustrative elevations in meters. No survey data or network calls.
function elevation() {
  const canvas = document.querySelector('#heights');
  const ctx = canvas.getContext('2d');
  const regions = document.querySelector('#regions');
  const caption = document.querySelector('#elevation-help');
  const controls = [...document.querySelectorAll('#views button')];
  const samples = [
    {label:'West',x:22,y:42,slope:.17},
    {label:'Plains',x:49,y:40,slope:.018},
    {label:'East',x:75,y:49,slope:-.075},
  ];
  let region = samples[0];
  function map() {
    ctx.fillStyle = '#ebf3fb';
    ctx.fillRect(0,0,1200,800);
    ctx.strokeStyle = '#cbd9e9';
    ctx.lineWidth = 1;
    for (let i=0;i<1200;i+=60) {
      ctx.beginPath();
      ctx.moveTo(i,0);ctx.lineTo(i,800);
      ctx.moveTo(0,i);ctx.lineTo(1200,i);
      ctx.stroke();
    }
    const land = new Path2D('M150 52L188 78L196 51Q453 119 620 105L651 128L708 132L670 184L723 154L795 181L820 223L777 226L783 279L819 251L841 219L887 221L932 175L996 164L1020 85L1043 81L1063 140L1020 179L1025 217L982 222L945 265L938 304L951 344L901 388L842 446L901 576L885 616L851 591L807 486L764 472L730 498L663 505L692 530L647 531L618 506L570 517L503 572L518 622L458 598L412 539L386 521L363 547L300 487L301 464L224 454L153 407L104 403L89 363L55 338L34 213L99 119Z M116 550L156 521L228 556L231 639L299 702L269 699L201 656L159 684L93 707L154 654L108 650L72 598L120 585L87 558Z M365 671L387 693L368 712L354 688Z M339 655l10 11-13 7-10-10Z M300 645l11 5-4 9-13-4Z');
    ctx.save();
    ctx.translate(27,30);
    ctx.fillStyle='#bed8d1';
    ctx.strokeStyle='#377871';
    ctx.lineWidth=4;
    ctx.fill(land);ctx.stroke(land);
    ctx.clip(land);
    for(let i=0;i<85;i++) {
      ctx.beginPath();
      for(let j=0;j<800;j+=5) ctx.lineTo(i*16+38*Math.sin(j/61+i*.17)+18*Math.cos(j/37),j);
      ctx.lineWidth=2;
      ctx.strokeStyle='#548f8c66';
      ctx.stroke();
    }
    ctx.restore();
  }

  function terrain(mode) {
    const random = randomSource(801);
    ctx.fillStyle='#102134';
    ctx.fillRect(0,0,1200,800);
    const scatter = mode === 1;
    const ground = mode === 2;
    const trees = [[-12,-8,3,9],[-13,-3,2.2,6],[11,7,3,8],[13,-6,2.2,6],[-10,9,2.2,6]];
    // Project a common grid so each view aligns with the others.
    const step = scatter ? .155 : .091;
    for(let y=-12; y<=12; y+=step) {
      for(let x=-16; x<=16; x+=step) {
        const a = x+(random()-.5)*step*.75, b = y+(random()-.5)*step*.75;
        const base = region.slope*a+.28*Math.sin(b*.6)+.14*Math.cos(a*.5);
        let height = 0;
        if (!ground) {
          const main = Math.min(9-Math.abs(a), 3.3-Math.abs(b+1.8));
          const side = Math.min(3-Math.abs(a-6), 6-Math.abs(b-1));
          const roof = Math.max(main,side);
          if (roof>=0) height = 4+roof*.9;
          for(const [tx,ty,r,h] of trees) {
            const d = ((a-tx)**2+(b-ty)**2)/r**2;
            if(d<1) height = h*(.4+.6*Math.sqrt(1-d))*(.76+.24*random());
          }
        }
        const z = base+height;
        const u=600+23.5*a-14.8*b, v=449+7.6*a+12.8*b-32*z;
        const normalized = Math.max(0,Math.min(1,(z+3)/12));
        const hue = 222-211*normalized;
        ctx.fillStyle = 'hsl('+hue+' 85% '+ (44+normalized*22+random()*9) +'%)';
        ctx.fillRect(u,v,scatter?2.8:4,scatter?2.8:4);
      }
    }
    ctx.font='500 26px monospace';
    ctx.fillStyle='#e7f1fe';
    ctx.fillText(region.label + ' / ' + controls[mode].textContent,40,57);
    const scale=ctx.createLinearGradient(846,0,1146,0);
    for(let i=0;i<=10;i++) scale.addColorStop(i/10,'hsl('+(222-i*21)+' 85% 60%)');
    ctx.fillStyle=scale;
    ctx.fillRect(846,730,300,10);
    ctx.fillStyle='#e7f1fe';
    ctx.font='24px monospace';
    ctx.fillText('Low',846,716);
    ctx.fillText('High',1086,716);
  }
  function show(mode) {
    controls.forEach((button,i)=>button.setAttribute('aria-pressed',i===mode));
    regions.hidden = mode!==0;
    if(mode===0) map();
    else terrain(mode);
    const descriptions = [
      'Choose a region on this illustrated U.S. map.',
      'Each dot represents a laser measurement. Warm colors show higher points.',
      'Ground height excludes buildings and trees.',
      'Surface height includes the roof and trees.'
    ];
    caption.textContent = (mode ? 'Example · ' + region.label + '. ' : '') + descriptions[mode];
    canvas.setAttribute('aria-label',caption.textContent);
  }
  for(const item of samples) {
    const button=document.createElement('button');
    button.textContent=item.label;
    button.style.left=item.x+'%';
    button.style.top=item.y+'%';
    button.onclick=()=>{region=item;show(1);controls[1].focus({preventScroll:true})};
    regions.append(button);
  }
  controls.forEach((button,i)=>button.onclick=()=>show(i));
  show(1);
}
elevation();

function solar() {
  const panels = document.querySelector('#panels');
  const readings = document.querySelector('#readings');
  const seasons = ['Winter','Spring','Summer','Fall'];
  const values = [[16,35,46,29],[21,41,54,32],[18,37,51,30],[20,38,46,31],
                  [13,25,34,22],[19,37,53,30],[20,42,55,31],[16,31,49,25]];
  function select(index) {
    [...panels.children].forEach((panel,i)=>panel.setAttribute('aria-pressed',i===index));
    document.querySelector('.chart-title').textContent = 'Panel ' + (index+1) + ' · Average monthly energy (kWh)';
    readings.replaceChildren();
    values[index].forEach((value,i)=>{
      const bar = document.createElement('span');
      const fill = document.createElement('i');
      fill.style.height = value*1.45+'px';
      bar.append(value,fill,seasons[i]);
      readings.append(bar);
    });
  }
  values.forEach((_,index)=>{
    const panel = document.createElement('button');
    panel.textContent = index+1;
    panel.setAttribute('aria-label','Panel '+(index+1));
    panel.onclick = ()=>select(index);
    panels.append(panel);
  });
  select(0);
}
solar();
