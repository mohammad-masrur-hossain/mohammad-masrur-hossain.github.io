/* Header: clear over the cover photo, solid navy once the page scrolls. */
(function(){
  const top=document.querySelector('.top'); if(!top) return;
  const set=()=>top.classList.toggle('solid',window.scrollY>24);
  addEventListener('scroll',set,{passive:true}); set();
})();

/* Home: when the portrait column is taller than the window, let it scroll to its end before it stays in place. */
(function(){
  const me=document.querySelector('.me'); if(!me) return;
  const set=()=>{const room=window.innerHeight-me.offsetHeight-28; me.style.setProperty('--me-top',Math.min(104,room)+'px');};
  addEventListener('resize',set); addEventListener('load',set); set();
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(set);
})();

/* Citation counts. The numbers are baked into each page, then refreshed from scholar.json
   (updated about once a month with scholar.py). */
(function(){
  const keys=document.querySelectorAll('[data-k]'), tags=document.querySelectorAll('.cites-tag[data-pub]'), cp=document.getElementById('citations');
  if(!keys.length&&!tags.length) return;
  const fmt=n=>Number(n).toLocaleString('en-US');
  const render=d=>{
    keys.forEach(el=>{if(d[el.dataset.k]!=null) el.textContent=fmt(d[el.dataset.k]);});
    tags.forEach(t=>{const n=d.papers&&d.papers[t.dataset.pub]; t.textContent=n>0?'Cited by '+fmt(n):'';});
    if(!cp) return;
    const years=Object.keys(d.per_year||{}).sort(), bars=cp.querySelector('.cbars');
    if(years.length&&bars){
      const max=Math.max(1,...years.map(y=>d.per_year[y])), now=String(new Date().getUTCFullYear());
      bars.replaceChildren(...years.map(y=>{
        const v=d.per_year[y], el=document.createElement('div');
        el.className='cbar lbl'; el.style.setProperty('--v',(v/max).toFixed(3));
        el.innerHTML='<b></b><i></i><span></span>'; el.firstChild.textContent=fmt(v); el.lastChild.textContent=y; return el;
      }));
      bars.setAttribute('aria-label','Citations per year: '+years.map(y=>y+', '+fmt(d.per_year[y])+(y===now?' so far':'')).join('; ')+'.');
    }
    const t=cp.querySelector('time');
    if(t&&d.updated){const dt=new Date(d.updated+'T00:00:00Z'); if(!isNaN(dt)){t.dateTime=d.updated; t.textContent=dt.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});}}
  };
  const baked=document.body.dataset.scholar||'';
  const urls=['https://raw.githubusercontent.com/mohammad-masrur-hossain/mohammad-masrur-hossain.github.io/main/scholar.json','scholar.json'];
  (async()=>{for(const u of urls){try{const r=await fetch(u,{cache:'no-cache'}); if(!r.ok) continue; const d=await r.json(); if(d&&typeof d.citations==='number'&&(!d.updated||d.updated>=baked)){render(d);return;}}catch(e){}}})();
})();

/* Publications: journal papers or preprints, newest or most cited (Dec 24) */
(function(){
  const box=document.querySelector('[data-pubs]'); if(!box) return;
  const ol=box.querySelector('.publist'), all=[...ol.children], st={show:'all',sort:'new'};
  const count=x=>{const m=/\d[\d,]*/.exec(x.querySelector('.cites-tag').textContent); return m?+m[0].replace(/,/g,''):0;};
  const draw=()=>{
    let prev=''; const list=st.sort==='cit'?[...all].sort((a,b)=>count(b)-count(a)):all;
    list.forEach(x=>{
      ol.append(x); x.hidden=st.show!=='all'&&x.dataset.t!==st.show; if(x.hidden) return;
      const y=x.querySelector('.y>span'); y.classList.toggle('vh',st.sort==='new'&&y.textContent===prev); prev=y.textContent;
    });
    box.querySelectorAll('[data-set]').forEach(b=>{const [k,v]=b.dataset.set.split(':'); b.setAttribute('aria-pressed',String(st[k]===v));});
  };
  box.addEventListener('click',e=>{const b=e.target.closest('[data-set]'); if(!b) return; const [k,v]=b.dataset.set.split(':'); st[k]=v; draw();});
})();

