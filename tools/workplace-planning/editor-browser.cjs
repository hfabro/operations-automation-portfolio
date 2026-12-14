const assert = require('node:assert/strict');
const { join } = require('node:path');

const desk = (page, id) => page.locator('#floor-plan [data-desk="' + id + '"]');
const button = (page, id) => page.locator('#' + id);
const text = (page, id) => button(page, id).innerText();
const selectDesk = (page, id) => button(page, 'desk-object').selectOption(id);
const canvas = page => page.locator('#spatial-canvas canvas');
const frame = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

async function activate(page, requireGpu) {
  const start = Date.now();
  await button(page, 'view-3d').click();
  // Move the host into view so the intentionally demand-driven renderer can paint.
  await page.waitForFunction(() => document.querySelector('#spatial-canvas canvas') ||
    document.querySelector('#scene-status').textContent.startsWith('3D is unavailable'));
  if (!(await canvas(page).count())) {
    assert.equal(requireGpu, false, 'This run requires a working WebGL2 renderer.');
    assert.match(await text(page, 'scene-status'), /Plan editing/);
    return null;
  }
  await canvas(page).scrollIntoViewIfNeeded();
  await page.waitForFunction(() => Number(document.querySelector('#spatial-canvas canvas')?.dataset.frames) >= 1);
  const data = await canvas(page).evaluate(node => {
    const gl = node.getContext('webgl2');
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return { ...node.dataset, backend: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      gpuError: gl.getError(), browserCanvas: [node.width, node.height] };
  });
  assert.equal(data.gpuError, 0);
  assert.ok(Number(data.triangles) > 1000);
  assert.ok(Number(data.drawCalls) < 100);
  return { ...data, activationMs: Date.now() - start };
}

async function nextFrame(page, action) {
  const snapshot = () => page.evaluate(() => {
    const c=document.querySelector('#spatial-canvas canvas'), host=document.querySelector('#spatial-canvas');
    const rect=el=>{const r=el?.getBoundingClientRect();return r?{x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom}:null};
    return {time:performance.now(),scrollY,viewport:[innerWidth,innerHeight],visibility:document.visibilityState,canvas:rect(c),host:rect(host),frame:c?.dataset.frames,active:document.activeElement?.id,action:document.activeElement?.dataset.camera||null,contextLost:c?.getContext('webgl2')?.isContextLost(),events:(window.__frameTrace||[]).slice(-24)};
  });
  // Observe, do not alter, the original scheduling or native action.
  const before = Number(await canvas(page).getAttribute('data-frames'));
  const pre=await snapshot();
  try {
    await action();
    const post=await snapshot();
    try {
      await page.waitForFunction(count => Number(document.querySelector('#spatial-canvas canvas')?.dataset.frames) > count, before);
    } catch (error) {
      console.log('FRAME_TIMEOUT '+JSON.stringify({before,pre,post,last:await snapshot()}));
      throw error;
    }
    console.log('FRAME_PASS '+JSON.stringify({before,pre,post,last:await snapshot()}));
  } catch (error) { throw error; }
}

async function fillPoint(page, x, y) {
  await button(page, 'desk-x').fill(String(x));
  await button(page, 'desk-y').fill(String(y));
}

async function snappedMove(page, id, x, y) {
  const tile = desk(page, id);
  const actual = {
    x: Number(await tile.getAttribute('data-x')), y: Number(await tile.getAttribute('data-y'))
  };
  // Some input backends quantize pointer events to whole CSS pixels.
  for (const axis of ['x', 'y']) {
    const intended = axis === 'x' ? x : y;
    assert.ok(Math.abs(actual[axis] - intended) <= .075, JSON.stringify({ actual, x, y }));
    assert.ok(Math.abs(actual[axis] * 20 - Math.round(actual[axis] * 20)) < 1e-6);
  }
  return actual;
}

// Reconciles the framed, nearly vertical orthographic projection against independent metric points.
async function screen(page, x, y) {
  const viewport = await canvas(page).boundingBox();
  const halfHeight = Math.max(21.5 / (viewport.width / viewport.height), 17.8);
  return {
    x: viewport.x + viewport.width / 2 + (x - 20) * viewport.height / (2 * halfHeight),
    y: viewport.y + viewport.height / 2 + (y - 15) * viewport.height / (2 * halfHeight)
  };
}

async function drag(page, from, to) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
}

