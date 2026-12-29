// Full-text help stays on the device. Never put the query in a URL, storage or a request.
(() => {
  const find = document.querySelector('#help-query');
  const source = window.clipDockArticles;
  if (!Array.isArray(source) || !find) return;
  const zh = document.documentElement.lang === 'zh-CN';
  const root = zh ? '/docs/zh-cn/' : '/docs/';
  const area = document.querySelector('.search-unit');
  const list = area.querySelector('#matches');
  const status = area.querySelector('.live');
  const normalize = text => text.normalize('NFKC').toLowerCase()
      .replaceAll('control', 'ctrl').replaceAll('＋', '+').replace(/[\s+·/()_.：:\x60-]+/g,'');
  const topics = source.map(
    ([slug, group, en, cn, tags, content]) => ({
      slug, preview: group === 'preview', title: zh ? cn : en,
      heading: normalize(en+' '+cn), keywords: normalize(tags), all: normalize(content)
    })
  );
  // Visitors often describe a symptom, while the manual uses the control name.
  const aliases = {
    '微信': 'import', 'wechat':'import', 'qq截图':'import', '粘贴':'import',
    '截图保存在哪里':'snipping', '系统截图':'snipping', 'snippingtool':'snipping',
    'winshifts':'snipping', '截图文件夹':'snipping', '截长图':'long',
    '长截图':'long', 'scrolling':'long', '热键':'shortcuts', '快捷键':'shortcuts',
    'ctrlv':'import', 'ctrle':'export', 'ctrlaltz':'capture', 'ctrlaltq':'float',
    'ctrlalta':'settings', 'ctrlshifti':'organize', 'ctrlk':'search', 'ctrlf':'search',
    '搜不到':'ocr', '图片转文字':'ocr', 'ocr':'ocr', '文字包':'text',
    '买断':'purchase', '付款':'purchase','已购买':'purchase','未解锁':'purchase',
    '恢复购买':'purchase', 'restorepurchase':'purchase', '价格':'purchase', 'paid':'purchase',
    '恢复备份':'restore','恢复工作区':'workspace-trash','工作区误删':'workspace-trash','deletedworkspace':'workspace-trash','最近删除':'trash', '误删':'trash','回收站':'trash',
    'markdown':'guide','html':'guide','操作指南':'guide','图文指南':'guide','sop':'guide',
    '打码':'annotate','脱敏':'annotate','水印':'recipes','拼贴':'recipes',
    '相似':'similar', '以图':'similar', '监听':'folders', '自动归档':'folders',
    '连续收图':'collect','自动收图':'collect','复用版本':'batch','批量编辑':'batch',
    'mcp':'connector','本地ai':'connector','反馈':'feedback','崩溃':'feedback'
  };
  const score = (topic,q,terms) => {
    const direct = (s, a, b, c) => topic.heading.includes(s) ? a :
      topic.keywords.includes(s) ? b : topic.all.includes(s) ? c : 0;
    let result = direct(q, 180, 85, 20);
    if (terms.length > 1) {
      const weights = terms.map(s => direct(s,65,30,10));
      if (weights.every(Boolean)) result += weights.reduce((a,b) => a+b,0)/terms.length;
    }
    for (const [word,slug] of Object.entries(aliases))
      if (topic.slug === slug && q.includes(word)) result += q === word ? 400 : 120;
    if (!result && /[\u3400-\u9fff]{3}/.test(q)) {
      const parts = [...new Set(Array.from({length:q.length-1},(_,i)=>q.slice(i,i+2)))];
      const hits = parts.map(s=>direct(s,9,5,2)).filter(Boolean);
      if (hits.length >= Math.ceil(parts.length * .48)) result = hits.reduce((a,b)=>a+b,0)/parts.length;
    }
    return result;
  };
  const clear = () => {
    status.textContent = '';
    list.replaceChildren();
    list.hidden = true;
    area.classList.remove('searching');
  };
  const update = () => {
    clear();
    const term = normalize(find.value.trim());
    if (!term) return;
    const parts = find.value.trim().split(/\s+/).map(normalize).filter(Boolean);
    const hits = topics.map(topic => ({...topic,score:score(topic, term, parts)}))
      .filter(t => t.score > 0).sort((a,b) => b.score-a.score || a.preview-b.preview);
    for (const t of hits) {
      const item = document.createElement('a');
      item.href = root+t.slug+'/';
      item.textContent = t.title;
      if (t.preview) {
        const version = document.createElement('span');
        version.textContent = zh ? 'ClipDock 2.4' : 'ClipDock 2.4';
        item.appendChild(version);
      }
      list.appendChild(item);
    }
    status.textContent = hits.length ?
      (zh ? '找到 '+hits.length+' 个主题' : hits.length+' matching topic'+(hits.length===1?'':'s')) :
      (zh ? '没有找到相关主题。试试“截图”“备份”或“恢复购买”。' : 'No matching topics. Try “capture”, “backup” or “restore purchase”.');
    list.hidden = hits.length === 0;
    area.classList.add('searching');
  };
  area.hidden = false;
  find.addEventListener('input', event => { if (!event.isComposing) update(); });
  find.addEventListener('compositionend', update);
  find.addEventListener('focus', () => { if (!area.classList.contains('searching')) update(); });
  area.addEventListener('keydown', event => {
    if (event.isComposing || event.keyCode === 229) return;
    const results = [...list.children];
    const pos = results.indexOf(document.activeElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      find.value = '';
      clear();
      find.focus();
    } else if (event.key === 'Enter' && event.target === find && results.length) {
      event.preventDefault();
      results[0].click();
    } else if (['ArrowUp','ArrowDown'].includes(event.key) && results.length) {
      event.preventDefault();
      const next = pos + (event.key === 'ArrowDown' ? 1 : -1);
      (next < 0 ? find : results[Math.min(results.length-1,next)]).focus();
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key !== '/' || event.isComposing || event.ctrlKey || event.metaKey || event.altKey ||
      event.target===find || document.querySelector('dialog[open]')) return;
    event.preventDefault();
    find.focus();
    find.select();
  });
  document.addEventListener('pointerdown', event => { if (!area.contains(event.target)) clear(); });
  area.addEventListener('focusout', event => {
    if (event.relatedTarget && !area.contains(event.relatedTarget)) clear();
  });
  update();
})();
