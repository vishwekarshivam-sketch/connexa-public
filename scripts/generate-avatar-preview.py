#!/usr/bin/env python3

from __future__ import annotations

import json
import math
import random
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageColor, ImageDraw, ImageFilter


def clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def hex_rgba(value: str, alpha: int = 255) -> tuple[int, int, int, int]:
    rgb = ImageColor.getrgb(value)
    return rgb[0], rgb[1], rgb[2], alpha


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def lerp_color(a: tuple[int, int, int], b: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return (
        int(lerp(a[0], b[0], t)),
        int(lerp(a[1], b[1], t)),
        int(lerp(a[2], b[2], t)),
    )


def vertical_gradient(size: int, top: str, mid: str, bottom: str) -> Image.Image:
    img = Image.new("RGBA", (size, size))
    draw = ImageDraw.Draw(img)
    top_rgb = ImageColor.getrgb(top)
    mid_rgb = ImageColor.getrgb(mid)
    bottom_rgb = ImageColor.getrgb(bottom)
    for y in range(size):
      t = y / max(size - 1, 1)
      if t < 0.55:
          c = lerp_color(top_rgb, mid_rgb, t / 0.55)
      else:
          c = lerp_color(mid_rgb, bottom_rgb, (t - 0.55) / 0.45)
      draw.line((0, y, size, y), fill=(*c, 255))
    return img


def radial_glow(size: int, center: tuple[float, float], radius: tuple[float, float], color: str, alpha: int) -> Image.Image:
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = layer.load()
    cx, cy = center
    rx, ry = radius
    r, g, b = ImageColor.getrgb(color)
    for y in range(size):
        for x in range(size):
            dx = (x - cx) / max(rx, 1)
            dy = (y - cy) / max(ry, 1)
            dist = math.sqrt(dx * dx + dy * dy)
            if dist >= 1:
                continue
            falloff = 1 - dist
            px[x, y] = (r, g, b, int(alpha * falloff * falloff))
    return layer.filter(ImageFilter.GaussianBlur(26))


def draw_stars(canvas: Image.Image, seed: int, star_count: int) -> None:
    rnd = random.Random(seed)
    star_layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(star_layer)
    width, height = canvas.size
    for _ in range(star_count):
        x = rnd.uniform(0, width)
        y = rnd.uniform(0, height)
        radius = rnd.uniform(1.0, 3.4)
        alpha = int(rnd.uniform(80, 240))
        color = rnd.choice(["#FFFFFF", "#C7EAFF", "#F9E6A2", "#D8CEFF"])
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=hex_rgba(color, alpha))
    star_layer = star_layer.filter(ImageFilter.GaussianBlur(0.6))
    canvas.alpha_composite(star_layer)


