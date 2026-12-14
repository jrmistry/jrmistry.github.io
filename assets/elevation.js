'use strict';

function elevation() {
  const canvas=document.querySelector('#heights');
  const ctx=canvas.getContext('2d');
  const regions=document.querySelector('#regions');
  const caption=document.querySelector('#elevation-help');
  const controls=[...document.querySelectorAll('#views button')];
  const samples=[
    {name:'California',left:10.5,top:45,slope:.14,ripple:.57,
      trees:[[-12,-7,3,9],[-13,-2,2.2,6],[12,7,2.6,7],[12,-6,2.4,6],[-10,8,2.8,7]]},
    {name:'Texas',left:45,top:77,slope:-.06,ripple:.35,
      trees:[[-12,4,3.4,7],[11,-7,3.5,9],[-7,-9,2.4,5]]},
    {name:'Florida',left:81,top:83,slope:.014,ripple:.12,
      trees:[[-13,7,2,8],[-12,1,2.3,8],[-12,-6,2.3,8],[10,-8,2.5,7],[13,-1,2,7],[12,5,2,8],[-4,9,2,6]]}
  ];
  let state=samples[0];
  const {width,height}=canvas;
  const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
  const ground=(x,y)=>state.slope*x+state.ripple*(Math.sin(.27*x+.32*y)+.6*Math.cos(.54*y));
  const project=(x,y,z)=>[600+.88*(24*x-15*y),450+.80*(8*x+13*y-30*z),z];
  const footprint=[[-9,-5],[9,-5],[9,7],[3,7],[3,1],[-9,1]];
  const treesAt=(x,y)=>state.trees.reduce((top,[cx,cy,r,h])=>{
    const d=((x-cx)**2+(y-cy)**2)/r**2;
    return d>1?top:Math.max(top,ground(cx,cy)+h-r+r*Math.sqrt(1-d));
  },-Infinity);

  // Fill projected triangles with interpolated light. At any screen pixel the higher
  // sample is closer to the camera, so a depth buffer also handles overlapping crowns.
  function surface(bare) {
    const image=ctx.getImageData(0,0,width,height);
    const pixels=image.data;
    const depth=new Float32Array(width*height).fill(-Infinity);
    function triangle(a,b,c) {
      const [ax,ay]=a, [bx,by]=b, [cx,cy]=c;
      const area=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
      if(Math.abs(area)<.0001) return;
      const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx)));
      const x1=Math.min(width-1,Math.ceil(Math.max(ax,bx,cx)));
      const y0=Math.max(0,Math.floor(Math.min(ay,by,cy)));
      const y1=Math.min(height-1,Math.ceil(Math.max(ay,by,cy)));
      for(let y=y0;y<=y1;y++) {
        for(let x=x0;x<=x1;x++) {
          const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/area;
          const v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/area;
          const w=1-u-v;
          if(Math.min(u,v,w)<-1e-6) continue;
          const z=u*a[2]+v*b[2]+w*c[2];
          const index=y*width+x;
          if(z<depth[index]) continue;
          depth[index]=z;
          for(let k=0;k<3;k++) pixels[4*index+k]=u*a[3][k]+v*b[3][k]+w*c[3][k];
        }
      }
    }
    function quad(a,b,c,d) {
      triangle(a,b,c);
      triangle(c,d,a);
    }
    function mesh(cols,rows,vertex) {
      let last;
      for(let j=0;j<=rows;j++) {
        const row=Array.from({length:cols+1},(_,i)=>vertex(i/cols,j/rows));
        if(j) for(let i=1;i<=cols;i++) quad(last[i-1],last[i],row[i],row[i-1]);
        last=row;
      }
    }
    function vertex(x,y,z,color) {
      return [...project(x,y,z),color];
    }
    function land(x,y) {
      const z=ground(x,y);
      const light=.53+z*.12+.3*(ground(x+.5,y+.5)-z);
      const color=mix([37,79,150],[92,223,201],light);
      let shade=1;
      if(!bare) {
        for(const [tx,ty,r,h] of state.trees) {
          const d=((x-tx-h*.2)**2+(y-ty-h*.26)**2)/(r*r);
          shade=Math.min(shade,.63+.37*Math.min(1,d*.71));
        }
        if((x>-9&&x<10.4&&y>-5&&y<2.9)||(x>3&&x<10.4&&y>1&&y<8.7)) shade*=.76;
      }
      return vertex(x,y,z,color.map(c=>c*shade));
    }
    // Keep the complete ground mesh in both views. The terrain continues under all objects.
    mesh(128,96,(u,v)=>land(u*32-16,v*24-12));
    for(const side of [0,1]) {
      mesh(side?96:128,1,(u,v)=>{
        const x=side?16:u*32-16, y=side?u*24-12:12;
        return vertex(x,y,v?-3.6:ground(x,y),v?[21,46,83]:[42,99,129]);
      });
    }
    if(!bare) {
      const corners=footprint.map(([x,y])=>[x,y,4]);
      const roof=[...corners,[-6,-2,6.4],[6,-2,6.4],[6,4,6.4]];
      const faces=[
        [[0,1,7,6],[211,226,91]],[[1,2,8,7],[147,191,64]],
        [[2,3,8],[246,176,52]],[[3,4,7,8],[255,221,92]],
        [[4,5,6,7],[243,174,50]],[[5,0,6],[255,227,101]]
      ];
      corners.forEach(([x,y,z],i)=>{
        const [u,v]=corners[(i+1)%corners.length];
        const shade=x===u?[44,114,138]:[72,146,164];
        quad(vertex(x,y,-3.3,shade),vertex(u,v,-3.3,shade),
          vertex(u,v,z,mix(shade,[172,231,199],.4)),vertex(x,y,z,mix(shade,[172,231,199],.4)));
      });
      for(const [indices,color] of faces) {
        const pts=indices.map(i=>vertex(...roof[i],roof[i][2]>4?mix(color,[255,247,134],.57):color));
        if(pts.length===4) quad(...pts);
        else triangle(...pts);
      }
      for(const [cx,cy,r,h] of state.trees) {
        const base=ground(cx,cy);
        mesh(16,1,(u,v)=>{
          const angle=u*2*Math.PI;
          return vertex(cx+.24*Math.cos(angle),cy+.24*Math.sin(angle),base-.3+v*(h-r+.3),[49,96,99]);
        });
        mesh(48,28,(u,v)=>{
          const lon=u*2*Math.PI,lat=(v-.5)*Math.PI;
          const nx=Math.cos(lon)*Math.cos(lat), ny=Math.sin(lon)*Math.cos(lat), nz=Math.sin(lat);
          const light=Math.max(0,-.59*nx-.32*ny+.74*nz);
          const color=mix([16,105,101],[175,230,112],.14+light*.82+.13*nz);
          return vertex(cx+r*nx,cy+r*ny,base+h-r+r*nz,color);
        });
      }
    }
    ctx.putImageData(image,0,0);
  }

  function points() {
    const random=randomSource(801);
    const palette=Array.from({length:121},(_,i)=>'hsl('+(222-i*1.75)+' 85% 60%)');
    for(let y=-12;y<12;y+=.148) {
      for(let x=-16;x<16;x+=.148) {
        const a=x+.12*random(),b=y+.12*random();
        const main=Math.min(9-Math.abs(a),3-Math.abs(b+2));
        const wing=Math.min(3-Math.abs(a-6),6-Math.abs(b-1));
        const edge=Math.max(main,wing);
        const z=Math.max(ground(a,b),treesAt(a,b),edge>=0?4+.8*edge:-Infinity);
        const [u,v]=project(a,b,z);
        ctx.fillStyle=palette[Math.max(0,Math.min(120,Math.round((z+3)*10)))];
        ctx.fillRect(u,v,2.6,2.6);
      }
    }
  }

  function show(mode) {
    controls.forEach((button,i)=>button.setAttribute('aria-pressed',i===mode));
    regions.hidden=mode!==0;
    canvas.hidden=mode===0;
    if(mode!==0) {
      ctx.fillStyle='#102134';
      ctx.fillRect(0,0,width,height);
      if(mode===1) points();
      else surface(mode===2);
      ctx.font='500 32px monospace';
      ctx.fillStyle='#eef6ff';
      ctx.fillText(state.name+' / '+controls[mode].textContent,36,53);
    }
    const descriptions=[
      'Select a state to explore a fictional property.',
      'Each dot represents a laser measurement. Warm colors show higher points.',
      'The ground continues beneath buildings and trees.',
      'The surface includes roof sections and tree crowns.'
    ];
    caption.textContent=(mode?'Example · '+state.name+'. ':'')+descriptions[mode];
    canvas.setAttribute('aria-label',caption.textContent);
  }
  for(const sample of samples) {
    const button=document.createElement('button');
    button.textContent=sample.name;
    button.style.left=sample.left+'%';
    button.style.top=sample.top+'%';
    button.dataset.state=sample.name;
    button.onclick=()=>{state=sample;show(3);controls[3].focus({preventScroll:true})};
    regions.append(button);
  }
  controls.forEach((button,i)=>button.onclick=()=>show(i));
  show(3);
}
elevation();
