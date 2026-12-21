(function(){
'use strict';
var $=function(s){return document.querySelector(s)},$$=function(s){return [].slice.call(document.querySelectorAll(s))};
var calmo=matchMedia('(prefers-reduced-motion:reduce)').matches,mouse=matchMedia('(hover:hover) and (pointer:fine)').matches;
var n=function(v){return v.toLocaleString('pt-BR')},moeda=function(v){return v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})},cheio=function(v){return 'R$\u00a0'+n(v)};
function evento(e,d){d=d||{};d.braco=window.CP_BRACO;d.pagina='nova';try{fbq('trackCustom',e,d)}catch(x){}}

/* mini VSL: só baixa quando a pessoa toca */
var fone=$('#fone'),bt=$('.tocar');
bt.addEventListener('click',function(){
  var v=document.createElement('video');v.src=bt.dataset.video;v.poster=$('.capa-vsl').src;v.controls=true;v.playsInline=true;v.setAttribute('playsinline','');
  $('.vidro').appendChild(v);fone.classList.add('video');bt.remove();var marco={};function mede(n){if(marco[n])return;marco[n]=1;try{fbq('trackCustom','VSL_'+n,{braco:window.CP_BRACO})}catch(e){}}
  v.addEventListener('playing',function(){mede('inicio')});v.addEventListener('timeupdate',function(){if(v.currentTime>v.duration/2)mede('metade')});v.addEventListener('ended',function(){mede('fim')});
  v.focus({preventScroll:true});v.play().catch(function(){});
});

$('.ver-video').addEventListener('click',function(){fone.scrollIntoView({block:'center',behavior:calmo?'auto':'smooth'});if(bt.isConnected)bt.click();else $('.vidro video').play()});


/* cards: a luz segue o mouse; no toque, acende o card do meio da tela */
$$('[data-luz]').forEach(function(c){
  if(mouse){c.addEventListener('pointermove',function(e){var r=c.getBoundingClientRect();c.style.setProperty('--x',e.clientX-r.left+'px');c.style.setProperty('--y',e.clientY-r.top+'px')});
    if(!c.classList.contains('completa')){c.addEventListener('pointerenter',function(){c.classList.add('acesa')});c.addEventListener('pointerleave',function(){c.classList.remove('acesa')})}}
  else if(!c.classList.contains('completa'))new IntersectionObserver(function(es){c.classList.toggle('acesa',es[es.length-1].isIntersecting)},{rootMargin:'-42% 0px -42% 0px'}).observe(c);
});
var ver=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('viu');ver.unobserve(e.target)}})},{threshold:.35});$$('.card').forEach(function(c){ver.observe(c)});

/* proposta: modelo e página */
var lq=$('.leque'),fotos=$$('.leque img');fotos.forEach(function(i){i.dataset.a=i.getAttribute('src')});
function modelo(i){lq.dataset.mod=i;$$('[data-g=mod] button').forEach(function(b,k){b.setAttribute('aria-pressed',k===i)})}
$$('[data-g=mod] button').forEach(function(b,i){b.addEventListener('click',function(){modelo(i)})});fotos.forEach(function(f,i){f.addEventListener('click',function(){modelo(i)})});
$$('[data-g=pag] button').forEach(function(b,i){b.addEventListener('click',function(){$$('[data-g=pag] button').forEach(function(x,k){x.setAttribute('aria-pressed',k===i)});fotos.forEach(function(f){f.src=i?f.dataset.b:f.dataset.a})})});

/* telas e peças: carregam no tempo livre, antes de a pessoa chegar nelas */
addEventListener('load',function(){setTimeout(function(){
  $$('.leque img,.apar img,.fugas img').forEach(function(i){i.loading='eager'});
  setTimeout(function(){fotos.forEach(function(f){new Image().src=f.dataset.b})},2500)},1200)});

/* a barra de R$ 47 sai da frente do pacote */
var bx=$('.barra'),perto=new Set();new IntersectionObserver(function(es){es.forEach(function(e){perto[e.isIntersecting?'add':'delete'](e.target)});bx.classList.toggle('fora',perto.size>0)}).observe($('#ouro'));

