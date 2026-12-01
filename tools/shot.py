"""Screenshot halaman dengan Chrome headless (Playwright). Pemakaian: python3 tools/shot.py URL out_prefix [hash...]"""
import sys, asyncio
from playwright.async_api import async_playwright

async def main(url, prefix, hashes, sizes):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        for (w, h) in sizes:
            pg = await b.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
            logs = []
            pg.on("console", lambda m: logs.append(f"{m.type}: {m.text}"))
            pg.on("pageerror", lambda e: logs.append(f"PAGEERROR: {e}"))
            for hs in hashes:
                await pg.goto(f"{url}#{hs}")
                await pg.wait_for_function("document.getElementById('splash').classList.contains('gone') || document.getElementById('splash').classList.contains('err')", timeout=20000)
                await pg.add_style_tag(content=".shell{block-size:auto!important}.main{overflow:visible!important}")
                await pg.wait_for_timeout(900)
                await pg.screenshot(path=f"{prefix}_{hs}_{w}.png", full_page=True)
            print(f"[{w}x{h}]", "\n".join(logs) or "no console output")
            await pg.close()
        await b.close()

url, prefix = sys.argv[1], sys.argv[2]
hashes = sys.argv[3:] or ["pasar"]
import os
sizes = [tuple(map(int, s.split('x'))) for s in os.environ.get('SIZES', '1440x900').split(',')]
asyncio.run(main(url, prefix, hashes, sizes))
