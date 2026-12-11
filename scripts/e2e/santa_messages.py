import asyncio, json
from pathlib import Path
from playwright.async_api import async_playwright, expect
SH = Path(__file__).parent / "screenshots"; SH.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=20_000)
st = json.load(open(Path(__file__).parent / "state.json")); gid = st["gid"]
BASE = "http://localhost:8080"
async def login(browser, n, locale="es-ES"):
    ctx = await browser.new_context(viewport={"width": 390, "height": 844}, locale=locale)
    page = await ctx.new_page()
    page.on("pageerror", lambda e: print("PAGEERROR:", e))
    await page.goto(f"{BASE}/auth/login", wait_until="domcontentloaded")
    await page.locator('input[type=email]').fill(f"rls-msg-{n}@example.com")
    await page.locator('input[type=password]').fill("Rls-test-pass-91")
    await page.locator('button[type=submit]').click()
    await expect(page).to_have_url(f"{BASE}/app", timeout=30_000)
    return ctx, page
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(headless=True)
        page = None
        try:
            ctx, page = await login(b, "b")
            await page.goto(f"{BASE}/app/secret-santa/{gid}")
            await expect(page.get_by_role("heading", name="Mensajes anónimos")).to_be_visible()
            await page.get_by_label("Tu mensaje").fill("<b>hola</b>")
            await page.get_by_role("button", name="Enviar a revisión").evaluate("b=>b.click()")
            await expect(page.get_by_text("No se permiten etiquetas ni código.")).to_be_visible(); print("1 markup blocked")
            await page.get_by_label("Tu mensaje").fill("¡Feliz Navidad! Pista: me encanta el chocolate.")
            await page.get_by_role("button", name="Enviar a revisión").evaluate("b=>b.click()")
            await expect(page.get_by_text("Enviado. Llegará cuando un moderador lo apruebe.")).to_be_visible()
            await expect(page.get_by_text("En revisión")).to_be_visible(); print("2 sent, pending")
            await page.get_by_role("heading", name="Mensajes anónimos").locator("xpath=..").screenshot(path=str(SH / "1_sender_es.png"))
            await ctx.close()
            ctx, page = await login(b, "a")
            await page.goto(f"{BASE}/app/secret-santa")
            await expect(page.get_by_role("heading", name="Secret Santa").or_(page.get_by_role("heading", name="Amigo Secreto")).first).to_be_visible()
            await expect(page.get_by_role("heading", name="Moderación de Amigo Secreto")).to_have_count(0); print("3 organizer sees no queue")
            await ctx.close()
            ctx, page = await login(b, "m")
            await page.goto(f"{BASE}/app/secret-santa")
            await expect(page.get_by_role("heading", name="Moderación de Amigo Secreto")).to_be_visible()
            await expect(page.get_by_text("¡Feliz Navidad! Pista: me encanta el chocolate.").first).to_be_visible()
            await page.get_by_role("heading", name="Moderación de Amigo Secreto").locator("xpath=..").screenshot(path=str(SH / "2_moderator_queue.png"))
            await page.get_by_role("button", name="Aprobar").first.evaluate("b=>b.click()")
            await expect(page.get_by_text("Hecho.")).to_be_visible()
            await expect(page.get_by_text("No hay mensajes por revisar.")).to_be_visible(); print("4 moderator approved")
            await ctx.close()
            ctx, page = await login(b, st["receiver"], "en-US")
            await page.goto(f"{BASE}/app/secret-santa/{gid}")
            await expect(page.get_by_role("heading", name="Mensajes anónimos")).to_be_visible()
            await page.locator('button[lang=en]').first.evaluate("b=>b.click()")
            await expect(page.get_by_role("heading", name="Anonymous messages")).to_be_visible()
            await expect(page.get_by_text("¡Feliz Navidad! Pista: me encanta el chocolate.")).to_be_visible(); print("5 receiver sees approved (EN UI)")
            await page.get_by_role("heading", name="Anonymous messages").locator("xpath=..").screenshot(path=str(SH / "3_receiver_en.png"))
            await page.get_by_role("button", name="Report").evaluate("b=>b.click()")
            await expect(page.get_by_text("No approved messages yet.")).to_be_visible(); print("6 report hides it")
            await ctx.close()
        except Exception:
            if page:
                print("FAILED at", page.url); print(await page.locator("body").aria_snapshot()); await page.screenshot(path=str(SH / "failure.png"))
            raise
        await b.close()
asyncio.run(main())