async function journey(page, audit, output) {
  await page.evaluate(() => {
    window.__frameTrace=[];
    const record=(type,extra={})=>{window.__frameTrace.push({type,time:performance.now(),scrollY,frame:document.querySelector('#spatial-canvas canvas')?.dataset.frames,...extra});if(window.__frameTrace.length>80)window.__frameTrace.shift()};
    document.addEventListener('click',e=>{const action=e.target.closest('[data-camera]')?.dataset.camera;if(action)record('camera',{action});},true);
    document.addEventListener('visibilitychange',()=>record('visibility',{state:document.visibilityState}));
    window.addEventListener('scroll',()=>record('scroll'),{passive:true});
    const host=document.querySelector('#spatial-canvas');
    if(host){const observer=new IntersectionObserver(([entry])=>record('intersection',{intersecting:entry.isIntersecting,ratio:entry.intersectionRatio}));observer.observe(host);host.addEventListener('webglcontextlost',()=>record('contextlost'),true);host.addEventListener('webglcontextrestored',()=>record('contextrestored'),true);}
  });

  const layout = button(page, 'layout');
  const selection = button(page, 'desk-object');
  await layout.selectOption('reconfigure');
  assert.equal(await desk(page, 'studio-seat-42').getAttribute('data-x'), '34.8');
  await button(page, 'duplicate-layout').press('Enter');
  const initialDraft = await layout.inputValue();
  assert.match(await text(page, 'layout-state'), /Unsaved session draft/);
  await selectDesk(page, 'studio-seat-42');
  await fillPoint(page, 24000, 2500);
  await button(page, 'apply-desk').press('Enter');
  assert.match(await text(page, 'edit-status'), /overlaps studio-seat-1/);
  assert.equal(await desk(page, 'studio-seat-42').getAttribute('data-x'), '34.8');
  assert.equal(await button(page, 'undo-layout').isDisabled(), true);
  await fillPoint(page, 40200, 7000);
  await button(page, 'apply-desk').click();
  assert.match(await text(page, 'edit-status'), /outside Project studio/);
  await page.keyboard.press('Escape');
  assert.equal(await button(page, 'desk-x').inputValue(), '34800');
  await desk(page, 'studio-seat-42').click();
  assert.equal(await selection.inputValue(), 'studio-seat-42');
  await button(page, 'move-mode').click();
  await desk(page, 'studio-seat-42').scrollIntoViewIfNeeded();
  const planPoint = (x, y) => page.locator('#floor-plan').evaluate((svg, [x, y]) => {
    const point = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
    return { x: point.x, y: point.y };
  }, [x, y]);
  await drag(page, await planPoint(34.8, 7), await planPoint(36.15, 7));
  await snappedMove(page, 'studio-seat-42', 36.15, 7);
  await button(page, 'undo-layout').press('Enter');
  assert.equal(await desk(page, 'studio-seat-42').getAttribute('data-x'), '34.8');
  await button(page, 'move-mode').click();

  const gl = await activate(page, process.env.REQUIRE_WORKPLACE_GPU === '1');
  let movedX = '34.8';
  if (gl) {
    const top = page.locator('[data-camera="top"]');
    await nextFrame(page, () => top.click());
    await selectDesk(page, '');
    await canvas(page).scrollIntoViewIfNeeded();
    const start = await screen(page, 34.8, 7);
    await page.mouse.click(start.x, start.y);
    assert.equal(await selection.inputValue(), 'studio-seat-42');
    await page.waitForFunction(() => document.querySelector('#spatial-canvas canvas')?.dataset.deskCenter === '14.8,-8');
    const target = await screen(page, 36.15, 7);
    await drag(page, start, target);
    assert.equal(await desk(page, 'studio-seat-42').getAttribute('data-x'), '34.8', 'Orbit must not move furniture');
    await nextFrame(page, () => page.locator('[data-camera="frame"]').click());
    await nextFrame(page, () => top.click());
    await button(page, 'move-mode').click();
    await canvas(page).scrollIntoViewIfNeeded();
    const item = await screen(page, 34.8, 7), end = await screen(page, 36.15, 7);
    await page.mouse.move(item.x, item.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 6 });
    assert.ok(await page.locator('#plan-ghost .placement-ghost').count(), 'Drag renders a ghost before commit');
    assert.equal(await desk(page, 'studio-seat-42').getAttribute('data-x'), '34.8');
    await canvas(page).dispatchEvent('pointercancel', { pointerId: 1, isPrimary: true });
    await page.mouse.up();
    assert.equal(await desk(page, 'studio-seat-42').getAttribute('data-x'), '34.8', 'Cancel retains exact center');
    await drag(page, item, end);
    const moved = await snappedMove(page, 'studio-seat-42', 36.15, 7);
    movedX = String(moved.x);
    const sceneCenter = [moved.x - 20, moved.y - 15].map(n => Math.round(n * 1000) / 1000).join(',');
    await page.waitForFunction(expected => document.querySelector('#spatial-canvas canvas')?.dataset.deskCenter === expected, sceneCenter);
    await button(page, 'rotate-desk').press('Enter');
    assert.equal(await desk(page, 'studio-seat-42').getAttribute('data-rotation'), '90');
    await canvas(page).scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('#spatial-canvas canvas')?.dataset.deskXAxis === '0,1');
    await button(page, 'undo-layout').press('Enter');
    assert.equal(await desk(page, 'studio-seat-42').getAttribute('data-rotation'), '0');
    await button(page, 'undo-layout').press('Enter');
    assert.equal(await desk(page, 'studio-seat-42').getAttribute('data-x'), '34.8');
    await button(page, 'redo-layout').press('Enter');
    assert.equal(await desk(page, 'studio-seat-42').getAttribute('data-x'), movedX);
    await button(page, 'add-desk').click();
    await canvas(page).scrollIntoViewIfNeeded();
    const free = await screen(page, 24, 8.5);
    await page.mouse.click(free.x, free.y);
    assert.ok(Math.abs(Number(await button(page, 'desk-x').inputValue()) - 24000) <= 75);
    assert.ok(Math.abs(Number(await button(page, 'desk-y').inputValue()) - 8500) <= 75);
    await fillPoint(page, 24000, 8500);
    await button(page, 'apply-desk').press('Enter');
    assert.equal(await desk(page, 'added-desk-1').getAttribute('data-y'), '8.5');
    assert.match(await text(page, 'draft-metrics'), /136 → 137/);
    await button(page, 'copy-desk').press('Enter');
    await fillPoint(page, 25350, 8500);
    await button(page, 'apply-desk').press('Enter');
    assert.equal(await desk(page, 'added-desk-2').getAttribute('data-x'), '25.35');
    await button(page, 'remove-desk').press('Enter');
    assert.equal(await desk(page, 'added-desk-2').count(), 0);
    await button(page, 'show-clearance').check();
    await canvas(page).scrollIntoViewIfNeeded();
    await nextFrame(page, async () => { await page.locator('[data-camera="angled"]').click(); await canvas(page).scrollIntoViewIfNeeded(); });
    if (output) await page.locator('#spatial-stage').screenshot({ path: join(output, 'editor-desktop.jpg'), quality: 85 });
    await nextFrame(page, () => button(page, 'raise-walls').check());
    if (output) await canvas(page).screenshot({ path: join(output, 'editor-full-height.jpg'), quality: 85 });
    await nextFrame(page, () => button(page, 'raise-walls').uncheck());
    await audit(page);
    await canvas(page).scrollIntoViewIfNeeded();
    const rest = await canvas(page).getAttribute('data-frames');
    await frame(page);
    await frame(page);
    assert.equal(await canvas(page).getAttribute('data-frames'), rest, 'Scene should stay idle between interactions');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await frame(page);
    await frame(page);
    await page.locator('[data-camera="right"]').evaluate(control => control.click());
    await frame(page);
    await frame(page);
    assert.equal(await canvas(page).getAttribute('data-frames'), rest, 'An offscreen canvas should suspend drawing');
    await canvas(page).scrollIntoViewIfNeeded();
    const loss = await canvas(page).evaluate(node => {
      const extension = node.getContext('webgl2').getExtension('WEBGL_lose_context');
      if (extension) extension.loseContext();
      else node.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
      return extension ? 'GL extension' : 'event';
    });
    await canvas(page).waitFor({ state: 'detached' });
    assert.match(await text(page, 'scene-status'), /context was lost/);
    assert.equal(await layout.inputValue(), initialDraft);
    assert.equal(await desk(page, 'studio-seat-42').getAttribute('data-x'), movedX);
    const retry = await activate(page, process.env.REQUIRE_WORKPLACE_GPU === '1');
    if (retry) {
      await canvas(page).evaluate(node => { window.workplaceReleasedGL = node.getContext('webgl2'); });
      await button(page, 'view-plan').click();
      assert.equal(await canvas(page).count(), 0);
      await page.waitForFunction(() => window.workplaceReleasedGL.isContextLost() ||
        !window.workplaceReleasedGL.getExtension('WEBGL_lose_context'));
      await page.evaluate(() => delete window.workplaceReleasedGL);
    }
    console.log(JSON.stringify({ desktop3d: gl, loss, recreated: !!retry }));
  }

  await page.getByText('Try six additional shared desks', { exact: true }).click();
  await button(page, 'example-layout').click();
  const example = await layout.inputValue();
  assert.notEqual(initialDraft, example);
  assert.match(await text(page, 'draft-metrics'), /136 → 142[\s\S]*52 → 52[\s\S]*84 → 90[\s\S]*5 → 0[\s\S]*1,200 m² unchanged/);
  assert.match(await text(page, 'gate-table'), /Draft load unverified/);
  assert.match(await button(page, 'cash-flow').textContent(), /Draft cost is unresolved/);
  assert.match(await button(page, 'brief-preview').textContent(), /Unpriced draft/);
  assert.match(await text(page, 'observed-summary'), /275 occupied of 360 available/);
  const initialRanking = await text(page, 'recommendation');
  assert.match(initialRanking, /Investigate: Consolidate/);
  await button(page, 'undo-layout').click();
  assert.match(await text(page, 'draft-metrics'), /136 → 136/);
  await button(page, 'redo-layout').click();
  assert.match(await text(page, 'draft-metrics'), /136 → 142/);
  await button(page, 'growth').fill('10');
  assert.doesNotMatch(await text(page, 'draft-metrics'), /5 → 0/);
  await button(page, 'growth').fill('0');
  await layout.selectOption(initialDraft);
  assert.equal(await desk(page, 'studio-seat-42').getAttribute('data-x'), movedX);
  await layout.selectOption('reconfigure');
  assert.equal(await desk(page, 'studio-seat-42').getAttribute('data-x'), '34.8');
  assert.equal(await button(page, 'desk-actions').isVisible(), false);
  await layout.selectOption(example);
  page.once('dialog', dialog => dialog.dismiss());
  await button(page, 'discard-layout').click();
  assert.equal(await layout.inputValue(), example);
  page.once('dialog', dialog => dialog.accept());
  await button(page, 'discard-layout').click();
  assert.equal(await layout.inputValue(), 'reconfigure');
  assert.equal(await layout.locator('option[value="' + example + '"]').count(), 0);
  await page.reload();
  assert.equal(await layout.inputValue(), 'existing');
  assert.equal(await layout.locator('optgroup').count(), 1);
}

