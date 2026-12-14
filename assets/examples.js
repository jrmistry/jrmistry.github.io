'use strict';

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
  const colors=['#444957','#587597','#c4714b','#846453','#8c918d','#d6ba94'];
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
    function shingles(x,y,material) {
      ctx.save();
      ctx.clip();
      const noise=randomSource(Math.floor(x+y*75));
      if(material===0) {
        for(let row=0;row<32;row++) {
          for(let col=-1;col<18;col++) {
            const u=x+col*14+7*(row%2), v=y+6*row;
            rect(u,v,14,1,'#19202870');
            rect(u,v,1,6,'#14182042');
            rect(u+1,v+1,13,5,noise()>.5?'#fffcf51c':'#0c152429');
          }
        }
      } else if(material===1) {
        for(let n=0;n<3700;n++) rect(x+noise()*220,y+noise()*185,2,2,noise()>.5?'#151b2a49':'#ffffff33');
      } else if(material===2) {
        for(let u=x;u<x+220;u+=8) {
          rect(u,y,3,180,'#5d200f70');
          rect(u+4,y,2,180,'#ffdeb555');
        }
        for(let v=y;v<y+180;v+=12) rect(x,v,220,1.4,'#4c241490');
      } else {
        for(let u=x;u<x+220;u+=13) {
          rect(u,y,2,180,'#18234869');
          rect(u+2,y,1.5,180,'#ffffff88');
        }
      }
      ctx.restore();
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
        rect(x,y,305,356,'#8aab5e');
        rect(x,y,306,4,'#bbc0bc');
        rect(x,y+352,306,4,'#bbc0bc');
        const sidewalk = (j+scene)%2 !== 0;
        rect(x+1,y+12,303,332,random()>.5?'#91ab67':'#7b9a59');
        rect(x+196,y+197,69,163,'#c6c5bb');
        if(sidewalk) {
          rect(x,y+321,306,17,'#e0dcd0');
          for(let joint=0;joint<306;joint+=17) rect(x+joint,y+321,1,17,'#86877e');
          rect(x+196,y+321,69,17,'#d6d0c2');
          rect(x+196,y+321,69,1,'#a3a69a');
          rect(x+196,y+338,69,1,'#a3a69a');
        }
        const width = 155+random()*55, left = x+151-width/2, top = y+96+random()*32;
        const depth = 90+random()*36;
        const extension = (i===0 && j===0) || random()>.45;
        const l = left, t = top, r = l+width, b = t+depth, m = (t+b)/2;
        const roof = [[l,t],[r,t],[r,b]];
        if(extension) roof.push([r,b+52],[r-71,b+52],[r-71,b]);
        roof.push([l,b]);
        roofs.push(roof);
        poly(roof.map(([a,b])=>[a+13,b+15]),'#14233270');
        const style=(scene+3*j+i+12)%colors.length;
        poly(roof,colors[style]);
        shingles(l,t,[0,3,2,0,1,1][style]);
        const hip=extension?36:Math.min(depth/2,49);
        const end=r-hip;
        poly([[l,t],[r,t],[end,m],[l+hip,m]],'#fffbe652');
        poly([[l,t],[l+hip,m],[l,b]],'#fff5dc27');
        poly([[l,b],[l+hip,m],[end,m],[extension?r-71:r,b]],'#0816304d');
        poly([[r,t],[end,m],[end,extension?b+17:m],[r,extension?b+52:b]],'#0713287a');
        if (extension) {
          poly([[r-71,b],[end,m],[end,b+17],[r-71,b+52]],'#ffeccb39');
          poly([[r-71,b+52],[end,b+17],[r,b+52]],'#13203552');
        }
        rect(l+56,t+15,11,11,'#e7e6e3');
        if(random()>.52) {
          rect(x+123,y+30,96,50,'#e5dac5');
          rect(x+129,y+36,84,38,'#39b5c9');
        }
        for(let k=0;k<11;k++) {
          const dx = k<6 ? 13+random()*28 : 272+random()*27;
          tree(x+dx,y+35+random()*245,15+random()*25);
        }
        tree(x+90,y+282,29);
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
    document.querySelector('#district-help').textContent = 'Fictional neighborhood ' + scene + (marked ? '. Teal shapes mark the roofs.' : '. Generate a new layout or show the roof labels.');
  }
  document.querySelector('#generate').onclick = () => {scene++;render()};
  labels.onclick = () => {labels.setAttribute('aria-pressed',labels.getAttribute('aria-pressed') !== 'true');render()};
  render();
}
neighborhood();
