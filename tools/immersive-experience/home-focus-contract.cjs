// Visitor entry checks shared by the positioning and bright-home browser suites.
const assert=require('node:assert/strict');
const entries=[
  ['Play Aster Works Living Plant','enterprise/living-plant/'],
  ['Try a service decision','business-intelligence/aster-hall-service.html'],
  ['See Selected Work','work/'],
  ['View r\u00e9sum\u00e9','resume/'],
];
const inView=(rect,width,height)=>rect&&rect.x>=-1&&rect.y>=-1&&rect.x+rect.width<=width+1&&rect.y+rect.height<=height+1;
async function verifyOpening(page,width,height,{waitForFonts=true}={}){
  const hero=page.locator('.home-intro');
  if(waitForFonts)await page.evaluate(()=>document.fonts.ready);
  assert.equal(await hero.locator('a[href="enterprise/production-pilot/"],a[href="work/industrial-facility/#workbench"]').count(),0,'former duplicate hero promotions moved');
  assert.equal(await page.getByRole('link',{name:entries[0][0],exact:true}).count(),1,'one flagship link');
  const geometry=[];
  for(const [label,href] of entries){
    const link=hero.getByRole('link',{name:label,exact:true});
    assert.equal(await link.count(),1);
    assert.equal(await link.getAttribute('href'),href);
    assert.equal(await link.getAttribute('target'),null);
    const rect=await link.boundingBox();
    assert.ok(inView(rect,width,height),JSON.stringify({label,width,height,rect}));
    assert.ok(rect.width+1e-4>=44&&rect.height+1e-4>=44,JSON.stringify({label,width,rect}));
    geometry.push({label,rect});
  }
  const preview=hero.getByRole('region',{name:'Aster Works gameplay preview',exact:true});
  assert.equal(await preview.getByRole('link',{name:entries[0][0],exact:true}).count(),1,'play and preview share a region');
  const picture=await preview.locator('.teaser-screen').boundingBox();
  assert.ok(inView(picture,width,height),JSON.stringify({width,height,picture}));
  const button=geometry[0].rect;
  if(width<760){
    const region=await preview.boundingBox();
    assert.ok(picture.width>=region.width-4,JSON.stringify({width,picture,region}));
    assert.ok(picture.y>=button.y+button.height-1,'The enlarged phone preview follows the Play link');
  }
  const gapX=Math.max(picture.x-button.x-button.width,button.x-picture.x-picture.width,0);
  const gapY=Math.max(picture.y-button.y-button.height,button.y-picture.y-picture.height,0);
  assert.ok(gapX<=32&&gapY<=32&&(gapX===0||gapY===0),JSON.stringify({width,gapX,gapY}));
  return {geometry,picture};
}
async function openModelGallery(page){
  const gallery=page.locator('.home-focus-gallery details');
  if(await gallery.getAttribute('open')===null)await gallery.locator('summary').press('Enter');
  assert.ok(await page.locator('#explore-perspectives').isVisible());
  assert.equal(await gallery.locator('a.home-aster').getAttribute('href'),'work/industrial-facility/#workbench');
}
module.exports={verifyOpening,openModelGallery};