def orbit_ring(size: int, center: tuple[float, float], radius: tuple[float, float], width: int, color_a: str, color_b: str, alpha: int) -> Image.Image:
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    cx, cy = center
    rx, ry = radius
    bbox = (cx - rx, cy - ry, cx + rx, cy + ry)
    for step in range(width, 0, -1):
        t = step / max(width, 1)
        col = lerp_color(ImageColor.getrgb(color_a), ImageColor.getrgb(color_b), 1 - t)
        draw.ellipse(
            (bbox[0] - step * 0.2, bbox[1] - step * 0.08, bbox[2] + step * 0.2, bbox[3] + step * 0.08),
            outline=(*col, int(alpha * t * 0.3)),
            width=1,
        )
    draw.ellipse(bbox, outline=hex_rgba(color_b, alpha), width=max(2, width // 3))
    return layer.filter(ImageFilter.GaussianBlur(4))


def face_gradient(size: int, center: tuple[float, float], radius: tuple[float, float], top: str, mid: str, bottom: str) -> Image.Image:
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = layer.load()
    cx, cy = center
    rx, ry = radius
    top_rgb = ImageColor.getrgb(top)
    mid_rgb = ImageColor.getrgb(mid)
    bottom_rgb = ImageColor.getrgb(bottom)
    for y in range(size):
        for x in range(size):
            dx = (x - cx) / max(rx, 1)
            dy = (y - cy) / max(ry, 1)
            dist = dx * dx + dy * dy
            if dist > 1:
                continue
            yt = clamp((y - (cy - ry)) / max(2 * ry, 1), 0, 1)
            if yt < 0.45:
                col = lerp_color(top_rgb, mid_rgb, yt / 0.45)
            else:
                col = lerp_color(mid_rgb, bottom_rgb, (yt - 0.45) / 0.55)
            shade = 1 - abs(dx) * 0.12
            px[x, y] = (int(col[0] * shade), int(col[1] * shade), int(col[2] * shade), 255)
    return layer


def draw_soft_polygon(layer: Image.Image, points: list[tuple[float, float]], fill: tuple[int, int, int, int], blur: float = 0.0) -> None:
    temp = Image.new("RGBA", layer.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(temp)
    draw.polygon(points, fill=fill)
    if blur > 0:
        temp = temp.filter(ImageFilter.GaussianBlur(blur))
    layer.alpha_composite(temp)


def draw_avatar(config: dict) -> Image.Image:
    size = int(config["output"]["size"])
    palette = config["palette"]
    face = config["face"]
    cosmic = config["cosmic"]
    center_x = size / 2
    center_y = float(face["centerY"])
    face_w = float(face["faceWidth"])
    face_h = float(face["faceHeight"])
    seed = hash(f'{config["version"]}:{config["seed"]}') & 0xFFFFFFFF

    canvas = vertical_gradient(size, palette["spaceTop"], palette["spaceMid"], palette["spaceBottom"])
    canvas.alpha_composite(radial_glow(size, (center_x + 150, 220), (360, 260), palette["nebulaGold"], 140))
    canvas.alpha_composite(radial_glow(size, (center_x - 200, 360), (260, 220), palette["nebulaRose"], 110))
    canvas.alpha_composite(radial_glow(size, (center_x, center_y + 30), (230, 210), palette["haloCore"], 120))
    draw_stars(canvas, seed, int(cosmic["starCount"]))

    ring_back = orbit_ring(
        size,
        (center_x, center_y + 36),
        (float(cosmic["outerRing"]["rx"]), float(cosmic["outerRing"]["ry"])),
        int(cosmic["outerRing"]["stroke"]),
        palette["ringCool"],
        palette["ringWarm"],
        200,
    )
    ring_front = orbit_ring(
        size,
        (center_x, center_y + 44),
        (float(cosmic["innerRing"]["rx"]), float(cosmic["innerRing"]["ry"])),
        int(cosmic["innerRing"]["stroke"]) + 1,
        palette["ringWarm"],
        palette["ringCool"],
        160,
    )
    canvas.alpha_composite(ring_back)

    torso = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    shoulder_y = center_y + face_h + 76
    jacket_bottom = size - 44
    jacket_left = center_x - 228
    jacket_right = center_x + 228

    draw_soft_polygon(
        torso,
        [
            (jacket_left, jacket_bottom),
            (center_x - 194, shoulder_y),
            (center_x - 78, shoulder_y - 28),
            (center_x - 14, size - 84),
            (center_x - 110, jacket_bottom),
        ],
        hex_rgba(palette["jacketBottom"], 255),
    )
    draw_soft_polygon(
        torso,
        [
            (jacket_right, jacket_bottom),
            (center_x + 194, shoulder_y),
            (center_x + 78, shoulder_y - 28),
            (center_x + 14, size - 84),
            (center_x + 110, jacket_bottom),
        ],
        hex_rgba(palette["jacketBottom"], 255),
    )
    draw_soft_polygon(
        torso,
        [
            (center_x - 96, jacket_bottom),
            (center_x - 78, shoulder_y + 16),
            (center_x, shoulder_y - 12),
            (center_x + 78, shoulder_y + 16),
            (center_x + 96, jacket_bottom),
        ],
        hex_rgba(palette["shirtTop"], 255),
    )

    torso_draw = ImageDraw.Draw(torso)
    torso_draw.rectangle((center_x - 5, shoulder_y + 10, center_x + 5, size - 80), fill=hex_rgba("#BDA07A", 235))
    for idx in range(16):
        y = shoulder_y + 26 + idx * 25
        torso_draw.ellipse((center_x - 2, y - 2, center_x + 2, y + 2), fill=hex_rgba("#ECDAB0", 210))

    collar_layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw_soft_polygon(
        collar_layer,
        [(center_x - 112, shoulder_y + 10), (center_x - 18, shoulder_y - 38), (center_x - 40, shoulder_y + 106), (center_x - 138, shoulder_y + 44)],
        hex_rgba(palette["jacketTop"], 255),
    )
    draw_soft_polygon(
        collar_layer,
        [(center_x + 112, shoulder_y + 10), (center_x + 18, shoulder_y - 38), (center_x + 40, shoulder_y + 106), (center_x + 138, shoulder_y + 44)],
        hex_rgba(palette["jacketTop"], 255),
    )
    torso.alpha_composite(collar_layer)

    neck = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    neck_draw = ImageDraw.Draw(neck)
    neck_draw.rounded_rectangle((center_x - 40, center_y + face_h - 16, center_x + 40, shoulder_y + 4), radius=28, fill=hex_rgba(palette["skinBase"], 255))
    neck = neck.filter(ImageFilter.GaussianBlur(0.5))
    torso.alpha_composite(neck)
    canvas.alpha_composite(torso)

    head = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    head.alpha_composite(face_gradient(size, (center_x, center_y), (face_w, face_h), palette["skinLight"], palette["skinBase"], palette["skinShadow"]))
    head_draw = ImageDraw.Draw(head)

    ear_w = 28
    ear_h = 44
    head_draw.ellipse((center_x - face_w - ear_w + 12, center_y - 20, center_x - face_w + 12, center_y + ear_h), fill=hex_rgba(palette["skinBase"], 255))
    head_draw.ellipse((center_x + face_w - 12, center_y - 14, center_x + face_w + ear_w - 12, center_y + ear_h + 6), fill=hex_rgba(palette["skinBase"], 255))

    hair_layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    hair_draw = ImageDraw.Draw(hair_layer)
    hair_points = [
        (center_x - 118, center_y - 28),
        (center_x - 112, center_y - 118),
        (center_x - 52, center_y - 164),
        (center_x + 44, center_y - 156),
        (center_x + 112, center_y - 118),
        (center_x + 116, center_y - 34),
        (center_x + 78, center_y - 28),
        (center_x + 48, center_y - 68),
        (center_x + 10, center_y - 56),
        (center_x - 24, center_y - 74),
        (center_x - 68, center_y - 56),
    ]
    hair_draw.polygon(hair_points, fill=hex_rgba(palette["hairBase"], 255))
    hair_draw.pieslice((center_x - 136, center_y - 154, center_x + 136, center_y + 84), start=180, end=360, fill=hex_rgba(palette["hairShadow"], 255))
    hair_draw.ellipse((center_x - 72, center_y - 154, center_x + 82, center_y - 52), fill=hex_rgba(palette["hairHighlight"], 58))
    hair_layer = hair_layer.filter(ImageFilter.GaussianBlur(0.6))
    head.alpha_composite(hair_layer)

    glasses = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glasses)
    glasses_y = center_y - 10
    left_box = (center_x - 84, glasses_y - 28, center_x - 14, glasses_y + 32)
    right_box = (center_x + 14, glasses_y - 28, center_x + 84, glasses_y + 32)
    gd.rounded_rectangle(left_box, radius=28, outline=hex_rgba(palette["glasses"], 255), width=8)
    gd.rounded_rectangle(right_box, radius=28, outline=hex_rgba(palette["glasses"], 255), width=8)
    gd.line((center_x - 14, glasses_y, center_x + 14, glasses_y), fill=hex_rgba(palette["glasses"], 255), width=6)
    gd.line((center_x - 86, glasses_y - 6, center_x - 114, glasses_y - 16), fill=hex_rgba(palette["glasses"], 220), width=6)
    gd.line((center_x + 86, glasses_y - 6, center_x + 114, glasses_y - 16), fill=hex_rgba(palette["glasses"], 220), width=6)
    gd.ellipse((center_x - 70, glasses_y - 14, center_x - 30, glasses_y + 20), fill=hex_rgba("#FFFFFF", 28))
    gd.ellipse((center_x + 24, glasses_y - 14, center_x + 64, glasses_y + 20), fill=hex_rgba("#FFFFFF", 28))
    head.alpha_composite(glasses)

    features = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    fd = ImageDraw.Draw(features)
    eye_y = center_y - 6
    fd.ellipse((center_x - 55, eye_y - 10, center_x - 23, eye_y + 12), fill=hex_rgba(palette["eye"], 255))
    fd.ellipse((center_x + 23, eye_y - 10, center_x + 55, eye_y + 12), fill=hex_rgba(palette["eye"], 255))
    fd.ellipse((center_x - 42, eye_y - 5, center_x - 34, eye_y + 3), fill=hex_rgba("#FFFFFF", 165))
    fd.ellipse((center_x + 36, eye_y - 5, center_x + 44, eye_y + 3), fill=hex_rgba("#FFFFFF", 165))
    fd.arc((center_x - 74, eye_y - 34, center_x - 10, eye_y + 4), start=190, end=340, fill=hex_rgba(palette["brow"], 240), width=7)
    fd.arc((center_x + 10, eye_y - 34, center_x + 74, eye_y + 4), start=200, end=350, fill=hex_rgba(palette["brow"], 240), width=7)

    nose = [(center_x, center_y + 6), (center_x - 10, center_y + 56), (center_x + 8, center_y + 64)]
    fd.line(nose, fill=hex_rgba("#80553E", 120), width=6)
    fd.arc((center_x - 12, center_y + 42, center_x + 18, center_y + 72), start=10, end=170, fill=hex_rgba("#7A4D3C", 130), width=3)

    mouth_y = center_y + 92
    fd.arc((center_x - 42, mouth_y - 22, center_x + 42, mouth_y + 12), start=12, end=170, fill=hex_rgba(palette["lip"], 235), width=4)

    beard_layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    bd = ImageDraw.Draw(beard_layer)
    bd.polygon(
        [
            (center_x - 48, center_y + 72),
            (center_x - 58, center_y + 116),
            (center_x - 34, center_y + 168),
            (center_x, center_y + 190),
            (center_x + 34, center_y + 168),
            (center_x + 58, center_y + 116),
            (center_x + 48, center_y + 72),
            (center_x + 24, center_y + 86),
            (center_x, center_y + 96),
            (center_x - 24, center_y + 86),
        ],
        fill=hex_rgba(palette["beard"], int(255 * float(face["beard"]["opacity"]))),
    )
    bd.polygon(
        [
            (center_x - 40, center_y + 74),
            (center_x - 20, center_y + 58),
            (center_x, center_y + 56),
            (center_x + 20, center_y + 58),
            (center_x + 40, center_y + 74),
            (center_x + 24, center_y + 88),
            (center_x, center_y + 82),
            (center_x - 24, center_y + 88),
        ],
        fill=hex_rgba(palette["mustache"], 230),
    )
    beard_layer = beard_layer.filter(ImageFilter.GaussianBlur(0.5))
    features.alpha_composite(beard_layer)
    head.alpha_composite(features)

    face_light = radial_glow(size, (center_x - 20, center_y - 18), (90, 76), "#FFFFFF", 36)
    head.alpha_composite(face_light)

    canvas.alpha_composite(head)

    front_mask = Image.new("L", canvas.size, 0)
    front_draw = ImageDraw.Draw(front_mask)
    front_draw.pieslice(
        (
            center_x - float(cosmic["outerRing"]["rx"]) - 12,
            center_y - float(cosmic["outerRing"]["ry"]) + 30,
            center_x + float(cosmic["outerRing"]["rx"]) + 12,
            center_y + float(cosmic["outerRing"]["ry"]) + 82,
        ),
        start=12,
        end=168,
        fill=255,
    )
    ring_front_only = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ring_front_only.alpha_composite(ring_front)
    ring_front_only.putalpha(ImageChops.multiply(ring_front_only.getchannel("A"), front_mask))
    canvas.alpha_composite(ring_front_only)

    accent = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ad = ImageDraw.Draw(accent)
    ad.ellipse((center_x + 182, center_y + 22, center_x + 204, center_y + 44), fill=hex_rgba(palette["planet"], 235))
    ad.ellipse((center_x - 194, center_y + 48, center_x - 180, center_y + 62), fill=hex_rgba(palette["moon"], 210))
    ad.ellipse((center_x + 160, center_y + 170, center_x + 220, center_y + 192), fill=hex_rgba("#9B7A5B", 165))
    ad.ellipse((center_x + 136, center_y + 205, center_x + 184, center_y + 222), fill=hex_rgba("#9B7A5B", 150))
    ad.ellipse((center_x + 164, center_y + 242, center_x + 214, center_y + 274), fill=hex_rgba("#6B93C8", 155))
    accent = accent.filter(ImageFilter.GaussianBlur(0.4))
    canvas.alpha_composite(accent)

    text = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    td = ImageDraw.Draw(text)
    label = config["label"].upper()
    version = config["version"]
    td.text((center_x - len(label) * 8.7, size - 96), label, fill=hex_rgba("#F1E9D7", 208))
    td.text((center_x - len(version) * 4.2, size - 60), version, fill=hex_rgba("#A9C5D6", 180))
    canvas.alpha_composite(text)

    return canvas


def main() -> int:
    if len(sys.argv) != 3:
        print("Usage: ./venv/bin/python scripts/generate-avatar-preview.py <config.json> <output.png>", file=sys.stderr)
        return 1

    config_path = Path(sys.argv[1]).resolve()
    output_path = Path(sys.argv[2]).resolve()
    config = json.loads(config_path.read_text())
    output_path.parent.mkdir(parents=True, exist_ok=True)
    img = draw_avatar(config)
    img.save(output_path, format="PNG")
    print(f"Wrote {output_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