async function mobile(page, output) {
  await button(page, 'duplicate-layout').tap();
  await selectDesk(page, 'commons-seat-1');
  assert.match(await text(page, 'desk-detail'), /Shared pool.*All departments/s);
  const gl = await activate(page, process.env.REQUIRE_WORKPLACE_GPU === '1');
  if (!gl) return;
  assert.equal(await button(page, 'plan-view').isVisible(), false);
  await nextFrame(page, () => page.locator('[data-camera="top"]').tap());
  await canvas(page).scrollIntoViewIfNeeded();
  const target = await screen(page, 24, 2.5);
  await page.touchscreen.tap(target.x, target.y);
  assert.equal(await button(page, 'desk-object').inputValue(), 'studio-seat-1');
  await nextFrame(page, () => page.locator('[data-camera="angled"]').tap());
  if (output) await page.locator('#spatial-stage').screenshot({ path: join(output, 'editor-mobile.jpg'), quality: 85 });
  await page.setViewportSize({ width: 844, height: 390 });
  await canvas(page).scrollIntoViewIfNeeded();
  await frame(page);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.equal(await button(page, 'desk-object').inputValue(), 'studio-seat-1');
  await button(page, 'view-plan').tap();
  assert.equal(await canvas(page).count(), 0);
  assert.equal(await button(page, 'plan-view').isVisible(), true);
  console.log(JSON.stringify({ mobile3d: gl }));
}