/* Photos and micrographs open large on the same page: arrows, swipe or Esc (Dec 24) */
(function(){
  if(!window.HTMLDialogElement) return;
  const pick='a[data-cap]'; let d,img,cap,set=[],at=0,x0=null;
  const go=n=>{at=(n+set.length)%set.length; const a=set[at], w=a.querySelector('img'); img.className=w&&+w.getAttribute('width')<600?'sm':''; img.src=a.href; img.alt=(a.querySelector('img')||{}).alt||''; cap.textContent=a.dataset.cap;};
  const make=()=>{
    d=document.createElement('dialog'); d.className='lbox'; d.setAttribute('aria-label','Picture');
    d.innerHTML='<figure><img alt=""><figcaption></figcaption></figure><button type="button" class="lb-x" aria-label="Close"></button><button type="button" class="lb-p" aria-label="Previous picture"></button><button type="button" class="lb-n" aria-label="Next picture"></button>';
    img=d.querySelector('img'); cap=d.querySelector('figcaption'); document.body.append(d);
    d.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b){if(e.target!==img) d.close(); return;} b.className==='lb-x'?d.close():go(at+(b.className==='lb-n'?1:-1));});
    d.addEventListener('keydown',e=>{if(set.length>1&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault(); go(at+(e.key==='ArrowRight'?1:-1));}});
    d.addEventListener('pointerdown',e=>{x0=e.clientX;}); d.addEventListener('pointerup',e=>{if(x0!==null&&set.length>1&&Math.abs(e.clientX-x0)>60) go(at+(e.clientX<x0?1:-1)); x0=null;});
    d.addEventListener('close',()=>{document.documentElement.classList.remove('lbox-on'); img.removeAttribute('src');});
  };
  document.addEventListener('click',e=>{
    const a=e.target.closest(pick); if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
    e.preventDefault(); if(!d) make();
    const g=a.closest('.pgal,.sem3,.mx'); set=g?[...g.querySelectorAll(pick)]:[a]; d.classList.toggle('one',set.length<2);
    document.documentElement.classList.add('lbox-on'); go(set.indexOf(a)); d.showModal();
  });
})();

/* Research figures that respond (site/figs.py). Buttons with data-set="group:value" set a state; parts with
   data-on="group:value" show in that state. Everything has a sensible default without JavaScript. */
