import asyncio, sys, time
from playwright.async_api import async_playwright
EX=sys.argv[1:] or [f'exp-{i}' for i in range(1,12)]
async def main():
  async with async_playwright() as p:
    br=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=await br.new_page(viewport={'width':1500,'height':1000})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    for e in EX:
      await pg.goto('file:///home/claude/work/site/index.html#'+e); await pg.wait_for_timeout(700)
      await pg.click('.vtabs button[data-view="sheet"]'); await pg.wait_for_timeout(200)
      n=await pg.evaluate("document.querySelectorAll('.smeas').length"); print('==',e,'tables',n,'items',await pg.evaluate("document.querySelectorAll('.sq').length"),flush=True)
      for k in range(n):
        t0=time.time()
        idx=await pg.evaluate(f"document.querySelectorAll('.smeas')[{k}].dataset.i")
        await pg.click(f'.smeas[data-i="{idx}"]')
        await pg.wait_for_function(f"!document.querySelector('.smeas[data-i=\"{idx}\"]') || document.querySelector('.smeas[data-i=\"{idx}\"]').textContent.includes('again')", timeout=240000)
        txt=await pg.evaluate(f"(()=>{{const q=document.querySelector('.sq[data-i=\"{idx}\"]');return [...q.querySelectorAll('.stab tr')].map(r=>[...r.cells].map(c=>c.innerText.trim()).join(' | ')).join('\\n')+'\\nFIT: '+((q.querySelector('.sfit')||{{}}).innerText||'')}})()")
        print(f'-- table {idx} ({time.time()-t0:.1f}s)\n'+txt,flush=True)
      # click all set-up buttons
      gos=await pg.evaluate("document.querySelectorAll('.sgo').length")
      for k in range(gos):
        await pg.evaluate(f"document.querySelectorAll('.sgo')[{k}].click()"); await pg.wait_for_timeout(120)
      print('setups clicked',gos,'errors',errs,flush=True)
    await br.close()
asyncio.run(main())
