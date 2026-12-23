"""Focused inline tour checks; exact staged-byte browser fixture."""
from pathlib import Path
import sys,json,mimetypes
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
base="https://preview.invalid/operations-automation-portfolio/"
def route(r):
    url=r.request.url
    if not url.startswith(base):return r.abort()
    path=(root/unquote(urlsplit(url).path.split("/operations-automation-portfolio/",1)[1])).resolve()
    if path.is_dir():path=path/"index.html"
    if not path.is_file():return r.fulfill(status=404,body="not found")
    r.fulfill(status=200,path=str(path),content_type=mimetypes.guess_type(path)[0] or "application/octet-stream")
results=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome")
    for w,h,theme,motion in [(320,568,"light","no-preference"),(390,844,"light","no-preference"),(768,1024,"light","no-preference"),(1440,900,"light","no-preference"),(390,844,"dark","reduce")]:
        pg=b.new_page(viewport={"width":w,"height":h},color_scheme=theme,reduced_motion=motion)
        errors=[];pg.on("pageerror",lambda e:errors.append(str(e)));pg.route("**/*",route)
        pg.goto(base,wait_until="domcontentloaded")
        assert pg.locator("h1").count()==1
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert pg.locator("main > section.aster-tutorial + section.home-factory-tour").count()==1
        assert pg.locator("main > section.home-factory-tour:last-child").count()==1
        assert pg.locator(".home-factory-tour .stage").count()==1
        pg.locator("#factory-tour").scroll_into_view_if_needed()
        pg.locator("#tour-arrival").scroll_into_view_if_needed()
        pg.locator(".stage.ready").wait_for(timeout=10000)
        pg.locator('.stage[data-rendered="arrival"]').wait_for(timeout=10000)
        pg.screenshot(path=str(out/f"{w}-{theme}-arrival.png"))
        for scene in ["receiving","production","utilities","quality","office"]:
            pg.locator(f'#tour-{scene}').evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
            pg.locator(f'.stage[data-rendered="{scene}"]').wait_for(state="attached",timeout=10000)
            assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth")
            pg.wait_for_timeout(650)
            assert pg.locator(f'#tour-{scene}>h2').evaluate("(el)=>el.getBoundingClientRect().top>=document.querySelector('.stage').getBoundingClientRect().bottom-1 || innerWidth>800"),scene
            pg.screenshot(path=str(out/f"{w}-{theme}-{scene}.png"))
        for id in ["selected-work","review-paths","component-explorer","connected-bi","operating-model","contact"]:
            pg.evaluate("(id)=>location.hash=id",id)
            pg.wait_for_timeout(300)
            assert pg.locator(f"#{id}").is_visible(),id
            assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),id
        assert not errors,errors
        results.append({"viewport":[w,h],"theme":theme,"motion":motion,"all_scenes":True,"anchors":True,"reflow":True})
        print(results[-1],flush=True);pg.close()
    pg=b.new_page(java_script_enabled=False,viewport={"width":390,"height":844});pg.route("**/*",route);pg.goto(base)
    assert pg.locator(".home-factory-tour .poster img").count()==1
    pg.locator(".tour-evidence").first.locator("summary").click()
    assert pg.locator("#selected-work").is_visible()
    assert pg.locator(".aster-tutorial a.launch").get_attribute("href")=="enterprise/living-plant/"
    assert pg.locator("#tour-arrival a.primary").count()==0
    results.append({"no_js":True,"evidence":True,"native_link":True});b.close()
(out/"inline-results.json").write_text(json.dumps(results,indent=2))

