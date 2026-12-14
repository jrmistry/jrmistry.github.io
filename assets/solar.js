'use strict';

function solar() {
  const panels = document.querySelector('#panels');
  const bars = document.querySelector('#readings');
  const plot = document.querySelector('#annual');
  const calendar = document.querySelector('#calendar');
  const seasons = ['Winter','Spring','Summer','Fall'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  // Northern Hemisphere, Toronto local dates for 2026. The fall event is Sept 23 in UTC.
  const events = [[2,20,'Spring equinox'],[5,21,'Summer solstice'],[8,22,'Fall equinox'],[11,21,'Winter solstice']];
  const dayOfYear = (month,day) => (Date.UTC(2026,month,day)-Date.UTC(2026,0,1))/86400000;
  const sum = numbers => numbers.reduce((total,n)=>total+n,0);
  const random = randomSource(6721);
  const sunlight = Array.from({length:365},(_,day)=>{
    const angle=2*Math.PI*(day-172)/365;
    const weather=0.86+random()*.2-(random()<.15 ? .4*random() : 0);
    return (1.4+.78*Math.cos(angle))*weather;
  });

  // One year's daily readings per panel. Use the same weather across the roof.
  const readings = [.81,.9,.97,.86,.59,.75,.94,.69].map((factor,i)=>{
    const daily = sunlight.map((value,day)=>{
      const shade=1-.09*Math.cos((day-30)/58+i);
      return value*factor*shade*(.94+random()*.12);
    });
    const monthly = months.map((_,m)=>sum(daily.slice(dayOfYear(m,1),dayOfYear(m+1,1))));
    const seasonal = seasons.map((_,s)=>(monthly[(3*s+11)%12]+monthly[3*s]+monthly[3*s+1])/3);
    return {daily,seasonal,total:sum(daily)};
  });
  const viridis = ['440154','482475','414487','355f8d','2a788e','21918c','22a884','44bf70','7ad151','bddf26','fde725']
    .map(hex=>hex.match(/../g).map(channel=>parseInt(channel,16)));
  function color(value) {
    const t=Math.min(1,Math.max(0,value/65))*(viridis.length-1);
    const i=Math.min(viridis.length-2,Math.floor(t));
    return 'rgb('+viridis[i].map((n,j)=>Math.round(n+(viridis[i+1][j]-n)*(t-i))).join(',')+')';
  }

  let panel=0, season=2;
  function annual() {
    const {daily,total}=readings[panel];
    document.querySelector('#year-title').textContent='Daily output in 2026 · '+total.toFixed(1)+' kWh total';
    const width=Math.max(258,plot.clientWidth);
    const height=178;
    const x=day=>32+(width-48)*day/364;
    const y=kWh=>142-kWh*46;
    plot.setAttribute('viewBox','0 0 '+width+' '+height);
    const path='M'+daily.map((v,d)=>x(d).toFixed(2)+','+y(v).toFixed(2)).join('L');
    let markup='<text x="1" y="15">kWh</text>';
    for(const value of [0,1,2]) {
      markup+='<path d="M32 '+y(value)+'H'+(width-16)+'" stroke="#dbe4ef"/><text x="19" y="'+(y(value)+4)+'">'+value+'</text>';
    }
    markup+='<path fill="#dff5f2" d="'+path+'V142H32Z"/><path d="'+path+'" fill="none" stroke="#177975" stroke-linejoin="round" stroke-width="1.55"/>';
    for(const m of (width<430?[0,3,6,9,11]:[0,2,4,6,8,10,11])) {
      markup+='<text text-anchor="middle" x="'+x(dayOfYear(m,1))+'" y="164">'+months[m]+'</text>';
    }
    events.forEach(([month,day],i)=>{
      const pos=x(dayOfYear(month,day));
      markup+='<path stroke="#485779" stroke-dasharray="4 4" d="M'+pos+' 25V142"/><circle fill="#334865" cx="'+pos+'" cy="14" r="10"/><text text-anchor="middle" style="fill:white" x="'+pos+'" y="18">'+(i+1)+'</text>';
    });
    plot.innerHTML=markup;
  }
  function update() {
    [...panels.children].forEach((button,i)=>{
      const value=readings[i].seasonal[season];
      button.style.backgroundColor=color(value);
      button.setAttribute('aria-pressed',i===panel);
      button.setAttribute('aria-label','Panel '+(i+1)+', '+seasons[season]+', '+value.toFixed(1)+' kWh per month');
      button.title=button.getAttribute('aria-label');
    });
    document.querySelector('.chart-title').textContent='Panel '+(panel+1)+' · '+seasons[season]+' · '+readings[panel].seasonal[season].toFixed(1)+' kWh per month';
    [...bars.children].forEach((bar,s)=>{
      const value=readings[panel].seasonal[s];
      bar.setAttribute('aria-pressed',s===season);
      bar.innerHTML=value.toFixed(1)+'<i style="height:'+value*1.3+'px;background:'+color(value)+'"></i>'+seasons[s];
    });
    annual();
  }
  readings.forEach((_,i)=>{
    const button=document.createElement('button');
    button.innerHTML='<span>'+(i+1)+'</span>';
    button.onclick=()=>{panel=i;update()};
    panels.append(button);
  });
  seasons.forEach((_,i)=>{
    const bar=document.createElement('button');
    bar.onclick=()=>{season=i;update()};
    bars.append(bar);
  });
  events.forEach(([m,d,name],i)=>{
    const label=document.createElement('span');
    label.innerHTML='<b>'+(i+1)+'</b>'+months[m]+' '+d+' · '+name;
    calendar.append(label);
  });
  document.querySelector('#previous-panel').onclick=()=>{panel=(panel+readings.length-1)%readings.length;update()};
  document.querySelector('#next-panel').onclick=()=>{panel=(panel+1)%readings.length;update()};
  new ResizeObserver(annual).observe(plot);
  update();
}
solar();
