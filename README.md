<div align="center">

<img src="docs/social.png" alt="CommLab Virtual Bench" width="100%">

# CommLab Virtual Bench

**The ENEE4113 Communication Lab of Birzeit University, wired up in your browser.**
Patch the Leybold kits exactly like in the lab, then open CASSY Lab and see the waveform and spectrum you should get — before you walk into the session.

<a href="https://qatuahmad.github.io/commlab-virtual-bench/"><img alt="Open the bench" src="https://img.shields.io/badge/%E2%96%B6%20Open%20the%20bench-e0115f?style=for-the-badge"></a>
<a href="../../issues/new/choose"><img alt="Report a problem" src="https://img.shields.io/badge/Report%20a%20problem-ffffff?style=for-the-badge&logoColor=black"></a>

![11 experiments](https://img.shields.io/badge/experiments-11-e0115f) ![108 questions answered](https://img.shields.io/badge/manual%20questions%20answered-108-0b1f4b) ![353 screens verified](https://img.shields.io/badge/screens%20verified-353-1e9e5a) ![runs offline](https://img.shields.io/badge/runs-in%20your%20browser%2C%20offline-555) ![MIT](https://img.shields.io/badge/code-MIT-blue)

**Designed & built by Ahmad Qatu** · supervised by **Dr. Ashraf Al-Rimawi** and **Dr. Rawan Sobh**
<sub>in collaboration with Mahmoud Ghanem</sub>

</div>

---

## What it does

| | |
|---|---|
| 🔌 **Real wiring** | Drag wires between the drawn Leybold panels: stacked plugs on one socket, short jumpers, power rails (+15 V / 0 V / −15 V) and **earth** — nothing works without them, exactly like the lab. |
| 🖥️ **CASSY Lab 2 on screen** | Standard, FFT, XY and meter views; continuous measurement with Start/Stop (F9) and trigger; markers (text, vertical/horizontal line, measure difference), zoom, display coordinates, undo/redo, per-channel shift and scale, value table, Alt-key shortcuts — the same menu as the real program. |
| 🎛️ **Kits that behave** | Function generator with FUNCTION / MODE / attenuator, CARRIER switch, φ knob, PLL lock LEDs, PCM bit LEDs, loop filters, clocks, keying modes — every control has a real effect. |
| 📒 **Lab sheets** | Every requirement and question of the manual, in order, with a *Set up* button and a full answer. **21 tables fill themselves** from live measurements next to the theory, with charts, *copy table* and *print / save as PDF*. |
| 🔬 **Live probe** | Hover any socket on any panel to see the actual signal there — trace the signal through the circuit, not only at the CASSY inputs. |
| ✅ **Checked against theory** | 353 screens audited, 39 theory checks, 33 of them within 0.5 % — see the *Accuracy* page. |

<p align="center"><img src="docs/bench.png" width="100%" alt="The bench: CF transmitter wired for AM, CASSY Lab 2 below"></p>

## The experiments

| # | Experiment | Link (add after the site address) |
|---|---|---|
| 1 | Normal amplitude modulation & demodulation | `#exp-1` |
| 2 | DSB-SC and SSB modulation | `#exp-2` |
| 3 | Noise in normal AM and DSB (SNR, figure of merit) | `#exp-3` |
| 4 | Frequency modulation (k<sub>f</sub>, Bessel lines, carrier nulls, PLL demodulation) | `#exp-4` |
| 5 | Phase modulation | `#exp-5` |
| 6 | Pulse amplitude modulation, sampling, aliasing, TDM | `#exp-6` |
| 7 | PCM — quantizers, compander, encoding | `#exp-7` |
| 8 | PCM part 2 — TDM, quantization noise, DPCM | `#exp-8` |
| 9 | Delta modulation (LDM / DCDM, slope overload, dynamic range) | `#exp-9` |
| 10 | ASK | `#exp-10` |
| 11 | FSK and PSK | `#exp-11` |
| — | Free wiring (all kits, no guide) | `#free` |

> **▶ Live site:** https://qatuahmad.github.io/commlab-virtual-bench/

## How to use it (2 minutes)

1. **Open an experiment** and pick a step on the left.
2. **Set kit** sets the generator, knobs and CASSY exactly as the manual asks. Then wire it yourself (practice!) or press **Wire it for me**.
3. **Check my setup** tells you what is still missing — power rails, earth, a wire in the wrong socket.
4. Read the **CASSY** window below. Right-click the diagram for markers, zoom and measurements; **Ctrl+Z** undoes anything.
5. Switch to **Lab sheet** for the answers and the tables, measured live.

> Works on laptops, tablets and phones. The whole simulation runs in your browser. Before the bench opens you type your email once (no password); only the site author can see the list of emails.
> **Offline:** download this repository (Code → Download ZIP) and open `index.html`.

<table><tr>
<td width="50%"><img src="docs/cassy.png" alt="CASSY Lab 2 window"></td>
<td width="50%"><img src="docs/sheet.png" alt="Lab sheet with a table measured on the bench"></td>
</tr><tr><td align="center"><sub>CASSY Lab 2 — true-sampling look, markers, measure difference</sub></td><td align="center"><sub>Lab sheet — the k<sub>f</sub> table measured on the bench: 200.0 Hz/V</sub></td></tr></table>

## Found something wrong? Have an idea?

- 🐞 **[Report a problem](../../issues/new?template=bug.yml)** — a wrong value, a step that does not match the manual, something that does not work.
- 💡 **[Suggest an idea](../../issues/new?template=idea.yml)**
- 💬 **[Ask a question](../../discussions)**

Your lab readings are welcome too: if the real kit gives something different from the bench, open an issue with your CASSY screenshot — that is how the models get better.

## For developers

```
index.html            the whole site (built — open it directly)
kits/                 photos of the real kits
docs/                 screenshots and the share preview
source/src/           the code: dsp.js (FFT, filters) · modules.js (kit models) · exps.js (experiments)
                      sheet.js (lab sheets) · verify.js (accuracy data) · ui.js (bench, CASSY, wiring) · shell.html
source/build.py       builds index.html from source/src   →   python source/build.py
source/tests/         Playwright checks: every step and variant, every sheet table, every control
```

The simulator runs at 400 kHz with a real signal per socket; nets are joined with union-find, every panel must be powered and every CASSY input earthed. Spectra use a flat-top window so line heights read true.

## Credits

**Designed & built by Ahmad Qatu** — ENEE4113 Communication Laboratory, Electrical & Computer Engineering, Birzeit University.
Under the supervision of **Dr. Ashraf Al-Rimawi** and **Dr. Rawan Sobh**, in collaboration with **Mahmoud Ghanem**.

Leybold® and CASSY® are trademarks of LD DIDACTIC GmbH; the panels are redrawn here for study only. This is not an official university or LD DIDACTIC product. The values of the simulated kits are models chosen to behave like the real ones — your lab readings may differ a little.

Code: [MIT](LICENSE) · Text and lab sheets: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

<div align="center"><sub>اللَّهُمَّ لا سَهْلَ إلا ما جَعَلْتَهُ سَهْلاً، وأنتَ تَجْعَلُ الحَزْنَ إذا شِئْتَ سَهْلاً</sub></div>
