"""Cuts the Earth textures for the space scenes.  uv run --with pillow python tools/textures/earth.py <world8k.jpg> <world24k.jpg> <clouds.jpg>

World maps: NASA Earth Observatory, "Whole world - land and oceans" (public domain). Clouds: Solar System Scope (CC BY 4.0).
All three come from Wikimedia Commons; CREDITS.md has the links.
"""
import os, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/textures"); os.makedirs(OUT, exist_ok=True)
world, fine, clouds = sys.argv[1:4]
Image.open(world).convert("RGB").resize((4096, 2048), Image.LANCZOS).save(f"{OUT}/earth.webp", quality=82)
LON, LAT = (6, 44), (25, 49)  # must match AEGEAN in src/story/space.ts
im = Image.open(fine); k = im.width / 360
im.crop((int((LON[0] + 180) * k), int((90 - LAT[1]) * k), int((LON[1] + 180) * k), int((90 - LAT[0]) * k))).convert("RGB").resize((2048, 1294), Image.LANCZOS).save(f"{OUT}/aegean.webp", quality=82)
Image.open(clouds).convert("L").save(f"{OUT}/clouds.webp", quality=80)