/* trilhos que deslizam: dedo (nativo), mouse arrastando e setas */
function trilho(el,cls){
  var t=document.createElement('div');t.className='trilho '+cls;el.parentNode.insertBefore(t,el);t.appendChild(el);
  var ico='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  [['esq',-1,'Ver anteriores'],['dir',1,'Ver mais']].forEach(function(x){var b=document.createElement('button');b.type='button';b.className='seta '+x[0];b.setAttribute('aria-label',x[2]);b.innerHTML=ico;
    b.addEventListener('click',function(){el.scrollBy({left:x[1]*el.clientWidth*.72,behavior:calmo?'auto':'smooth'})});t.appendChild(b)});
  function ver(){var m=el.scrollWidth-el.clientWidth;t.classList.toggle('tem-dir',el.scrollLeft<m-8);t.classList.toggle('tem-esq',el.scrollLeft>8);el.classList.toggle('arrasta',m>8)}
  el.addEventListener('scroll',ver,{passive:true});new ResizeObserver(ver).observe(el);ver();
  var x0=null,s0=0,andou=false;
  el.addEventListener('pointerdown',function(e){andou=false;if(e.pointerType!=='mouse'||e.button||el.scrollWidth<=el.clientWidth+8)return;x0=e.clientX;s0=el.scrollLeft});
  addEventListener('pointermove',function(e){if(x0===null)return;var d=e.clientX-x0;if(!andou&&Math.abs(d)<6)return;andou=true;el.classList.add('pegou');el.scrollLeft=s0-d});
  addEventListener('pointerup',function(){if(x0===null)return;x0=null;setTimeout(function(){el.classList.remove('pegou')},0)});
  el.addEventListener('dragstart',function(e){e.preventDefault()});
  el.addEventListener('click',function(e){if(andou){e.preventDefault();e.stopPropagation();andou=false}},true);
}
trilho($('.passos'),'passo-t');

/* tabela funcionando: mesmos dados da página atual */
var T=[
      { nome: 'Usucapião', titulo: 'Projeto - Usucapião', prazo: 30, f: [[250,2000],[500,2200],[1000,2500],[5000,3000],[10000,5000],[20000,8000],[50000,10000],[100000,15000],[200000,18000],[1e12,20000]], t: 'Elaboração do projeto de usucapião de um imóvel com área de {a}, com planta e memorial descritivo para o processo.' },
      { nome: 'Levantamento topográfico', titulo: 'Medição - Levantamento Topográfico', prazo: 15, f: [[250,1000],[500,1200],[1000,1400],[5000,1600],[10000,1800],[100000,2000],[1000000,2200],[2000000,3000],[5000000,4000],[1e12,6000]], t: 'Levantamento topográfico de campo, com drone e equipamentos de precisão, de um imóvel com área de {a}. Serve de base para as próximas etapas.' },
      { nome: 'Retificação de área', titulo: 'Projeto - Retificação de Área', prazo: 35, f: [[250,3000],[500,3200],[1000,3500],[5000,4000],[10000,5000],[20000,8000],[50000,10000],[100000,15000],[200000,18000],[1e12,20000]], t: 'Elaboração do projeto de retificação de área de um imóvel com área de {a}, com planta e memorial descritivo.' },
      { nome: 'Desmembramento', titulo: 'Projeto - Desmembramento', prazo: 35, f: [[1000,3000],[5000,3200],[10000,3500],[50000,4000],[100000,5000],[200000,8000],[500000,10000],[1000000,15000],[2000000,18000],[1e12,20000]], t: 'Elaboração do projeto de desmembramento de um imóvel com área de {a}, com planta e memorial descritivo.' },
      { nome: 'Georreferenciamento', titulo: 'Projeto - Georreferenciamento', prazo: 35, f: [[50000,3200],[100000,3800],[150000,4400],[200000,5000],[250000,5600],[300000,6000],[500000,6400],[1000000,7400],[1500000,8400],[1e12,10500]], t: 'Elaboração do projeto de georreferenciamento de um imóvel com área de {a}, com planta e memorial descritivo.' },
      { nome: 'Arquitetônico existente', titulo: 'Projeto - Arquitetônico Existente', prazo: 60, f: [[100,2500],[200,3500],[300,4000],[500,5000],[1000,6000],[5000,8000],[1e12,10000]], t: 'Elaboração do projeto arquitetônico de uma obra existente com área de {a}, com plantas e memorial.' }
    ];
