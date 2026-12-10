import asyncio, re
from playwright.async_api import async_playwright
EXPS=['exp-1','exp-2','exp-3','exp-4','exp-5','exp-6','exp-7','exp-8','exp-9','exp-10','exp-11']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1440,'height':1000})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/work/site/index.html'); await pg.wait_for_timeout(600)
        for h in EXPS:
            await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(300)
            n = await pg.evaluate("document.querySelectorAll('.steps button').length")
            for i in range(n):
                await pg.click(f'.steps button[data-i="{i}"]'); await pg.wait_for_timeout(80)
                await pg.click('#gSet'); await pg.click('#gWire'); await pg.click('#gChk'); await pg.wait_for_timeout(250)
                chk=(await pg.inner_text('#chk')).split('\n')
                rd=(await pg.inner_text('#cRead')).replace('\n',' ')
                vss=re.findall(r'Vss ([\d.]+)', rd)
                flag = '' if chk[0].startswith('Setup is correct') else ' !!CHECK '+ ' | '.join(x for x in chk[1:] if x)[:200]
                dead = [v for v in vss if float(v)<0.01]
                print(f"{h} s{i+1} Vss={vss}{' DEAD' if dead else ''}{flag}")
                nv = await pg.evaluate("document.querySelectorAll('.chip').length")
                for v in range(nv):
                    await pg.click(f'.chip[data-v="{v}"]'); await pg.wait_for_timeout(180)
                    rd=(await pg.inner_text('#cRead')).replace('\n',' ')
                    vss=re.findall(r'Vss ([\d.]+)', rd)
                    lab=await pg.inner_text(f'.chip[data-v="{v}"]')
                    if any(float(x)<0.01 for x in vss) or not vss: print(f"   variant '{lab}' Vss={vss} DEAD?")
        print('ERRS', errs[:5])
        await b.close()
asyncio.run(main())
