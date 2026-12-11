"""Reproduces: Secret Santa invite -> sign in / sign up + email confirmation in a NEW browser context -> lands on the group.
Runs only against this sandbox (localhost:8080 + isolated draft backend 127.0.0.1:8001). Fixture accounts only.
The confirmation landing is SIMULATED (pre-confirmed fixture + normal password sign-in tokens placed in the redirect
hash, as GoTrue does after /verify), NOT a real email (SMTP). The app's own signup request is intercepted so we reuse
exactly the redirect it asks for. Tokens are never printed or saved.
Usage: python3 scripts/e2e/santa_return.py <label> [es|en]"""
import asyncio, json, os, sys, uuid, urllib.request, subprocess
from urllib.parse import urlparse, parse_qs, urlencode
from playwright.async_api import async_playwright
APP="http://localhost:8080"; GT="http://127.0.0.1:8001"; KEY=os.environ["SUPABASE_SERVICE_ROLE_KEY"]; PUB=os.environ["SUPABASE_PUBLISHABLE_KEY"]
LABEL=sys.argv[1] if len(sys.argv)>1 else "run"; LANG=sys.argv[2] if len(sys.argv)>2 else "es"
OUT=f"/tmp/santa-evidence/{LABEL}"; os.makedirs(OUT, exist_ok=True)
def post(url, body, key):
    r=urllib.request.Request(url, json.dumps(body).encode(), {"apikey":key,"Authorization":"Bearer "+key,"Content-Type":"application/json"})
    return json.load(urllib.request.urlopen(r))
def new_user(email,pw): return post(GT+"/auth/v1/admin/users",{"email":email,"password":pw,"email_confirm":True},KEY)
def sql(q): return subprocess.run(["psql","-Atqc",q],capture_output=True,text=True,check=True).stdout.strip()
async def login(pg,email,pw):
    await pg.fill("input[type=email]",email); await pg.fill("input[type=password]",pw)
    await pg.locator("form button[type=submit]").click(); await pg.wait_for_timeout(3500)
async def main():
    tag=uuid.uuid4().hex[:8]; pw="Fixture-"+uuid.uuid4().hex[:12]
    host=new_user(f"santa-host-{tag}@example.com",pw)
    gid=sql(f"insert into ss_groups(owner_id,name) values ('{host['id']}','Fixture {tag}') returning id")
    code=sql(f"select join_code from ss_groups where id='{gid}'")
    join=f"/app/secret-santa/join/{code}"; clean=lambda u:u.split("#")[0].replace(APP,"").replace(code,"<code>")
    member=new_user(f"santa-member-{tag}@example.com",pw)
    res={"lang":LANG}; loc="en-US" if LANG=="en" else "es-ES"
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=lambda: b.new_context(viewport={"width":390,"height":844},locale=loc)
        # A) existing account, fresh context, no session
        c=await ctx(); pg=await c.new_page()
        await pg.goto(APP+join); await pg.wait_for_url("**/auth/login**"); res["A_login_url"]=clean(pg.url)
        await login(pg,member["email"],pw); res["A_after_login"]=clean(pg.url)
        await pg.screenshot(path=f"{OUT}/A-existing-login.png"); await c.close()
        # B) new account: invite -> signup in context 1; confirmation landing opened in separate context 2
        c1=await ctx(); p1=await c1.new_page(); seen={}
        async def fake_signup(route):
            seen["redirect"]=parse_qs(urlparse(route.request.url).query).get("redirect_to",[""])[0]
            em=json.loads(route.request.post_data or "{}").get("email")
            await route.fulfill(status=200,content_type="application/json",body=json.dumps({"id":str(uuid.uuid4()),"aud":"authenticated","role":"","email":em,"confirmation_sent_at":"2026-12-10T00:00:00Z","app_metadata":{},"user_metadata":{},"identities":[],"created_at":"2026-12-10T00:00:00Z","updated_at":"2026-12-10T00:00:00Z"}))
        await p1.route("**/auth/v1/signup**", fake_signup)
        await p1.goto(APP+join); await p1.wait_for_url("**/auth/login**")
        await p1.locator("form").locator("xpath=..").locator("a[href*='/auth/signup']").first.click() if False else await p1.locator("a[href*='/auth/signup']").last.click()
        await p1.wait_for_url("**/auth/signup**"); res["B_signup_url"]=clean(p1.url)
        new_email=f"santa-new-{tag}@example.com"; ins=p1.locator("form input")
        await ins.nth(0).fill("Nuevo Fixture"); await ins.nth(1).fill(new_email); await ins.nth(2).fill(pw); await ins.nth(3).fill(pw)
        await p1.locator("form button[type=submit]").click(); await p1.wait_for_timeout(1500)
        await p1.screenshot(path=f"{OUT}/B1-check-email.png")
        red=seen.get("redirect",""); res["B_email_redirect"]=clean(red)
        new_user(new_email,pw)
        tok=post(GT+"/auth/v1/token?grant_type=password",{"email":new_email,"password":pw},PUB)
        landing=red+"#"+urlencode({"access_token":tok["access_token"],"refresh_token":tok["refresh_token"],"expires_in":tok["expires_in"],"expires_at":tok.get("expires_at",0),"token_type":"bearer","type":"signup"})
        c2=await ctx(); p2=await c2.new_page()
        await p2.goto(landing); await p2.wait_for_timeout(5000)
        res["B_after_confirm_new_context"]=clean(p2.url)
        res["B_heading"]=((await p2.locator("main h1").first.text_content()) or "").strip()[:80]
        await p2.screenshot(path=f"{OUT}/B2-confirmed-new-context.png")
        # C) normal entry without invitation still goes to /app
        c3=await ctx(); p3=await c3.new_page()
        await p3.goto(APP+"/auth/login"); await login(p3,member["email"],pw); res["C_plain_login"]=clean(p3.url)
        # D) hostile next values are ignored
        res["D_hostile"]={}
        for bad in ["//evil.example/app","https://evil.example/app","/app/..%2F..%2Fevil","/%2F%2Fevil.example","/app\\\\evil.example","javascript:alert(1)"]:
            c4=await ctx(); p4=await c4.new_page()
            await p4.goto(APP+"/auth/login?"+urlencode({"next":bad})); await login(p4,member["email"],pw)
            res["D_hostile"][bad]=p4.url.replace(APP,"<app>"); await c4.close()
        # E) already signed in, opens login?next=<invite> -> goes to the group
        await p3.goto(APP+"/auth/login?"+urlencode({"next":join})); await p3.wait_for_timeout(3000)
        res["E_signed_in_with_next"]=clean(p3.url)
        await b.close()
    print(json.dumps(res,indent=1,ensure_ascii=False)); json.dump(res,open(f"{OUT}/result.json","w"),indent=1,ensure_ascii=False)
asyncio.run(main())