var sel=0,area=900,meu=0,A0=50,A1=2e6,campo=$('#area'),corre=$('#corre'),pills=$('.pills'),cm=$('#meu'),usou=false,mostra=0,rq=0,voz;
T.forEach(function(s,i){var b=document.createElement('button');b.type='button';b.textContent=s.nome;b.addEventListener('click',function(){sel=i;calc(1);if(pills.scrollWidth>pills.clientWidth)pills.scrollTo({left:b.offsetLeft-pills.clientWidth/2+b.offsetWidth/2,behavior:calmo?'auto':'smooth'})});pills.appendChild(b)});
trilho(pills,'pill-t');
function rolar(ate){cancelAnimationFrame(rq);var de=mostra,t0=performance.now(),el=$('#cValor');if(calmo||!de){mostra=ate;el.textContent=cheio(ate);return}
  (function q(t){var p=Math.min(1,Math.max(0,(t-t0)/420));mostra=p<1?de+(ate-de)*(1-Math.pow(1-p,3)):ate;el.textContent=cheio(p<1?Math.round(mostra/50)*50:ate);if(p<1)rq=requestAnimationFrame(q)})(t0)}
function compara(tab){var d=tab-meu;
  if(!meu)return 'Digite o seu preço ao lado e veja a diferença.'.replace('ao lado',innerWidth<900?'acima':'ao lado');
  if(d>0)return '<span><b>'+cheio(d)+' a menos</b> do que a tabela. Exemplo de conta: em 4 serviços fechados por mês, a diferença soma <b>'+cheio(d*48)+'</b> em um ano.</span>';
  if(d<0)return '<span><b>Você cobra acima da tabela.</b> No app, você mantém o seu preço e manda uma proposta que explica esse valor.</span>';
  return '<span><b>Mesmo preço da tabela.</b> Falta a proposta que explica esse valor para o cliente.</span>'}
function calc(gesto){
  var s=T[sel],i=s.f.findIndex(function(x){return area<=x[0]});if(i<0)i=s.f.length-1;
  var ini=i?s.f[i-1][0]+1:1,fim=s.f[i][0],max=s.f[s.f.length-1][1],D=$('#degraus'),v=s.f[i][1];
  $('#cFaixa').textContent=fim>=1e12?'Faixa: acima de '+n(ini-1)+' m²':'Faixa: '+n(ini)+' a '+n(fim)+' m²';$('#cTit').textContent=s.nome+', '+n(area)+' m²';$('#cPrazo').textContent=s.prazo;$('#cTxt').textContent=s.t.replace('{a}',n(area)+' m²');rolar(v);
  $('#cDif').innerHTML=compara(v);
  while(D.children.length<s.f.length)D.appendChild(document.createElement('i'));while(D.children.length>s.f.length)D.lastChild.remove();
  s.f.forEach(function(x,k){D.children[k].style.height=14+x[1]/max*86+'%';D.children[k].className=k===i?'on':''});
  [].forEach.call(pills.children,function(b,k){b.setAttribute('aria-pressed',k===sel)});
  var p=Math.min(1,Math.max(0,Math.log(area/A0)/Math.log(A1/A0)));corre.value=p*1000;corre.style.setProperty('--p',p*100+'%');corre.setAttribute('aria-valuetext',n(area)+' m²');
  if(!gesto)return;clearTimeout(voz);voz=setTimeout(function(){$('#cVoz').textContent=s.nome+', '+n(area)+' m²: '+moeda(v)+' na tabela, prazo de '+s.prazo+' dias. '+(meu?$('#cDif').textContent:'')},800);
  if(!usou){usou=true;evento('UsouTabela',{servico:s.nome})}
}
campo.addEventListener('input',function(){area=Math.max(1,Math.min(1e9,+campo.value.replace(/\D/g,'')||1));calc(1)});campo.addEventListener('blur',function(){campo.value=n(area)});
corre.addEventListener('input',function(){var v=A0*Math.pow(A1/A0,corre.value/1000),c=Math.pow(10,Math.max(1,Math.floor(Math.log10(v))-1));area=Math.round(v/c)*c;campo.value=n(area);calc(1)});
cm.addEventListener('input',function(){var q=cm.value.split(','),d=q[0].replace(/\D/g,'').slice(0,7);meu=+d||0;cm.value=d?n(meu)+(q.length>1?','+q[1].replace(/\D/g,'').slice(0,2):''):'';calc(1)});
calc();

/* janela de dados: o Tab não escapa para a página atrás */
$('#pc').addEventListener('keydown',function(e){if(e.key!=='Tab')return;var q=[].filter.call(this.querySelectorAll('button,input'),function(x){return x.offsetParent&&!x.disabled}),u=q[q.length-1];
  if(e.shiftKey&&document.activeElement===q[0]){e.preventDefault();u.focus()}else if(!e.shiftKey&&document.activeElement===u){e.preventDefault();q[0].focus()}});
})();