(function(){
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, two=s=>{const i=s.indexOf(':'); return [s.slice(0,i),s.slice(i+1)];};
  document.querySelectorAll('.fx').forEach(fx=>{
    const st={}; (fx.dataset.start||'').split(' ').filter(Boolean).forEach(p=>{const [k,v]=two(p); st[k]=v;});
    const show=()=>{
      fx.querySelectorAll('[data-on]').forEach(el=>el.toggleAttribute('hidden',!el.dataset.on.split(' ').every(c=>{const [k,v]=two(c); return v.split(',').includes(st[k]);})));
      fx.querySelectorAll('[data-set]').forEach(b=>{const [k,v]=two(b.dataset.set); b.setAttribute('aria-pressed',String(st[k]===v));});
      for(const k in st) fx.setAttribute('data-'+k,st[k]);
    };

    /* dots that move along the pipes of a process diagram */
    const fb=fx.querySelector('[data-flow]'); let timer=0;
    const flow=(on,ms)=>{
      clearTimeout(timer);
      if(on&&!fx.dataset.fl){fx.dataset.fl='1'; fx.querySelectorAll('.dg .p:not(.thin):not(.k):not(.o)').forEach(p=>{const c=p.cloneNode(false); c.setAttribute('class','fl'); p.after(c);});}
      fx.classList.toggle('run',on); fb.setAttribute('aria-pressed',String(on&&!ms)); if(on&&ms) timer=setTimeout(()=>flow(false),ms);
    };
    const set=b=>{
      const [k,v]=two(b.dataset.set), was=st[k];
      st[k]=(b.classList.contains('hit')&&was===v)?'none':v; show();
      if(fb&&k==='cycle'&&was!==v&&!calm&&fb.getAttribute('aria-pressed')!=='true') flow(true,4000);
    };
    fx.addEventListener('click',e=>{
      const b=e.target.closest('[data-set]'); if(b){set(b); return;}
      if(fb&&e.target.closest('[data-flow]')) flow(fb.getAttribute('aria-pressed')!=='true');
    });
    fx.addEventListener('keydown',e=>{const b=e.target.closest('.hit'); if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault(); set(b);}});
    if(fb&&!calm&&'IntersectionObserver' in window){
      const io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)){io.disconnect(); if(!fx.classList.contains('run')) flow(true,4800);}},{threshold:.55});
      io.observe(fx);
    }

    /* the line under a chart that reads out a cell, a bar or a row */
    const tip=fx.querySelector('.fx-tip');
    if(tip){
      const put=e=>{const t=e.target.closest('[data-tip]'); if(!t||t.classList.contains('on')) return;
        fx.querySelectorAll('.on').forEach(x=>x.classList.remove('on')); t.classList.add('on'); tip.classList.add('on'); tip.textContent=t.dataset.tip;};
      fx.addEventListener('click',put);
      fx.addEventListener('pointerover',e=>{if(e.pointerType==='mouse') put(e);});
    }

    /* a slider that reads a chart, or the chart itself under the pointer */
    const sl=fx.querySelector('input[type=range]');
    if(sl&&fx.dataset.pts){
      const D=JSON.parse(fx.dataset.pts), pa=fx.querySelector('.pa'), cx=fx.querySelector('.cx'), cd=fx.querySelectorAll('.cd'), out=fx.querySelector('output'), val=fx.querySelectorAll('[data-val]'), nm=fx.querySelectorAll('[data-lab]');
      const at=i=>{
        fx.classList.add('live'); cx.style.left=D.x[i]+'%'; out.textContent=D.lab[i]; sl.setAttribute('aria-valuetext',D.lab[i]);
        cd.forEach((c,n)=>{c.style.left=D.x[i]+'%'; c.style.top=D.y[n][i]+'%';});
        val.forEach((v,n)=>{v.textContent=D.val[n][i];}); nm.forEach(v=>{v.textContent=D.lab[i];});
      };
      sl.addEventListener('input',()=>at(+sl.value));
      const near=e=>{const r=pa.getBoundingClientRect(), p=(e.clientX-r.left)/r.width*100; let b=0; D.x.forEach((x,i)=>{if(Math.abs(x-p)<Math.abs(D.x[b]-p)) b=i;}); sl.value=b; at(b);};
      pa.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons) near(e);}); pa.addEventListener('pointerdown',near);
      at(+sl.value);
    }
    show();
  });

  /* net present value: pick an input, move it by up to 5% (straight lines, as in the paper's figure) */
  document.querySelectorAll('[data-npv]').forEach(fx=>{
    const D=JSON.parse(fx.dataset.npv), rows=[...fx.querySelectorAll('[data-row]')], sl=fx.querySelector('input'), out=fx.querySelector('output'), say=fx.querySelector('.fx-info');
    let on=-1;
    const draw=()=>{
      const p=+sl.value; out.textContent=(p>0?'+':p<0?'−':'')+Math.abs(p)+'%'; sl.setAttribute('aria-valuetext',out.textContent);
      rows.forEach((r,i)=>r.setAttribute('aria-pressed',String(i===on))); if(on<0) return;
      const [name,lo,hi]=D.rows[on], v=p<0?D.base+(D.base-lo)*p/5:D.base+(hi-D.base)*p/5;
      rows[on].querySelector('u').style.left=(v-D.lo)/(D.hi-D.lo)*100+'%';
      const b=document.createElement('b'); b.textContent='$'+v.toFixed(1)+' M'; say.replaceChildren(name+(p?' '+Math.abs(p)+'% '+(p<0?'lower':'higher'):' as planned')+': net present value ',b,'.');
    };
    const pick=r=>{on=rows.indexOf(r); if(+sl.value===0) sl.value=-5; draw();};
    fx.addEventListener('click',e=>{const r=e.target.closest('[data-row]'); if(r) pick(r);});
    fx.addEventListener('keydown',e=>{const r=e.target.closest('[data-row]'); if(r&&(e.key==='Enter'||e.key===' ')){e.preventDefault(); pick(r);}});
    sl.addEventListener('input',()=>{if(on<0) on=0; draw();}); draw();
  });

  /* the verification checklist: answer the questions, read the verdict */
  document.querySelectorAll('[data-check]').forEach(s=>{
    const qs=[...s.querySelectorAll('li')], end=s.querySelector('.end');
    const draw=()=>{
      let open=true;
      qs.forEach(q=>{const a=q.dataset.a||'', bad=a===q.dataset.bad; q.classList.toggle('dim',!open); q.classList.toggle('stop',open&&bad);
        q.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.a===a)); b.disabled=!open;}); if(open&&(bad||!a)&&(bad)) open=false;});
      const all=open&&qs.every(q=>q.dataset.a); end.classList.toggle('hit',all); end.classList.toggle('dim',!open);
    };
    s.addEventListener('click',e=>{const b=e.target.closest('button[data-a]'); if(!b) return; const q=b.closest('li'); q.dataset.a=q.dataset.a===b.dataset.a?'':b.dataset.a; draw();});
  });
})();
