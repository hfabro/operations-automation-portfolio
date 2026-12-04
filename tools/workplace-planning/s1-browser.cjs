const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');
const editor = require('./editor-browser.cjs');

const control = (page, id) => page.locator('#' + id);
const plan = page => control(page, 'floor-plan');
const objects = page => plan(page).locator('[data-object]');
const canvas = page => page.locator('#spatial-canvas canvas');
const at = page => plan(page).locator('.catalog-object').evaluateAll(nodes => nodes.map(node => ({
  id: node.dataset.object, type: node.dataset.catalog, x: Number(node.dataset.x), y: Number(node.dataset.y),
  rotation: Number(node.dataset.rotation)
})));

async function download(page, action) {
  const [file] = await Promise.all([page.waitForEvent('download'), action.click()]);
  return readFile(await file.path());
}

async function showExchange(page) {
  if (!(await control(page, 'import-layout').isVisible())) await page.locator('#layout-exchange > summary').click();
}

async function importFile(page, filename, buffer) {
  await showExchange(page);
  await control(page, 'import-layout').click();
  await control(page, 'import-file').setInputFiles({ name: filename, mimeType:'application/json', buffer });
  await control(page, 'import-review-title').waitFor();
}

async function add(page, id, x, y, press) {
  await control(page, 'furniture-catalog').selectOption(id);
  await press('add-desk');
  await control(page, 'desk-x').fill(String(x));
  await control(page, 'desk-y').fill(String(y));
  await press('apply-desk');
}

