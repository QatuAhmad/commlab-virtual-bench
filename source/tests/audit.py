import asyncio, sys, re
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw, ImageFont
EX=sys.argv[1:]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1500,'height':1000})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/work/site/index.html'); await pg.wait_for_timeout(500)
        for h in EX:
            await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(300)
            n = await pg.evaluate("document.querySelectorAll('.steps button').length")
            tiles=[]; log=[]
            for i in range(n):
                await pg.click(f'.steps button[data-i="{i}"]'); await pg.wait_for_timeout(60)
                await pg.click('#gSet'); await pg.click('#gWire'); await pg.click('#gChk'); await pg.wait_for_timeout(350)
                async def grab(lbl):
                    el=await pg.query_selector('.cfig'); fn=f'audit/{h}_{len(tiles)}.png'; await el.screenshot(path=fn)
                    chk=(await pg.inner_text('#chk')).split('\n')[0]
                    ex=(await pg.inner_text('#gExp2')).replace('\n',' | ')[:300]
                    rd=(await pg.inner_text('#cRead')).replace('\n',' ')[:300]
                    tiles.append((fn,lbl)); log.append(f"[{len(tiles)-1}] {lbl}\n   CHECK: {chk}\n   READ: {rd}\n   EXP: {ex}")
                title=(await pg.inner_text(f'.steps button[data-i="{i}"]')).replace('\n',' ')
                await grab(f's{i+1} {title}')
                nv = await pg.evaluate("document.querySelectorAll('.chip').length")
                for v in range(nv):
                    await pg.click(f'.chip[data-v="{v}"]'); await pg.wait_for_timeout(330)
                    lab=(await pg.inner_text(f'.chip[data-v="{v}"]'))
                    await grab(f's{i+1} · {lab}')
            open(f'audit/{h}.txt','w').write('\n'.join(log))
            # contact sheets of 12
            for k in range(0,len(tiles),12):
                part=tiles[k:k+12]; W,H=520,300; cols=3; rows=(len(part)+cols-1)//cols
                sheet=Image.new('RGB',(W*cols,(H+22)*rows),'white'); d=ImageDraw.Draw(sheet)
                for j,(fn,lbl) in enumerate(part):
                    im=Image.open(fn); im.thumbnail((W,H)); x=(j%cols)*W; y=(j//cols)*(H+22)
                    d.text((x+4,y+4),f'[{k+j}] '+lbl[:70],fill='black'); sheet.paste(im,(x,y+20))
                sheet.save(f'audit/{h}_sheet{k//12}.png')
            print(h, len(tiles), 'tiles')
        print('ERRS', errs[:5]); await b.close()
asyncio.run(main())
