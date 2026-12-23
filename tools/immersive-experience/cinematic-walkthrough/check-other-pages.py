"""Secondary discovery route checks against exact staged-byte fixture."""
from pathlib import Path
import sys,mimetypes,json,re
from urllib.parse import unquote,urlsplit
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
base="https://preview.invalid/operations-automation-portfolio/"
def route(r):
    if not r.request.url.startswith(base):return r.abort()
    path=root/unquote(urlsplit(r.request.url).path.split("/operations-automation-portfolio/",1)[1])
    if path.is_dir():path=path/"index.html"
    if not path.is_file():return r.fulfill(status=404,body="not found")
    r.fulfill(status=200,path=str(path),content_type=mimetypes.guess_type(path)[0] or "application/octet-stream")
checks=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome")
    for w,h,theme in [(320,568,"light"),(390,844,"light"),(768,1024,"light"),(1440,900,"light"),(390,844,"dark")]:
        for slug in ["work","demos","smart-factory","business-intelligence"]:
            pg=b.new_page(viewport={"width":w,"height":h},color_scheme=theme,reduced_motion="reduce")
            pg.route("**/*",route);errors=[];pg.on("pageerror",lambda e:errors.append(str(e)))
            pg.goto(base+slug+"/",wait_until="domcontentloaded")
            assert pg.locator("h1").count()==1
            assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),(slug,w)
            assert pg.locator('link[href*="route-editorial.css"]').count()==1
            if slug=="work":
                assert pg.locator("#featured-work article").count()==3
                first=pg.locator("#featured-work h3 a").first
                y=first.bounding_box()["y"]
                assert first.get_attribute("href")=="../work/facilities-digital-operations/"
                pg.locator("#work-search").wait_for()
                pg.locator("#work-search").fill("ladder")
                assert pg.locator("#featured-work article:visible").count()==1
                assert "Ladder" in pg.locator("#featured-work article:visible h3").inner_text()
                pg.locator("#work-search").fill("")
                assert pg.locator("#more-case-studies article:visible").count()>1
                checks.append({"route":slug,"width":w,"theme":theme,"first_case_y":round(y),"filter":True})
            elif slug=="demos":
                links=pg.locator(".demo-production-list a")
                assert links.count()==4 and links.evaluate_all("a=>a.map(x=>x.getAttribute('href'))")==["../enterprise/production-pilot/","../enterprise/production-pilot/disruption/","../enterprise/production-pilot/delivery-risk/","../enterprise/production-pilot/customer-delivery/"]
                assert pg.locator(".demo-production-list img").count()==4
                assert pg.locator("#demo-library .visitor-challenge").count()==5
                pg.locator("#production-exercises").scroll_into_view_if_needed();pg.wait_for_timeout(300)
                pg.screenshot(path=str(out/f"{slug}-{w}-{theme}-production.png"))
                checks.append({"route":slug,"width":w,"theme":theme,"four_original_decisions":True,"five_challenges":True})
            elif slug=="smart-factory":
                assert pg.locator(".hub-summary .route-image img").count()==1
                assert pg.locator("a[href='../demos/smart-factory-roadmap/']").count()>=1
                pg.locator("#it-ot").scroll_into_view_if_needed();pg.screenshot(path=str(out/f"{slug}-{w}-{theme}-layers.png"))
                checks.append({"route":slug,"width":w,"theme":theme,"visual":True,"framework":True})
            else:
                assert pg.locator(".showcase-starts a").evaluate_all("a=>a.map(x=>x.getAttribute('href'))")==["machine-intelligence.html","management-overview.html?review=1#management-review-guide","management-overview.html?source=current&review=1#management-review-guide"]
                assert pg.locator(".route-bi-visual img").count()==1
                checks.append({"route":slug,"width":w,"theme":theme,"entry_links":True,"visual":True})
            assert not errors,(slug,w,errors)
            pg.close()
    for slug in ["work","demos","smart-factory","business-intelligence"]:
        pg=b.new_page(viewport={"width":390,"height":844},java_script_enabled=False)
        pg.route("**/*",route);pg.goto(base+slug+"/")
        assert pg.locator("h1").is_visible() and pg.evaluate("document.documentElement.scrollWidth<=innerWidth")
        checks.append({"route":slug,"no_js":True})
        pg.close()
    b.close()
(out/"checks.json").write_text(json.dumps(checks,indent=2))
print(json.dumps(checks))

