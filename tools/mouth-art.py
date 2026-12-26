#!/usr/bin/env python3
"""Gera assets/peixes/<especie>_mouth.png: o desenho de nado com a boca aberta da arte `strike`.

O corpo fica idêntico ao do nado, pixel a pixel; só a cabeça, da guelra para a frente, vem da arte `strike`.
Assim o bote, a sacudida e o salto abrem a boca sem trocar o corpo do peixe (ver src/fish-view.js).

Uso: python3 tools/mouth-art.py [especie ...]      (precisa de pillow e numpy)

Peixe novo: medir a borda de trás da guelra nas duas artes, em fração da largura da imagem.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ART = Path(__file__).resolve().parent.parent / 'assets' / 'peixes'
# borda de trás da guelra (x / largura): [nado, strike]
GILL = {
    'xareu': (0.762, 0.714),
    'robalo_flecha': (0.745, 0.721),
    'sororoca': (0.809, 0.798),
    'olho_de_boi': (0.777, 0.738),
}
FEATHER = 0.03  # largura da emenda, em fração do comprimento


def outline(alpha, x):
    """Topo e base do corpo em volta da coluna x."""
    ys = np.nonzero(np.median(alpha[:, x - 2:x + 3], axis=1) > 128)[0]
    return ys[0], ys[-1]


def build(sp):
    swim = Image.open(ART / f'{sp}.png').convert('RGBA')
    strike = Image.open(ART / f'{sp}_strike.png').convert('RGBA')
    w, h = swim.size
    gx, sx = round(GILL[sp][0] * w), round(GILL[sp][1] * strike.width)
    t0, b0 = outline(np.asarray(swim)[..., 3], gx)
    t1, b1 = outline(np.asarray(strike)[..., 3], sx)
    ky = (b0 - t0) / (b1 - t1)                       # a altura do corpo coincide na emenda
    nose = strike.getchannel('A').point(lambda v: 255 * (v > 128)).getbbox()[2]
    kx = min(ky, (w - 2 - gx) / (nose - sx))         # a boca não passa da borda da imagem
    head = strike.convert('RGBa').transform(
        (w, h), Image.AFFINE, (1 / kx, 0, sx - gx / kx, 0, 1 / ky, t1 - t0 / ky), Image.BICUBIC)
    a = np.asarray(swim.convert('RGBa'), dtype=np.float32)
    b = np.asarray(head, dtype=np.float32)
    f = FEATHER * w
    m = np.clip((np.arange(w) - (gx - f / 2)) / f, 0, 1)
    m = (m * m * (3 - 2 * m))[None, :, None]
    out = Image.fromarray(np.uint8(np.round(a * (1 - m) + b * m)), 'RGBa').convert('RGBA')
    out.save(ART / f'{sp}_mouth.png')
    print(f'{sp}: escala {kx:.2f} x {ky:.2f}')


for name in sys.argv[1:] or GILL:
    build(name)