async function scenario(browser, route, capture, requireGPU, audit) {
  const context = await browser.newContext({ viewport:{width:1440,height:980}, acceptDownloads:true, reducedMotion:'reduce' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const press = id => control(page, id).press('Enter');
  await page.goto(route);
  await control(page, 'studio-app').waitFor();
  await control(page, 'layout').selectOption('reconfigure');
  await showExchange(page);
  const legacy = await download(page, control(page, 'export-layout'));
  assert.equal(JSON.parse(legacy).schemaVersion, 'workplace-layout/1');
  await importFile(page,'desk-v1-source.json',legacy);
  await press('confirm-import');
  await add(page,'storage-cabinet',33000,22000,press);
  await add(page,'meeting-table',20000,23000,press);
  await add(page,'meeting-chair',22000,23000,press);
  assert.equal(await objects(page).count(),139);
  assert.equal(await plan(page).locator('[data-desk]').count(),136);
  assert.match(await control(page,'draft-metrics').innerText(),/136 → 136/);
  await control(page, 'desk-object').selectOption((await at(page)).find(item => item.type === 'meeting-chair').id);
  const webgl = await editor.activate(page, requireGPU);
  if (webgl) await page.waitForFunction(() => document.querySelector('#spatial-canvas canvas')?.dataset.deskCenter === '2,8');
  await press('group-mode');
  if (webgl) {
    await editor.nextFrame(page, () => page.locator('[data-camera="top"]').click());
    await canvas(page).scrollIntoViewIfNeeded();
    const position = await editor.screen(page,20,23);
    await page.mouse.click(position.x,position.y);
    await editor.nextFrame(page, () => page.locator('[data-camera="angled"]').click());
  } else {
    await plan(page).locator('[data-catalog="meeting-table"] .desk-top').click();
  }
  assert.equal(await plan(page).locator('.selected-desk').count(),2);
  await control(page,'group-x').fill('800');
  await control(page,'group-y').fill('1000');
  await press('group-move');
  assert.deepEqual((await at(page)).filter(item=>item.type.startsWith('meeting')).map(item=>[item.x,item.y]), [[20.8,24],[22.8,24]]);
  await control(page,'group-pivot').selectOption('active');
  assert.match(await control(page,'group-pivot-position').innerText(),/20800 \/ 24000/);
  await press('group-rotate');
  assert.deepEqual((await at(page)).filter(item=>item.type.startsWith('meeting')).map(item=>[item.x,item.y,item.rotation]),
    [[20.8,24,90],[20.8,26,90]]);
  if (webgl) {
    await canvas(page).scrollIntoViewIfNeeded();
    await page.waitForFunction(() => {
      const canvas = document.querySelector('#spatial-canvas canvas');
      return canvas?.dataset.deskCenter === '0.8,9' && canvas?.dataset.deskXAxis === '0,1';
    });
  }
  if (capture) {
    await control(page, 'spatial-stage').scrollIntoViewIfNeeded();
    await page.screenshot({ path:join(capture,'s1-group-desktop.png') });
  }
  if (audit) await audit(page);
  await control(page,'group-x').fill('2000');
  await control(page,'group-y').fill('-4000');
  const beforeCopy = await at(page);
  await press('group-copy');
  const copied = await at(page);
  assert.equal(new Set(copied.map(item=>item.id)).size,5);
  assert.equal(await plan(page).locator('.selected-desk').count(),2);
  await control(page,'group-x').fill('6000');
  await press('group-move');
  assert.match(await control(page,'edit-status').innerText(),/extends outside/);
  assert.deepEqual(await at(page),copied);
  await press('undo-layout');
  assert.deepEqual(await at(page),beforeCopy);
  assert.equal(await plan(page).locator('.selected-desk').count(),2);
  await press('redo-layout');
  assert.deepEqual(await at(page),copied);
  await press('group-remove');
  assert.deepEqual(await at(page),beforeCopy);
  await press('undo-layout');
  assert.deepEqual(await at(page),copied);
  assert.equal(await plan(page).locator('.selected-desk').count(),2);

  await showExchange(page);
  const schema = JSON.parse(await download(page,page.getByRole('link',{name:'Download v2 furniture schema'})));
  assert.equal(schema.properties.schemaVersion.const,'workplace-layout/2');
  const expanded = await download(page,control(page,'export-layout'));
  const outgoing = JSON.parse(expanded);
  assert.equal(outgoing.schemaVersion,'workplace-layout/2');
  assert.equal(outgoing.lockedContext.catalogRevision,'larkspur-furniture-r1');
  assert.equal(outgoing.parentFingerprint, JSON.parse(legacy).fingerprint);
  assert.equal(outgoing.objects.length,141);
  assert.equal(outgoing.objects.filter(item=>item.catalogId==='generic-desk').length,136);
  if (webgl) await press('view-plan');
  await page.reload();
  await control(page,'studio-app').waitFor();
  await importFile(page,'furniture-s1.json',expanded);
  assert.match(await control(page,'import-status').innerText(),/Validated.*furniture-s1/);
  assert.match(await control(page,'import-lineage').innerText(),/parent unavailable/);
  assert.equal(await page.locator('#import-after .catalog-object').count(),5);
  await press('confirm-import');
  const order = list => list.slice().sort((a,b)=>a.id.localeCompare(b.id));
  assert.deepEqual(order(await at(page)),order(copied));
  assert.deepEqual(await download(page,control(page,'export-layout')),expanded);
  const restoredScene = await editor.activate(page,requireGPU);
  if (restoredScene) {
    const cabinet = copied.find(item=>item.type==='storage-cabinet');
    await control(page,'desk-object').selectOption(cabinet.id);
    await canvas(page).scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('#spatial-canvas canvas')?.dataset.deskCenter === '13,7');
    const canLose = await canvas(page).evaluate(node => {
      const context = node.getContext('webgl2');
      const extension = context.getExtension('WEBGL_lose_context');
      if (!extension) return false;
      extension.loseContext();
      return true;
    });
    if (canLose) {
      await page.waitForFunction(() => document.getElementById('scene-status').textContent.includes('context was lost'));
      assert.deepEqual(order(await at(page)),order(copied));
      await editor.activate(page,requireGPU);
    }
    await press('view-plan');
  }
  await importFile(page,'desk-v1.json',legacy);
  await press('confirm-import');
  assert.equal((await at(page)).length,0);
  assert.deepEqual(await download(page,control(page,'export-layout')),legacy);
  assert.deepEqual(errors,[]);
  await context.close();
  return {webgl, restoredObjects:141};
}

async function mobile(browser, route, capture, audit) {
  const context = await browser.newContext({viewport:{width:390,height:844}, hasTouch:true, reducedMotion:'reduce'});
  const page = await context.newPage();
  const tap = id => control(page,id).tap();
  await page.goto(route);
  await control(page,'studio-app').waitFor();
  await control(page,'layout').selectOption('reconfigure');
  await tap('duplicate-layout');
  await add(page,'meeting-table',20000,23000,tap);
  await add(page,'meeting-chair',22000,23000,tap);
  await tap('group-mode');
  await plan(page).locator('[data-catalog="meeting-table"] .desk-top').tap();
  await control(page,'group-x').fill('500');
  await tap('group-move');
  assert.deepEqual((await at(page)).map(item=>item.x),[20.5,22.5]);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),390);
  if (audit) await audit(page);
  if (capture) {
    await control(page,'group-editor').evaluate(element=>element.scrollIntoView({block:'center'}));
    await page.screenshot({path:join(capture,'s1-group-mobile.png')});
  }
  await page.setViewportSize({width:320,height:844});
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),320);
  await context.close();
}

module.exports = async function verifyS1(browser, route, capture, requireGPU, audit) {
  const outcome = await scenario(browser, route, capture, requireGPU, audit);
  await mobile(browser, route, capture, audit);
  console.log(JSON.stringify({s1:outcome,touchGroup:true}));
};
