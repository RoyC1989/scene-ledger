(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();function e(e,t,n){return{id:e,label:t,render(e){e.innerHTML=`<section class="glass panel placeholder"><h1>${t}</h1><p>${n}</p></section>`}}}var t=[{...e(`table`,`Table`,``),render(e){e.innerHTML=`<section class="glass panel placeholder"><h1>Table</h1>
<p>The current scene: Fear, the roll log, the consequence guide, countdowns and the party. It's being built now.</p>
<p>Until then, try the <a class="click" href="mockups/table.html">Table view mockup</a> or the <a class="click" href="mockups/portraits.html">portraits</a>.</p></section>`}},e(`cast`,`Cast`,`NPC cards, with placeholder portraits. Coming after the Table view.`),e(`places`,`Places`,`Location cards. Coming later.`),e(`fights`,`Fights`,`The fight builder, with the adversary types explained plainly. Coming later.`),e(`threads`,`Threads`,`Story threads. Coming later.`),e(`reference`,`Reference`,`Tiers, adversary types and conditions at a glance. Part of this step.`),e(`print`,`Print`,`Choose what to print for a paper campaign. Coming later.`)],n=`Scene Ledger`,r=`<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="d12" viewBox="0 0 120 120">
    <polygon class="f1" points="60.0,29.1 60.0,10.0 89.4,19.5 107.6,44.5 89.4,50.5"/>
    <polygon class="f1" points="30.6,50.5 12.4,44.5 30.6,19.5 60.0,10.0 60.0,29.1"/>
    <polygon class="f2" points="60.0,29.1 89.4,50.5 78.2,85.0 41.8,85.0 30.6,50.5"/>
    <polygon class="f3" points="89.4,50.5 107.6,44.5 107.6,75.5 89.4,100.5 78.2,85.0"/>
    <polygon class="f3" points="41.8,85.0 30.6,100.5 12.4,75.5 12.4,44.5 30.6,50.5"/>
    <polygon class="f4" points="78.2,85.0 89.4,100.5 60.0,110.0 30.6,100.5 41.8,85.0"/>
    <path class="edge" d="M60 10 89.4 19.5 107.6 44.5 107.6 75.5 89.4 100.5 60 110 30.6 100.5 12.4 75.5 12.4 44.5 30.6 19.5Z
      M60 29.1 89.4 50.5 78.2 85 41.8 85 30.6 50.5Z M60 29.1V10M89.4 50.5 107.6 44.5M78.2 85 89.4 100.5M41.8 85 30.6 100.5M30.6 50.5 12.4 44.5"/>
    <text x="60" y="58">12</text>
  </symbol>
</svg>`;function i(e,t){let[n=``,...r]=e.replace(/^#\/?/,``).split(`/`).filter(Boolean).map(decodeURIComponent),i=t[0];if(i===void 0)throw Error(`parseRoute needs at least one view`);return t.includes(n)?{id:n,rest:r}:{id:i,rest:[]}}function a(e,...t){return`#/`+[e,...t].map(encodeURIComponent).join(`/`)}function o(e,t){return e.map(({id:e,label:n})=>{let r=e===t?` class="on" aria-current="page"`:``;return`<a href="${a(e)}"${r}>${n}</a>`}).join(``)}function s(e,t){e.innerHTML=`${r}
<svg class="die hope" viewBox="0 0 120 120" aria-hidden="true"><use href="#d12"/></svg>
<svg class="die fear" viewBox="0 0 120 120" aria-hidden="true"><use href="#d12"/></svg>
<header class="bar">
  <a class="brand" href="#/">
    <svg class="logo" viewBox="0 0 120 120" aria-hidden="true"><use href="#d12"/></svg>
    <span>${n}<small>A GM companion, compatible with Daggerheart</small></span>
  </a>
  <nav class="tabs" aria-label="Views"></nav>
</header>
<main class="page" id="view"></main>`;let a=e.querySelector(`.tabs`),s=e.querySelector(`#view`),c=t.map(e=>e.id),l=()=>{let e=i(location.hash,c),r=t.find(t=>t.id===e.id);a.innerHTML=o(t,r.id),document.title=r.id===c[0]?n:`${r.label} · ${n}`,r.render(s,e.rest)};window.addEventListener(`hashchange`,l),l()}s(document.body,t);