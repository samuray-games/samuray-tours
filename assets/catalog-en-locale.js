/* Localize presentation in place; leave the canonical tour objects, form values, and handlers alone. */
(function () {
  'use strict';
  var w = window, d = document, storageKey = 'samuray-catalog-language';
  var locale = new URL(w.location.href).searchParams.get('lang');
  if (locale !== 'en' && locale !== 'ru') {
    try { locale = w.localStorage.getItem(storageKey); } catch (_) {}
  }
  locale = locale === 'en' ? 'en' : 'ru';
  var originals = new WeakMap(), attrs = new WeakMap(), details = new WeakMap();
  var attrNames = ['alt','aria-label','title','placeholder','content'];
  var scopes = ['header','main','footer','#modalContent','#applyFormWrap','head title',
    'head meta[name="description"]','head meta[property^="og:"]','head meta[name^="twitter:"]'];
  var missing = new Set(), localeHome = d.querySelector('.nav-actions');
  function dictionary(s) {
    var base=w.SAMURAY_EN_TEXT || {}, visual=w.SAMURAY_EN_VISUAL || {};
    if(Object.prototype.hasOwnProperty.call(base,s)) return base[s];
    if(Object.prototype.hasOwnProperty.call(visual,s)) return visual[s];
    return null;
  }
  function display(s) {
    if (locale !== 'en' || !s) return s;
    var str=String(s), raw=str.trim(), normalized=raw.replace(/\u00a0/g,' '), translated=dictionary(raw);
    if (translated == null && raw!==normalized) translated=dictionary(normalized);
    if(translated==null && normalized.includes(' • ')) translated=normalized.split(' • ').map(display).join(' • ');
    if (translated == null) {
      var count=normalized.match(/^(\d+) (?:маршрут|маршрута|маршрутов)$/);
      var time=normalized.match(/^(\d+(?:[–-]\d+)?) (?:час|часа|часов)(?: (\d+) минут(?:а|ы)?)?$/);
      var price=normalized.match(/^([+\d ₽-]+) за группу до (\d+) человек$/);
      if(count) translated=count[1]+(count[1]==='1'?' tour':' tours');
      else if(time) translated=time[1]+(time[1]==='1'?' hour':' hours')+(time[2]?' '+time[2]+' minutes':'');
      else if(price) translated=price[1]+' for a group of up to '+price[2];
      else if(/^Подробнее: /.test(raw)) translated='Details: '+display(raw.slice('Подробнее: '.length));
      else if(/ ₽|₽|^(\+|\()?[\d ]+ /.test(normalized)) {
        translated=raw.replace(/за приватную группу до (\d+) человек/g,'for a private group of up to $1')
          .replace(/за группу до (\d+) человек/g,'for a group of up to $1')
          .replace(/за каждого следующего гостя/g,'per additional guest')
          .replace(/с человека|за человека/g,'per person').replace(/приватный формат от/g,'private tour from').replace(/приватный формат/g,'private tour')
          .replace(/приватно/g,'private tour').replace(/от (?=\d)/g,'from ')
          .replace(/транспорт, входы и питание оплачиваются отдельно/g,'transport, admission, and meals cost extra');
      }
    }
    if (translated==null || translated===raw) {
      if (/[А-Яа-яЁё]/.test(raw)) missing.add(raw);
      return str;
    }
    return str.replace(raw, function () {return translated;});
  }
  function transformNode(n) {
    if(!n.parentElement || n.parentElement.closest('script,style,noscript,textarea,[data-no-catalog-i18n]')) return;
    var current=n.nodeValue, old=originals.get(n);
    var base=old && old.rendered===current ? old.base : current;
    var next=display(base);
    originals.set(n,{base:base,rendered:next});
    if(next!==current) n.nodeValue=next;
  }
  function transformAttribute(e,k) {
    var cur=e.getAttribute(k);
    if(cur==null) return;
    var old=attrs.get(e)||{}, value=old[k], base=value&&value.rendered===cur?value.base:cur;
    var next=display(base);
    old[k]={base:base,rendered:next}; attrs.set(e,old);
    if(next!==cur) e.setAttribute(k,next);
  }
  function original(e) {
    if(!e)return '';
    return Array.from(e.childNodes).map(function(n){
      if(n.nodeType!==3) return original(n);
      var p=originals.get(n); return p&&p.rendered===n.nodeValue?p.base:n.nodeValue;
    }).join('');
  }
  function equals(e,s) { return e && (e.textContent===s || original(e)===s || e.textContent===display(s)); }
  function longBodies() {
    var table=w.SAMURAY_EN_LONG || {};
    d.querySelectorAll('.tour-long-description__body[data-catalog-tour]').forEach(function(el){
      var item=details.get(el);
      if(!item) {
        item={ru:el.innerHTML, applied:'ru'};
        details.set(el,item);
      }
      var value=locale==='en' && table[el.getAttribute('data-catalog-tour')];
      var target=value?'en':'ru';
      if(value || locale!=='en') {
        if(item.applied!==target) { el.innerHTML=value||item.ru; item.applied=target; }
        if(!el.hasAttribute('data-no-catalog-i18n'))el.setAttribute('data-no-catalog-i18n','');
      }
    });
  }
  function render() {
    var nav=d.querySelector('[data-catalog-locale]');
    var open=d.querySelector('.modal.open');
    if(nav) {
      var target=open||localeHome;
      if(target&&nav.parentElement!==target)target.appendChild(nav);
      nav.setAttribute('aria-label',locale==='en'?'Catalog language':'Язык каталога');
      nav.classList.toggle('in-dialog',!!open);
      nav.querySelectorAll('[data-catalog-language]').forEach(function(b){
        b.setAttribute('aria-pressed',String(b.getAttribute('data-catalog-language')===locale));
      });
    }
    d.documentElement.lang=locale;
    longBodies();
    d.querySelectorAll(scopes.join(',')).forEach(function(el){
      var t=d.createTreeWalker(el,NodeFilter.SHOW_TEXT);
      for(var n=t.nextNode(); n; n=t.nextNode()) transformNode(n);
      attrNames.forEach(function(k){
        transformAttribute(el,k);
        el.querySelectorAll('['+k+']').forEach(function(e){ transformAttribute(e,k); });
      });
    });
  }
  var queued=false;
  function schedule(){ if(!queued){queued=true; w.requestAnimationFrame(function(){queued=false;render();});} }
  function set(value, write) {
    locale=value==='en'?'en':'ru';
    if(write) {
      var url=new URL(w.location.href);
      url.searchParams.set('lang',locale);
      w.history.replaceState(w.history.state,'',url.pathname+url.search+url.hash);
      try {w.localStorage.setItem(storageKey,locale);} catch (_) {}
    }
    var pos=[w.scrollX,w.scrollY], modal=d.querySelector('.modal.open');
    var inner=modal&&modal.scrollTop;
    render();
    if(write){w.scrollTo({left:pos[0],top:pos[1],behavior:'instant'});if(modal)modal.scrollTop=inner;}
  }
  w.SAMURAY_CATALOG_LOCALE={display:display, original:original, equals:equals,
    language:function(){return locale;}, audit:function(){render();return Array.from(missing);}};
  d.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-catalog-language]');
    if(b)set(b.getAttribute('data-catalog-language'),true);
  });
  w.addEventListener('popstate',function(){
    var value=new URL(w.location.href).searchParams.get('lang');
    if(value==='en'||value==='ru')set(value,false); else schedule();
  });
  if(d.readyState==='loading') d.addEventListener('DOMContentLoaded',render,{once:true}); else render();
  var observer=new MutationObserver(schedule);
  d.querySelectorAll('#grid,#filters,#count,#modalContent,#applyFormWrap').forEach(function(el){
    observer.observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:['alt','aria-label','title','placeholder']});
  });
  d.querySelectorAll('.modal').forEach(function(el){observer.observe(el,{attributes:true,attributeFilter:['class']});});
  var grid=d.getElementById('grid');
  if(grid&&grid.parentElement)observer.observe(grid.parentElement,{childList:true});
})();
