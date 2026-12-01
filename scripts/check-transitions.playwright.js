// Run with playwright-cli run-code on a local preview in an isolated zh-CN browser.
// Inspect question and photo handoffs,
// intermediate painted poses, immediate content exchange and cleanup, rather
// than accepting the final screen or merely checking for will-change.
async page => {
  const base = new URL('/', page.url()).href;
  const checks = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const settle = async () => {
    await page.waitForFunction(() => !document.querySelector('[data-scene-busy="true"]'), undefined, {timeout: 6500});
    await page.waitForFunction(() => ![...document.querySelectorAll('[data-motion-part],[data-motion-item],[data-motion-transition],[data-guided-page-turn] > *,[data-guided-photo-flight],[data-guided-match-fade]')]
      .some(node => node.style.willChange.includes('transform')), undefined, {timeout: 6500});
    await page.locator('[data-motion-title-departure]').waitFor({state: 'detached'});
    await page.waitForTimeout(100);
  };
  const begin = () => page.evaluate(() => {
    window.__finishMotionCheck?.();
    const start = performance.now(), frames = [], longTasks = [];
    let running = true, raf, clickTime;
    const onClick = () => { clickTime = performance.now() - start; };
    document.addEventListener('click', onClick, {capture:true, once:true});
    const visible = node => node.isConnected && !node.closest('[aria-hidden="true"]') && node.getBoundingClientRect().width > 0;
    const active = selector => [...document.querySelectorAll(selector)].find(visible);
    const sourcePhotos=new WeakSet([...document.querySelectorAll('[data-motion-photo]')].filter(visible));
    const firstPhotos=[],seenPhotos=new WeakSet();
    const flights=()=>[...document.querySelectorAll('[data-motion-photo-relay]')].map(image=>{
      const id=image.getAttribute('data-motion-photo-relay');
      return {id,ready:image instanceof HTMLImageElement&&image.complete&&image.naturalWidth>0,gate:[...document.querySelectorAll('[data-motion-photo-gate]')].some(node=>node.getAttribute('data-motion-photo-gate')===id),
        targets:[...document.querySelectorAll('[data-motion-photo]')].filter(node=>node.getAttribute('data-motion-photo')===id&&visible(node)&&!sourcePhotos.has(node))
          .map(node=>{
            const image=node.querySelector('img'),opacity=Number(getComputedStyle(node).opacity);
            if(!seenPhotos.has(node)){seenPhotos.add(node);firstPhotos.push({id,opacity,t:performance.now()-start});}
            return {opacity,complete:Boolean(image?.complete),naturalWidth:image?.naturalWidth||0};
          })};
    });
    // Read newly mounted/unhidden destinations before their first painted frame.
    const photoObserver=new MutationObserver(flights);
    photoObserver.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-hidden','inert']});
    const commits = [];
    const liveHeading = root => [...root.querySelectorAll('[role="heading"][aria-level="1"],h1')].find(visible);
    const sceneRoot = () => active('[data-scene-content]') || active('[data-motion-transition]') || document.body;
    const pose = node => {
      if (!node) return null;
      const style = getComputedStyle(node), matrix = new DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform);
      let parent = node.parentElement, masked = false;
      for (let depth = 0; parent && depth < 4; depth++, parent = parent.parentElement) {
        const overflow = getComputedStyle(parent).overflowY;
        masked ||= overflow === 'hidden' || overflow === 'clip';
      }
      return {text: node.textContent.replace(/\s+/g, ''), opacity: Number(style.opacity), x: matrix.m41, y: matrix.m42,
        scaleY: matrix.m22, height: node.getBoundingClientRect().height, masked};
    };
    const titlePoses = (root, heading) => {
      const lines = [...root.querySelectorAll('[data-motion-part="title-line"],[data-motion-title-line]')].filter(visible);
      return (lines.length ? lines : heading ? [heading] : []).map(pose);
    };
    const guidedTurnPose = () => {
      const host = document.querySelector('[data-reveal-phase]');
      const scroller = host?.closest('[data-night-scroll]');
      const viewport = scroller?.getBoundingClientRect();
      const clip = document.querySelector('[data-guided-page-turn]');
      const clipBounds = clip?.getBoundingClientRect();
      const paper = clip?.firstElementChild;
      const bounds = paper?.getBoundingClientRect();
      const results = host?.querySelector('[data-motion-reveal-results]');
      return {
        reveal: host?.getAttribute('data-reveal-phase'),
        scrollTop: scroller?.scrollTop ?? 0,
        resultsLocked: !results || results.hasAttribute('inert') || results.getAttribute('aria-hidden') === 'true',
        paper: paper && bounds && clipBounds && viewport ? {...pose(paper),
          coversScroll: Math.max(bounds.left, clipBounds.left) <= Math.max(0, viewport.left) + 2
            && Math.min(bounds.right, clipBounds.right) >= Math.min(innerWidth, viewport.right) - 2
            && Math.max(bounds.top, clipBounds.top) <= Math.max(0, viewport.top) + 2
            && Math.min(bounds.bottom, clipBounds.bottom) >= Math.min(innerHeight, viewport.bottom) - 2} : null,
      };
    };
    // Record the initial rendered style at DOM commit as well as subsequent animation frames.
    const recordCommit = () => {
      const t = performance.now() - start;
      const root = sceneRoot();
      const heading = liveHeading(root);
      const name = heading?.textContent.replace(/\s+/g, '');
      if (name && commits.at(-1)?.heading !== name) commits.push({heading:name,t,titles:titlePoses(root,heading),...guidedTurnPose()});
    };
    const sceneObserver = new MutationObserver(recordCommit);
    sceneObserver.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-hidden','inert']});
    recordCommit();
    const sample = () => {
      const content = active('[data-scene-content]');
      const root = sceneRoot();
      const heading = liveHeading(root);
      const menus = [...new Set(root.querySelectorAll('[data-motion-part="entry"],[data-motion-item]'))].filter(visible).slice(0, 12);
      const grid = [...root.querySelectorAll('[data-motion-part="options"]')].find(visible);
      const photoDetails = [...root.querySelectorAll('[data-motion-part="menu"],[data-motion-part="photo-detail"]')].filter(visible);
      const veil = active('[data-scene-veil]');
      const departure = document.querySelector('[data-motion-title-departure]');
      const photo=document.querySelector('[data-guided-photo-flight]'),rect=photo?.getBoundingClientRect(),results=document.querySelector('[data-motion-reveal-results]');
      const fading=document.querySelector('[data-guided-match-fade]');
      const match=document.querySelector('[data-guided-match-photo]')?.getAttribute('data-guided-match-photo');
      frames.push({t: performance.now() - start, busy: Boolean(document.querySelector('[data-scene-busy="true"]')),
        heading: heading?.textContent.replace(/\s+/g, '') || '', content: pose(content), veil: pose(veil),
        titles: titlePoses(root,heading), menus: menus.map(pose), grid: pose(grid), options: grid?[...grid.children].map(pose):[], departure: pose(departure),
        ...guidedTurnPose(),resultsOpacity:results?Number(getComputedStyle(results).opacity):0,
        guidedPhoto:rect?{x:rect.left+rect.width/2,y:rect.top+rect.height/2,opacity:Number(getComputedStyle(photo).opacity),
          id:photo.getAttribute('data-guided-photo-flight'),width:rect.width,centerX:innerWidth/2,centerY:innerHeight/2}:null,
        match,matchVersion:document.querySelector('[data-guided-match-version]')?.getAttribute('data-guided-match-version'),
        matchFade:fading?Number(getComputedStyle(fading).opacity):null,photoDetails:photoDetails.map(pose),flights:flights(),
        promotedCards: document.querySelectorAll('[data-motion-item][style*="will-change"]').length,
        clones: [...document.body.children].filter(node => node.getAttribute('aria-hidden') === 'true'
          && node.style.position === 'fixed' && !node.hasAttribute('data-motion-photo-relay')
          && !node.hasAttribute('data-guided-page-turn') && !node.hasAttribute('data-guided-photo-flight')
          && !node.hasAttribute('data-motion-title-departure') && !node.querySelector('[data-motion-title-departure]')).length});
      if (running && frames.length < 480) raf = requestAnimationFrame(sample);
    };
    const observer = typeof PerformanceObserver !== 'undefined' ? new PerformanceObserver(list => {
      longTasks.push(...list.getEntries().map(entry => ({t: entry.startTime - start, duration: entry.duration})));
    }) : null;
    try {observer?.observe({type: 'longtask', buffered: false});} catch {}
    sample();
    window.__finishMotionCheck = () => {running = false; cancelAnimationFrame(raf); observer?.disconnect();photoObserver.disconnect(); sceneObserver.disconnect(); document.removeEventListener('click', onClick, true); return {frames, longTasks,firstPhotos,clickTime,commits};};
  });
  const finish = async (name, animated = true, {direction = 1, menus = true, kind = 'page', departure = true, photoDetails = true} = {}) => {
    if(kind==='results')await page.locator('[data-reveal-phase="complete"]').waitFor({timeout:8500});
    await settle();
    if(kind==='photo')await page.waitForFunction(()=>!document.querySelector('[data-motion-photo-relay],[data-motion-photo-gate]'),undefined,{timeout:6500});
    const {frames, longTasks,firstPhotos,clickTime,commits} = await page.evaluate(() => window.__finishMotionCheck());
    if (clickTime !== undefined) for (const frame of [...frames,...commits]) frame.t -= clickTime;
    const assert = (condition, message) => {if (!condition) throw Error(name + ': ' + message);};
    assert(!frames.some(frame => frame.clones), 'retained a duplicate page');
    assert(Math.max(...frames.map(frame => frame.promotedCards)) <= 8, 'promoted more than eight visible cards');
    const moving = frames.some(frame => frame.veil && frame.veil.scaleY > .03);
    assert(!moving, 'reintroduced a curtain instead of the photo presentation');
    if(animated&&kind==='photo'){
      const photoFrames=frames.flatMap(frame=>frame.flights),ids=[...new Set(photoFrames.map(flight=>flight.id))];
      assert(photoFrames.length>1,'missing the continuous shared-photo overlay');
      assert(photoFrames.every(flight=>flight.ready),'shared-photo overlay showed an unloaded image');
      assert(firstPhotos.length>0,'never observed the incoming shared-photo destination');
      assert(firstPhotos.every(photo=>photo.opacity<.001),'destination appeared before its first-paint photo gate');
      assert(photoFrames.every(flight=>flight.gate&&flight.targets.every(target=>target.opacity<.001)),'live destination flashed while its shared photo was flying');
      const landed=await page.evaluate(ids=>ids.map(id=>[...document.querySelectorAll('[data-motion-photo]')]
        .filter(node=>node.getAttribute('data-motion-photo')===id&&!node.closest('[aria-hidden="true"]')&&node.getBoundingClientRect().width>0)
        .map(node=>{const image=node.querySelector('img');return {opacity:Number(getComputedStyle(node).opacity),complete:Boolean(image?.complete),naturalWidth:image?.naturalWidth||0};})),ids);
      assert(landed.every(targets=>targets.length>0&&targets.every(target=>target.opacity>.98&&target.complete&&target.naturalWidth>0)),'photo overlay landed before the live image could paint');
      assert(!await page.locator('[data-motion-photo-relay],[data-motion-photo-gate]').count(),'photo landing retained its overlay or CSS gate');
    }
    if (!animated) {
      assert(!frames.some(frame => frame.departure||frame.guidedPhoto||frame.paper||frame.matchFade!==null), 'played an outgoing title, paper or photo while motion was disabled');
      assert(!frames.some(frame => frame.titles.some(title => Math.abs(title.y) > 1)
        || frame.menus.some(menu => Math.abs(menu.y) > 1) || frame.grid && Math.abs(frame.grid.x) > 1), 'played a foreground entrance while motion was disabled');
    } else if(kind==='results'){
      const entrance=frames.find(frame=>frame.reveal==='results-enter');
      const complete=frames.find(frame=>frame.t>=0&&frame.reveal==='complete');
      const cover=frames.filter(frame=>frame.reveal==='cover');
      assert(cover.some(frame=>frame.paper),'missing the paper cover before results');
      assert(entrance&&entrance.t>=650&&entrance.t<1800,'results did not exchange under the approximately .9s paper cover');
      assert(complete&&complete.t>=1400&&complete.t<3500,'paper turn lost its approximately 1.8s cadence');
      assert(cover.every(frame=>frame.resultsOpacity<.01&&frame.resultsLocked),'results flashed or became interactive before the paper covered them');
      assert([...frames,...commits].some(frame=>frame.paper?.coversScroll),'paper did not cover the actual visible scroll area during exchange');
      const scrollReset=frames.find(frame=>cover[0]?.scrollTop>2&&frame.t>=0&&frame.scrollTop<1);
      if(scrollReset)assert(scrollReset.t>=650,'guided scroll reset before the paper covered the viewport');
      assert(!frames.some(frame=>frame.guidedPhoto),'paper turn reintroduced the centred photo flight');
      const revealed=frames.filter(frame=>frame.reveal==='results-enter');
      assert(revealed.every(frame=>frame.titles.every(title=>Math.abs(title.y)<1)
        &&frame.menus.every(menu=>Math.abs(menu.y)<1&&menu.opacity>.98)),
        'results ran a second rising entrance behind the paper');
      if(menus){
        const preview=frames.find(frame=>frame.match&&frame.matchVersion);
        const destination=await page.locator('[data-guided-result-photo]').first().getAttribute('data-guided-result-photo');
        const href=await page.locator('[data-guided-result-photo]').first().locator('..').getAttribute('href');
        assert(preview&&preview.match===destination&&new URL(href,base).searchParams.get('version')===preview.matchVersion,
          'page turn changed the preview cocktail or exact source version');
        assert(await page.locator('[data-guided-result-photo] img').first().evaluate(img=>img.complete&&img.naturalWidth>0),
          'completed page turn retained an unloaded leading photo');
      }
      assert(!await page.locator('[data-guided-page-turn],[data-guided-photo-flight]').count(),'page turn retained its presentation layer');
    } else if (kind !== 'card') {
      const oldHeading = frames[0].heading;
      const swap = frames.find(frame => frame.heading && frame.heading !== oldHeading);
      assert(swap, 'did not exchange the old scene');
      const commit = commits.find(entry => entry.heading === swap.heading && entry.t <= swap.t);
      const committed = commit?.t ?? swap.t;
      assert(committed <= 500, 'content waited for an outgoing scene instead of committing immediately (' + committed.toFixed(0) + 'ms)');
      if (departure&&kind!=='step') {
        const outgoing = frames.filter(frame => frame.departure);
        assert(outgoing.length > 1, 'missing the live outgoing title presentation');
        const first = outgoing[0], last = outgoing[outgoing.length - 1];
        assert(first.departure.text === oldHeading && first.departure.opacity > .55, 'outgoing title did not preserve the visible heading');
        assert(outgoing.some(frame => frame.departure.y * direction < (kind === 'step' ? -8 : -13)
          && frame.departure.opacity < .6), 'outgoing title did not lift and fade in the correct direction');
        assert(last.t - first.t >= 100 && last.t - first.t <= 400, 'outgoing title did not use its short .24s departure');
        assert(!frames[frames.length - 1].departure, 'outgoing title presentation was retained');
      }
      const incoming = frames.filter(frame => frame.t >= swap.t && frame.heading === swap.heading);
      const initialY = kind === 'step' ? 14 : 28, titleDirection=kind==='step'?1:direction;
      const titleStart = [...(commit?[commit]:[]),...incoming].find(frame => frame.titles.some(title => title.y * titleDirection > initialY * .35
        && title.y * titleDirection <= initialY + 2 && title.opacity < .5));
      assert(titleStart, 'missing the ' + initialY + 'px low-opacity incoming title');
      const titleEnd = incoming.find(frame => frame.t > titleStart.t + 100 && frame.titles.every(title => Math.abs(title.y) < .7 && title.opacity > .98));
      // power3.out reaches the near-zero threshold before the declared end;
      // compare the visible landing with the commit, not a delayed first sample.
      assert(titleEnd && titleEnd.t - committed >= (kind === 'step' ? 220 : 330)
        && titleEnd.t - committed <= 1000, 'title entrance did not retain the reference cadence');
      if (kind === 'step') {
        assert(incoming.some(frame=>frame.options.some(option=>option.y>3&&option.y<=12&&option.opacity<.7)),'missing the 4192 option rise');
        assert(incoming.some(frame=>frame.options.every(option=>Math.abs(option.y)<.7&&option.opacity>.98)),'options did not settle');
        assert(incoming.every(frame=>!frame.grid||Math.abs(frame.grid.x)<1),'old directional grid slide remains');
      } else if (menus) {
        const y = kind === 'results' ? 24 : kind === 'photo' ? 18 : 16, opacity = kind === 'results' || kind === 'photo' ? .38 : .34;
        const initialMenus = incoming.find(frame => frame.menus.some(menu => menu.y * direction > y * .35
          && menu.y * direction <= y + 2 && menu.opacity < opacity + .3));
        assert(initialMenus, 'missing the reference ' + y + 'px entry/card relay');
        const menuEnd = incoming.find(frame => frame.t > initialMenus.t + 100 && frame.menus[0]
          && Math.abs(frame.menus[0].y) < .7 && frame.menus[0].opacity > .98);
        assert(menuEnd && menuEnd.t - committed >= 250 && menuEnd.t - committed <= 1000, 'entry/card entrance cadence changed');
        if (kind === 'results' && initialMenus.menus.length > 1) {
          assert(incoming.some(frame => frame.menus[0] && frame.menus[1]
            && frame.menus[1].y * direction - frame.menus[0].y * direction > .7), 'result cards lost their .035s stagger');
        }
      }
      if (kind === 'photo' && photoDetails) {
        assert(incoming.some(frame => frame.photoDetails.some(detail => detail.y * direction > 4
          && detail.y * direction <= 16 && detail.opacity < .8)), 'missing the 14px photo-detail relay');
      }
    } else {
      assert(frames.some(frame => frame.menus.some(menu => Math.abs(menu.y) > 1 && menu.opacity < .9)), 'missing the local card entrance');
    }
    const residual = await page.locator('[data-motion-transition][style*="will-change"]').count();
    if (residual || await page.locator('[data-motion-item][style*="will-change"]').count() || await page.locator('[data-motion-part][style*="will-change"]').count()) throw Error(name + ': transition did not release its layer');
    const gaps = frames.slice(1).map((frame, index) => frame.t - frames[index].t).sort((a, b) => a - b);
    checks.push({name, animated, kind, frameP95Ms: Number(gaps[Math.floor(gaps.length * .95)]?.toFixed(1)),
      framesOver50ms: gaps.filter(gap => gap > 50).length, longTasks: longTasks.length});
  };
  const startGuided = async () => {
    await page.goto(base);
    await settle();
    await page.getByRole('button', {name: '为我定制', exact: true}).click();
    await settle();
    await page.getByRole('button', {name: '01 喝一杯 ↗ 按口味找一杯喜欢的酒', exact: true}).click();
    await settle();
  };
  const continueQuestions = async () => {
    for (const heading of ['你偏爱怎样的口感？', '今天想要多浓的酒精感？', '你希望第一口是什么感觉？']) {
      // Without animation, cleanup can finish before the 130ms double-click guard.
      await page.waitForTimeout(150);
      await page.getByRole('button', {name: '继续 →', exact: true}).click();
      await page.getByRole('heading', {name: heading, exact: true}).waitFor();
      await settle();
    }
    await page.waitForTimeout(150);
  };
  const submitGuided = async () => {
    await continueQuestions();
    await page.getByRole('button', {name: '找一杯适合我的 →', exact: true}).click();
  };
  const lastQuestion = async count => {
    await startGuided();
    if (count === 0) await page.getByRole('button', {name: /^咖啡/}).click();
    for (let index = 0; index < 2; index++) {
      await page.getByRole('button', {name: '继续 →', exact: true}).click(); await settle();
    }
    if (count < 6) await page.getByRole('button', {name: /^无酒精/}).click();
    await page.getByRole('button', {name: '继续 →', exact: true}).click(); await settle();
    if (count === 1) {
      const exclusion = page.getByRole('button', {name: /有什么想排除的吗/});
      if (await exclusion.count()) await exclusion.click();
      await page.getByRole('button', {name: '蛋', exact: true}).click();
    }
  };
  for (const width of [1280, 390, 402]) {
    await page.setViewportSize({width, height: width === 1280 ? 800 : 874});
    await page.goto(base);
    await settle();
    await begin();
    await page.getByRole('button', {name: '为我定制', exact: true}).click();
    await finish('home-to-mode-' + width, true, {});
    const direction = await page.getByRole('button', {name: '01 喝一杯 ↗ 按口味找一杯喜欢的酒', exact: true})
      .evaluate(node => getComputedStyle(node.parentElement).flexDirection);
    if (direction !== 'column') throw Error('incorrect editorial mode layout');
    await begin();
    await page.getByRole('button', {name: '01 喝一杯 ↗ 按口味找一杯喜欢的酒', exact: true}).click();
    await finish('mode-to-flavour-' + width, true, {menus: false});
    const match=page.locator('[data-guided-match-photo]');
    const photoBefore=await match.getAttribute('data-guided-match-photo');
    const priorBox=await match.boundingBox();
    await begin();
    await page.getByRole('button', {name: /柑橘.*柠檬皮/}).click();
    await page.waitForFunction(id=>document.querySelector('[data-guided-match-photo]')?.getAttribute('data-guided-match-photo')!==id,photoBefore);
    await page.locator('[data-guided-match-fade]').waitFor({state:'detached'});
    const fade=await page.evaluate(()=>window.__finishMotionCheck());
    const partial=fade.frames.filter(frame=>frame.matchFade!==null && frame.matchFade>.01 && frame.matchFade<.99);
    const postBox=await match.boundingBox();
    if(partial.length<2||!priorBox||!postBox||Math.abs(priorBox.width-postBox.width)>=.5||Math.abs(priorBox.height-postBox.height)>=.5) throw Error('closest-match photo skipped its crossfade or shifted layout');
    checks.push({name:'closest-photo-crossfade-'+width,partialFrames:partial.length});
    const progress = await page.locator('[data-motion-progress]').elementHandle();
    const actions = await page.locator('[data-motion-actions]').elementHandle();
    const summary = await page.locator('[data-motion-summary]').elementHandle();
    await begin();
    await page.getByRole('button', {name: '继续 →', exact: true}).click();
    await finish('flavour-to-taste-' + width, true, {kind: 'step'});
    if (!progress || !actions || !summary) throw Error('question relay is missing its persistent frame');
    if (!await progress.evaluate(node => node.isConnected) || !await actions.evaluate(node => node.isConnected)
      || !await summary.evaluate(node => node.isConnected)) throw Error('question relay remounted its persistent frame');
    if (await page.locator('canvas').count()) throw Error('question navigation left a canvas in the document');
    if (await page.locator('[data-motion-transition][inert]').count()) throw Error('question relay kept its live UI locked');
    await begin();
    await page.getByRole('button', {name: '上一步', exact: true}).click();
    await finish('taste-to-flavour-' + width, true, {kind: 'step', direction: -1});
    if (await page.getByRole('button', {name: /柑橘.*柠檬皮/}).getAttribute('aria-pressed') !== 'true') throw Error('step transition reset flavour selection');
    checks.push({name: 'step-selection-preserved-' + width});
    await begin();
    await page.goBack();
    await finish('history-back-' + width, true, {direction: 1, departure: false});

  }

  // Catalogue outcomes, obtained exclusively through the actual controls:
  // unrestricted -> six shown; alcohol-free without egg -> one Mojito
  // mocktail; coffee plus alcohol-free -> no matches. No injected app state.
  for (const width of [1280, 390]) for (const count of [0, 1, 6]) {
    await page.setViewportSize({width, height: width === 1280 ? 800 : 874});
    await lastQuestion(count); await begin();
    await page.getByRole('button', {name: '找一杯适合我的 →', exact: true}).click();
    await finish('question-to-results-' + count + '-' + width, true, {kind: 'results', menus: count > 0});
    await page.getByRole('heading', {name: '为你找到的酒', exact: true}).waitFor();
    const cards = page.locator('[data-motion-reveal-results] [data-motion-item]');
    if (await cards.count() !== count) throw Error('unexpected visible result count for ' + count + ' at ' + width);
    const ready = await page.locator('[data-motion-reveal-results]').evaluate(node => node.getAttribute('aria-hidden') !== 'true'
      && !node.closest('[inert]') && getComputedStyle(node).pointerEvents !== 'none');
    if (!ready) throw Error('completed reveal kept results inaccessible');
    if (count === 0) await page.getByText('暂时没有配方同时满足所有选择。调整一个偏好再试试。', {exact: true}).waitFor();
    if (count === 1 && await cards.first().getAttribute('data-motion-item') !== 'mojito-mocktail') throw Error('single-result source selection changed');
    if (count === 6) {
      const columns = await cards.evaluateAll(nodes => new Set(nodes.map(node => Math.round(node.getBoundingClientRect().left))).size);
      if (columns !== (width < 700 ? 2 : 3)) throw Error('six results did not use the intended two/three-column layout');
      // Returning to choices must allow a second complete paper turn.
      await page.getByRole('button', {name: '调整我的选择', exact: true}).click(); await settle();
      await begin();
      await page.getByRole('button', {name: '找一杯适合我的 →', exact: true}).click();
      await finish('repeat-question-to-results-' + width, true, {kind: 'results'});
    }
    checks.push({name: 'results-data-layout-' + count + '-' + width});
  }

  await page.setViewportSize({width: 1280, height: 800});
  await page.goto(base+'customize'); await settle();
  await page.getByRole('button', {name: '暂停动效', exact: true}).click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('glass-notes.preferences') || '{}').motionPaused === true);
  await page.goto(base); await settle();
  await begin();
  await page.getByRole('button', {name: '为我定制', exact: true}).click();
  await finish('user-paused', false);
  await page.getByRole('button', {name: '01 喝一杯 ↗ 按口味找一杯喜欢的酒', exact: true}).click(); await settle();
  await continueQuestions();
  await begin(); await page.getByRole('button', {name: '找一杯适合我的 →', exact: true}).click();
  await finish('user-paused-results', false);
  if (await page.locator('[data-motion-reveal-results] [data-motion-item]').count() !== 6) throw Error('paused reveal lost live results');
  await page.goto(base+'customize'); await settle();
  await page.getByRole('button', {name: '继续动效', exact: true}).click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('glass-notes.preferences') || '{}').motionPaused === false);
  await startGuided(); await continueQuestions();
  await page.getByRole('button', {name: '找一杯适合我的 →', exact: true}).click();
  await page.locator('[data-guided-page-turn]').waitFor();
  await page.getByRole('button', {name: '暂停动效', exact: true}).click();
  await page.locator('[data-guided-page-turn]').waitFor({state:'detached'});
  await page.getByRole('heading', {name:'为你找到的酒',exact:true}).waitFor();
  if(await page.locator('[data-motion-reveal-results]').getAttribute('inert')!==null)throw Error('paused paper turn left results inert');
  await page.getByRole('button', {name: '继续动效', exact: true}).click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('glass-notes.preferences') || '{}').motionPaused === false);
  checks.push({name:'paper-pause-resume-and-cleanup'});

  await startGuided(); await begin();
  await page.getByRole('button', {name: '继续 →', exact: true}).dblclick({delay: 40});
  await finish('rapid-double-next', true, {kind: 'step'});
  await page.getByRole('heading', {name: '你偏爱怎样的口感？', exact: true}).waitFor();
  await page.goto(base); await settle();
  await page.getByRole('button', {name: '为我定制', exact: true}).click();
  await page.waitForURL('**/customize'); await page.goBack(); await settle();
  await page.getByRole('heading', {name: 'Tonight’s Glass', exact: true}).waitFor();
  if (await page.locator('[data-scene-busy="true"]').count()) throw Error('navigation interruption retained the scene lock');
  if (await page.locator('[data-scene-veil]').count()) throw Error('navigation interruption retained the old curtain');
  if (await page.locator('[data-motion-title-departure]').count()) throw Error('navigation interruption retained an outgoing title');
  checks.push({name: 'navigation-interruption-unlocks'});

  for (const width of [1280, 390]) {
    await page.setViewportSize({width, height: 874});
    await page.goto(base + 'discover'); await settle();
    const search = page.getByRole('textbox').first();
    await search.fill('gin');
    await page.getByRole('button', {name: '筛选', exact: true}).click();
    const modal = page.locator('[data-motion-modal]');
    await modal.waitFor(); await page.waitForTimeout(500);
    const focusInside = await modal.evaluate(node => node.contains(document.activeElement));
    if (!focusInside) throw Error('filter opening lost keyboard focus');
    await page.keyboard.press('Tab');
    if (!await modal.evaluate(node => node.contains(document.activeElement))) throw Error('modal focus escaped');
    await page.keyboard.press('Escape');
    await modal.waitFor({state: 'detached'});
    if (await search.inputValue() !== 'gin') throw Error('modal transition reset the search');
    await page.getByRole('button', {name: '筛选', exact: true}).click();
    await modal.waitFor(); await page.waitForTimeout(450);
    await modal.getByRole('checkbox', {name: '金酒', exact: true}).click();
    await begin();
    await modal.getByRole('button', {name: '找一杯适合我的 →', exact: true}).click();
    await modal.waitFor({state: 'detached'});
    await finish('filter-with-search-' + width, false);
    await search.fill(''); await settle();
    if (!await page.locator('[data-motion-item]').count()) throw Error('filter removed all cards unexpectedly');
    checks.push({name: 'modal-focus-input-filter-' + width});
    await page.getByRole('button', {name: '筛选', exact: true}).click();
    await modal.waitFor(); await page.waitForTimeout(450);
    await modal.getByRole('checkbox', {name: '朗姆', exact: true}).click();
    await begin();
    await modal.getByRole('button', {name: '找一杯适合我的 →', exact: true}).click();
    await finish('visible-card-stagger-' + width, true, {kind: 'card', departure: false});

  }

  for (const width of [1280, 390]) {
    await page.setViewportSize({width, height: 874});
    await startGuided(); await submitGuided();
    await settle();
    const recipe = page.locator('[data-motion-reveal-results] [data-motion-item] a[href*="/cocktails/"]').first();
    const href = await recipe.getAttribute('href');
    await page.waitForFunction(href=>{const link=[...document.querySelectorAll('a[href]')].find(node=>node.getAttribute('href')===href&&!node.closest('[aria-hidden="true"]'));const image=link?.querySelector('img');return image?.complete&&image.naturalWidth>0;},href);
    await begin(); await recipe.click();
    await page.waitForURL('**/cocktails/**');
    if (!page.url().includes(new URL(href, base).pathname) || !page.url().includes('version=')) throw Error('photo relay lost the selected source version');
    await finish('results-to-recipe-' + width, true, {kind: 'photo', menus: false});
    if (await page.locator('[data-motion-photo-relay]').count()) throw Error('photo relay retained its presentation layer');
    const imageReady = await page.locator('[data-motion-photo-target]').evaluate(node => getComputedStyle(node).opacity !== '0');
    if (!imageReady) throw Error('photo relay left the live recipe photo hidden');
    await begin(); await page.locator('[data-motion-photo-return]').click();
    await page.waitForURL('**/customize');
    await finish('recipe-to-results-' + width, true, {kind: 'photo', direction: -1, photoDetails: false});
    if (await page.getByTestId('guided-reveal-stage').count()) throw Error('returning replayed an unfinished business reveal');
    const invisiblePhotos = await page.locator('[data-motion-reveal-results]').evaluate(root => [...root.querySelectorAll('img')]
      .some(image => {const parent = image.closest('[style*="visibility: hidden"]'); return Boolean(parent);}));
    if (invisiblePhotos) throw Error('photo handoff left a hidden result');
    checks.push({name: 'live-results-photo-relay-' + width});
    await startGuided(); await submitGuided();
    const skip = page.getByTestId('guided-reveal-stage');
    await skip.waitFor({state: 'visible'}); await skip.click();
    await page.getByTestId('guided-reveal-stage').waitFor({state: 'detached'});
    await settle();
    if (await page.locator('[data-motion-reveal-results] [data-motion-item]').count() !== 6) throw Error('skip lost live results');
    if (await page.locator('[data-motion-reveal-results]').evaluate(node => Boolean(node.closest('[inert]')))) throw Error('skip kept results locked');
    checks.push({name: 'reveal-skip-' + width});
  }

  // Interrupt an active reveal with the system preference rather than a reload.
  await startGuided(); await submitGuided();
  await page.getByTestId('guided-reveal-stage').waitFor();
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.getByTestId('guided-reveal-stage').waitFor({state: 'detached'});
  await settle();
  if (await page.locator('[data-motion-reveal-results]').getAttribute('aria-hidden') === 'true') throw Error('interrupted reveal kept results hidden');
  if (await page.locator('[data-motion-reveal-results] [data-motion-item]').count() !== 6) throw Error('reduced-motion interruption lost results');
  checks.push({name: 'reduced-motion-during-reveal'});
  await page.emulateMedia({reducedMotion: 'no-preference'});

  await page.goto(base); await settle();
  await page.getByRole('button', {name: '语言', exact: true}).click();
  const languageModal = page.locator('[data-motion-modal]');
  await languageModal.waitFor(); await page.waitForTimeout(500);
  if (!await languageModal.evaluate(node => node.contains(document.activeElement))) throw Error('language modal did not take focus');
  await page.keyboard.press('Escape'); await languageModal.waitFor({state: 'detached'});
  checks.push({name: 'language-modal-focus-escape'});

  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto(base); await settle(); await begin();
  await page.getByRole('button', {name: '为我定制', exact: true}).click();
  await finish('reduced-motion', false);
  await page.getByRole('button', {name: '01 喝一杯 ↗ 按口味找一杯喜欢的酒', exact: true}).click();
  await submitGuided(); await settle();
  if (await page.getByTestId('guided-reveal-stage').count()) throw Error('reduced motion played a reveal');
  checks.push({name: 'reduced-motion-reveal'});
  await page.emulateMedia({reducedMotion: 'no-preference'});

  for(const [width,height] of [[1470,840],[1280,800],[1024,700],[900,560],[390,844]]){
    await page.setViewportSize({width,height});await page.goto(base);
    const thirdEntry=page.getByRole('link',{name:'专题研究',exact:true});
    await thirdEntry.waitFor();await settle();
    const navigation=page.getByRole('navigation',{name:'主导航'});
    const phone=width<=760;
    if(phone)await thirdEntry.evaluate(node=>{
      const scroll=node.closest('[data-night-scroll]');
      scroll.scrollTop=scroll.scrollHeight;
    });
    const entry=await thirdEntry.boundingBox();
    const bar=await navigation.boundingBox();
    const links=await navigation.locator('a[href]').evaluateAll(nodes=>nodes.map(node=>{
      const {left,top,right,bottom,width,height}=node.getBoundingClientRect();
      return {left,top,right,bottom,width,height};
    }));
    const gap=entry&&bar?(phone?bar.y-entry.y-entry.height:entry.y-bar.y-bar.height):-Infinity;
    const location=width+'x'+height;
    if(gap<24)throw Error('primary navigation overlaps the third home entry at '+location);
    if(links.length!==4||links.some(link=>link.width<44||link.height<44))throw Error('primary navigation lost its four 44px click targets at '+location);
    if(links.some((link,index)=>links.slice(index+1).some(other=>Math.min(link.right,other.right)>Math.max(link.left,other.left)
      &&Math.min(link.bottom,other.bottom)>Math.max(link.top,other.top))))throw Error('primary navigation click targets intersect at '+location);
    checks.push({name:'home-navigation-spacing-'+location,gap});
  }

  const archiveRows=async()=>{
    await page.waitForFunction(()=>[...document.querySelectorAll('[data-night-home] [data-motion-part="archive"] a[href*="/cocktails/"]')]
      .filter(node=>!node.closest('[aria-hidden="true"]')&&node.getBoundingClientRect().width>0).length===3);
    await page.waitForFunction(()=>[...document.querySelectorAll('[data-night-home] [data-motion-part="archive"] img')]
      .filter(node=>!node.closest('[aria-hidden="true"]')&&node.getBoundingClientRect().width>0)
      .every(image=>image.complete&&image.naturalWidth>0));
    const rows=await page.evaluate(()=>[...document.querySelectorAll('[data-night-home] [data-motion-part="archive"] a[href*="/cocktails/"]')]
      .filter(node=>!node.closest('[aria-hidden="true"]')&&node.getBoundingClientRect().width>0)
      .map(link=>({id:link.querySelector('[data-motion-photo]').getAttribute('data-motion-photo'),href:link.getAttribute('href'),label:link.getAttribute('aria-label')})));
    if(rows.length!==3||new Set(rows.map(row=>row.id)).size!==3)throw Error('home archive did not show three different drinks');
    for(const row of rows){const url=new URL(row.href,base);if(!row.id||!row.label||url.pathname!==`/cocktails/${row.id}`||!url.searchParams.get('version')||url.searchParams.get('from')!=='welcome')throw Error('home archive lost a real recipe/version route');}
    return rows;
  };
  for(const width of [1280,390]){
    await page.setViewportSize({width,height:874});await page.goto(base);await settle();
    const first=await archiveRows(),identity=rows=>JSON.stringify(rows.map(row=>[row.id,row.href]));
    await page.setViewportSize({width:width+12,height:874});await settle();
    if(identity(await archiveRows())!==identity(first))throw Error('resizing resampled the home archive');
    await page.setViewportSize({width,height:874});await settle();
    await page.getByRole('link',{name:first[0].label,exact:true}).click();await page.waitForURL('**/cocktails/**');await settle();
    if(new URL(page.url()).searchParams.get('version')!==new URL(first[0].href,base).searchParams.get('version'))throw Error('home archive changed the chosen recipe version');
    await page.locator('[data-motion-photo-return]').click();await page.waitForURL(url=>url.pathname==='/');await settle();
    if(identity(await archiveRows())!==identity(first))throw Error('recipe return resampled the shared home photo destination');
    const observed=new Set([identity(first)]);
    for(let visit=0;visit<4;visit++){
      await page.getByRole('link',{name:'随便逛逛',exact:true}).click();await page.waitForURL('**/discover');await settle();
      await page.getByRole('link',{name:'首页',exact:true}).click();await page.waitForURL(url=>url.pathname==='/');await settle();
      observed.add(identity(await archiveRows()));
    }
    if(observed.size===1)throw Error('five fresh home visits kept the permanently fixed archive');
    checks.push({name:'home-random-trio-and-recipe-return-'+width,distinctVisits:observed.size});
  }

  if (errors.length) throw Error('browser errors: ' + errors.join('; '));
  return {base, passed: true, count: checks.length, checks};
}
