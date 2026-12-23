(function(){var d=document.documentElement,q=window.matchMedia?matchMedia('(prefers-color-scheme: light)'):{matches:false},K='insider-theme',D='dark';
function pick(){var v;try{v=localStorage.getItem(K)}catch(e){}return v==='light'||v==='dark'||v==='auto'?v:D}
function show(p){var l=p==='light'||(p==='auto'&&q.matches);d.setAttribute('data-theme-pick',p);d.setAttribute('data-theme',l?'light':'dark');var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=l?'#EDF1F6':'#0A1A2F'}
var now=pick();show(now);
var again=function(){if(now==='auto')show(now)};q.addEventListener?q.addEventListener('change',again):q.addListener&&q.addListener(again);
document.addEventListener('DOMContentLoaded',function(){var s=document.getElementById('site-theme-select');if(!s)return;s.value=now;s.addEventListener('change',function(){now=s.value;try{localStorage.setItem(K,now)}catch(e){}show(now)})});
})();