async function fallback(browser, url) {
  const cases = ['gpu-disabled', 'blocked', 'canceled'];
  for (const kind of cases) {
    const page = await browser.newPage();
    if (kind === 'gpu-disabled') await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type === 'webgl2' ? null : original.call(this, type, ...args);
      };
    });
    let finish;
    if (kind !== 'gpu-disabled') await page.route('**/scene.bundle.js', async route => {
      if (kind === 'canceled') await new Promise(resolve => { finish = resolve; });
      await (kind === 'blocked' ? route.abort() : route.continue());
    });
    await page.goto(url);
    const request = page.waitForRequest('**/scene.bundle.js');
    await button(page, 'view-3d').click();
    await request;
    if (kind === 'canceled') {
      await button(page, 'view-plan').click();
      const response = page.waitForResponse('**/scene.bundle.js');
      finish();
      await response;
      await frame(page);
      assert.match(await text(page, 'scene-status'), /canceled/);
    } else await page.waitForFunction(() => document.querySelector('#scene-status').textContent.startsWith('3D is unavailable'));
    assert.equal(await canvas(page).count(), 0);
    await button(page, 'duplicate-layout').click();
    await selectDesk(page, 'studio-seat-1');
    await fillPoint(page, 25000, 8500);
    await button(page, 'apply-desk').press('Enter');
    assert.equal(await desk(page, 'studio-seat-1').getAttribute('data-y'), '8.5');
    await page.close();
  }
}

module.exports = { activate, fallback, journey, mobile, nextFrame, screen };
