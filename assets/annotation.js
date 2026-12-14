'use strict';

function roofEditor() {
  const scene = document.querySelector('#roof-scene');
  const svg = document.querySelector('#outline');
  const vertices = scene.querySelector('.vertices');
  const edges = scene.querySelector('.edges');
  const layer = scene.querySelector('.layers');
  const types = document.querySelector('#types');
  const draw = document.querySelector('#draw');
  const approve = document.querySelector('#approve');
  const undo = document.querySelector('#undo');
  const remove = document.querySelector('#remove');
  const help = document.querySelector('#roof-help');
  const legend = [
    ['Ridge', '#ff9d24', 'High, level edge'],
    ['Hip', '#3dbbff', 'Outer slope'],
    ['Valley', '#d18aff', 'Inner slope'],
    ['Eave', '#52ed9e', 'Lower edge']
  ];
  // Coordinates in the SVG viewBox. A shared index moves all adjoining edges.
  const example = {
    points: [[121,119],[859,179],[819,569],[545,548],[557,433],[95,391],[237,250],[725,291],[705,464]],
    lines: [[0,1,3],[1,2,3],[2,3,3],[3,4,3],[4,5,3],[5,0,3],
            [0,6,1],[5,6,1],[6,7,0],[7,1,1],[7,4,2],[7,8,0],[8,3,1],[8,2,1]]
  };
  const history = [];
  let model = structuredClone(example);
  let selected = -1, type = 0, drawing = false, visible = true, approved = false;
  let start = null, cursor = [500,330];
  const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
  const distance = (p,q) => Math.hypot(p[0]-q[0],p[1]-q[1]);
  function save(snapshot = structuredClone(model)) {
    history.push(snapshot);
    if (history.length > 80) history.shift();
    undo.disabled = false;
  }

  // Walk around each closed face. The opposite winding surrounds the whole roof.
  function faces() {
    const {points,lines} = model;
    const neighbors = points.map(()=>[]);
    for (const [a,b] of lines) {
      neighbors[a].push(b);
      neighbors[b].push(a);
    }
    neighbors.forEach((list,i)=>{
      const angle = j => Math.atan2(points[j][1]-points[i][1],points[j][0]-points[i][0]);
      list.sort((a,b)=>angle(a)-angle(b));
    });
    const visited = new Set(), polygons = [];
    neighbors.forEach((list,i)=>list.forEach(j=>{
      let a=i,b=j,area=0;
      const face=[];
      while (!visited.has(a+':'+b)) {
        visited.add(a+':'+b);
        face.push(points[a]);
        area += points[a][0]*points[b][1]-points[b][0]*points[a][1];
        const next=neighbors[b];
        [a,b]=[b,next[(next.indexOf(a)+next.length-1)%next.length]];
      }
      if(area>1) polygons.push(face);
    }));
    return polygons;
  }

  function paint() {
    const {points,lines} = model;
    let markup = faces().map((face,i)=>'<polygon points="'+face.join(' ')+'" fill="'+
      ['#deedff','#2c61a3','#85deff','#29486b','#e6d0ff','#88f1cf'][i%6]+'" opacity=".22"/>').join('');
    lines.forEach(([a,b,k],i)=>{
      const [x,y]=points[a], [u,v]=points[b];
      const attr=' x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke-linecap="round"';
      markup += '<line'+attr+' stroke="'+(selected===i?'white':'#142642ad')+'" stroke-width="'+(selected===i?17:11)+'"/>';
      markup += '<line'+attr+' stroke="'+legend[k][1]+'" stroke-width="7"/>';
      const target=edges.children[i];
      if (target) {
        target.style.left = (x+u)/20+'%';
        target.style.top = (y+v)/13.34+'%';
        target.style.width = distance(points[a],points[b])/10+'%';
        target.style.transform='translate(-50%,-50%) rotate('+Math.atan2(v-y,u-x)+'rad)';
        target.setAttribute('aria-pressed',selected===i);
      }
    });
    if (drawing) {
      if (start) markup+='<path d="M'+start+'L'+cursor+'" stroke="'+legend[type][1]+'" stroke-width="6" stroke-dasharray="12 6"/>';
      for (const p of [...points,cursor]) markup+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(p===cursor?14:8)+'" stroke="#0c2946" stroke-width="4" fill="white"/>';
    }
    svg.innerHTML=markup;
    [...vertices.children].forEach(button=>{
      const [x,y]=points[button.dataset.point];
      button.style.left=x/10+'%';
      button.style.top=y/6.67+'%';
    });
  }

  function location(event) {
    const box=scene.getBoundingClientRect();
    return [(event.clientX-box.left)/box.width*1000,(event.clientY-box.top)/box.height*667];
  }
  function translate(points,dx,dy) {
    dx=clamp(dx,15-Math.min(...points.map(p=>p[0])),985-Math.max(...points.map(p=>p[0])));
    dy=clamp(dy,15-Math.min(...points.map(p=>p[1])),652-Math.max(...points.map(p=>p[1])));
    points.forEach(p=>{p[0]+=dx;p[1]+=dy});
    paint();
  }
  function arrow(event,points) {
    const step=event.shiftKey?20:5;
    const shift={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[event.key];
    if (!shift) return;
    event.preventDefault();
    if (!drawing) save();
    translate(points,...shift);
  }
  function movable(holder, label, indices, edge=-1) {
    const button=document.createElement('button');
    button.className=edge<0?'vertex':'edge';
    button.setAttribute('aria-label',label+'. Move with arrow keys.');
    if(edge<0) button.dataset.point=indices[0];
    const points=indices.map(i=>model.points[i]);
    let previous, snapshot;
    function select() {
      selected=edge;
      if(edge>=0) type=model.lines[edge][2];
      update();
    }
    button.onclick=select;
    button.onkeydown=e=>{
      select();
      if(edge>=0 && (e.key==='Backspace'||e.key==='Delete')) {
        e.preventDefault();
        remove.click();
      } else arrow(e,points);
    };
    button.onpointerdown=e=>{
      select();
      previous=location(e);
      snapshot=structuredClone(model);
      button.setPointerCapture(e.pointerId);
    };
    button.onpointermove=e=>{
      if (!button.hasPointerCapture(e.pointerId)) return;
      const xy=location(e);
      if (distance(previous,xy)<1) return;
      if (snapshot) save(snapshot);
      snapshot=null;
      translate(points,xy[0]-previous[0],xy[1]-previous[1]);
      previous=xy;
    };
    holder.append(button);
  }

  function update() {
    layer.setAttribute('aria-pressed',visible);
    layer.hidden=drawing;
    svg.style.visibility=visible?'visible':'hidden';
    scene.classList.toggle('drawing',drawing);
    scene.tabIndex=drawing?0:-1;
    draw.lastChild.textContent=drawing?'Cancel':'Draw';
    draw.disabled=approved;
    approve.lastChild.textContent=approved?'Edit':'Approve';
    approve.disabled=drawing||!visible||!model.lines.length;
    remove.disabled=selected<0;
    undo.disabled=!history.length||approved||drawing;
    [...types.children].forEach((button,i)=>{
      button.setAttribute('aria-pressed',type===i && (drawing||selected>=0));
      button.disabled=approved;
    });
    if (drawing) help.textContent='Draw a '+legend[type][0].toLowerCase()+'. Choose '+(start?'the end':'the start')+' by tapping or using the arrows and Enter.';
    else if (!visible) help.textContent='Select Edges to show the annotations.';
    else if (approved) help.textContent='Example approved. Select Edit to make changes.';
    else if (selected>=0) help.textContent='Edge '+(selected+1)+' · '+legend[type][0]+'. Choose a type above to change it.';
    else help.textContent='Select an edge to change its type. Drag an edge or corner to move it.';
    paint();
  }
  function render() {
    edges.replaceChildren();
    vertices.replaceChildren();
    if (!drawing && visible && !approved) {
      const used=new Set();
      model.lines.forEach(([a,b,k],i)=>{
        used.add(a); used.add(b);
        movable(edges,legend[k][0]+' '+(i+1),[a,b],i);
      });
      used.forEach(i=>movable(vertices,'Corner '+(i+1),[i]));
    }
    update();
  }
  function finish() {
    drawing=false;
    start=null;
    selected=-1;
    visible=true;
    approved=false;
    render();
  }
  function place(p) {
    const points=model.points;
    const snap=points.find(q=>distance(q,p)<24);
    cursor=snap?[...snap]:[clamp(p[0],15,985),clamp(p[1],15,652)];
    if (!start) {
      start=[...cursor];
      update();
      return;
    }
    const [a,b]=[start,cursor].map(v=>points.findIndex(q=>distance(v,q)<1));
    if (distance(start,cursor)<25 || model.lines.some(([i,j])=>(i===a&&j===b)||(i===b&&j===a))) {
      help.textContent='Choose a different end point. Edges need two separate ends and cannot repeat.';
      return;
    }
    save();
    model.lines.push([a<0?points.push(start)-1:a,b<0?points.push(cursor)-1:b,type]);
    finish();
    selected=model.lines.length-1;
    update();
    edges.lastChild.focus({preventScroll:true});
  }
  legend.forEach(([name,color,hint],i)=>{
    const button=document.createElement('button');
    button.innerHTML='<span><i style="background:'+color+'"></i>'+name+'</span><small>'+hint+'</small>';
    button.onclick=()=>{
      type=i;
      if(selected>=0) {
        if (model.lines[selected][2]!==type) save();
        model.lines[selected][2]=type;
        render();
      } else if(!drawing) draw.click();
      else {update();scene.focus({preventScroll:true})}
    };
    types.append(button);
  });
  scene.onclick=e=>{
    if(drawing) place(location(e));
    else if(e.target===scene.querySelector('img')) {selected=-1;update()}
  };
  scene.onkeydown=e=>{
    if (!drawing) return;
    if (e.key==='Enter'||e.key===' ') {e.preventDefault();place(cursor)}
    else if (e.key==='Escape') finish();
    else arrow(e,[cursor]);
  };
  layer.onclick=()=>{visible=!visible;selected=-1;render()};
  draw.onclick=()=>{
    if(drawing) return finish();
    selected=-1;
    drawing=visible=true;
    cursor=[500,330];
    render();
    scene.focus({preventScroll:true});
  };
  remove.onclick=()=>{
    save();
    model.lines.splice(selected,1);
    const ids=[...new Set(model.lines.flatMap(([a,b])=>[a,b]))];
    model.points=ids.map(i=>model.points[i]);
    model.lines=model.lines.map(([a,b,k])=>[ids.indexOf(a),ids.indexOf(b),k]);
    finish();
  };
  undo.onclick=()=>{model=history.pop();finish()};
  approve.onclick=()=>{approved=!approved;selected=-1;render()};
  document.querySelector('#reset').onclick=()=>{
    save();
    model=structuredClone(example);
    type=0;
    finish();
  };
  render();
}
roofEditor();
