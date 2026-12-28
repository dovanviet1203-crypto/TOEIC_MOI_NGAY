# Từ phong.webp làm ra: phòng ban ngày, ban đêm và lớp đồ vật đứng trước mèo. python khung-hinh/phong.py -> public/canh/phong-*.webp, khung.json
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
D = os.path.dirname(os.path.abspath(__file__)); RA = os.path.join(D, "../public/canh"); K, THEM = 1.5, 220
TRUOC = [[(840, 317), (1044, 317), (1045, 702), (839, 702)],  # kệ
         [(1089, 536), (1360, 534), (1405, 560), (1405, 575), (1392, 576), (1395, 731), (1379, 731), (1373, 598), (1143, 598), (1137, 731), (1120, 731), (1125, 596), (1101, 582), (1101, 562), (1089, 551)],  # bàn
         [(1569, 640), (1605, 661), (1680, 660), (1680, 757), (1604, 757), (1561, 735), (1561, 690), (1578, 694), (1546, 675)]]  # thùng
# chỗ đứng: x, y trên ảnh gốc và mèo to mấy lần so với tờ khung hình
DIEM = {"cua": (1228, 51, 1.1), "ke": (946, 319, 1.1), "ban": (1264, 553, 1.15), "ghe": (1476, 608, 1.15), "nap": (1598, 664, 1.2), "tham": (1290, 806, 1.4), "duoi": (1262, 716, .98), "thung": (1612, 742, 1.2), "nup": (1124, 716, 1.1), "saunha": (942, 697, 1.05), "san0": (560, 822, 1.4), "san1": (1560, 822, 1.4), "sand0": (1090, 826, 1.35), "sand1": (1580, 826, 1.35)}

def noi_tuong(a):  # nối thêm tường phía trên để máy quay có chỗ nhìn lên nóc cửa sổ
    x = np.arange(a.shape[1]); m = np.where(x < 820, x, np.abs(1640 - x) % 820); t = a[:THEM, m][::-1].astype(np.float32); d = a[:4].mean((0, 1)) - t[-4:].mean((0, 1)); return np.vstack([np.clip(t + d, 0, 255).astype(np.uint8), a])
def dem(a):
    f = a.astype(np.float32); r, g, b = f[..., 0], f[..., 1], f[..., 2]; H, W = r.shape; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); o = np.zeros((H, W), bool); o[86:371, 1114:1343] = True
    troi, may, cay = o & (b > r + 22) & (b > 150), o & (np.abs(r - b) < 18) & (r > 222), o & (g > r + 18) & (g > b + 8)
    n = f * np.array([.40, .42, .66], np.float32); xa = ((X - 1615) / 330) ** 2 + ((Y - 420) / 300) ** 2; n += f * np.exp(-xa * 1.6)[..., None] * np.array([.62, .46, .2], np.float32)
    k = ((Y - 86) / 285)[..., None]; n = np.where(troi[..., None], np.array([16, 24, 66], np.float32) * (1 - k) + np.array([44, 58, 122], np.float32) * k, n); n = np.where(may[..., None], np.array([60, 70, 124], np.float32), n); n = np.where(cay[..., None], np.array([20, 46, 58], np.float32) + (g[..., None] - 130) * .25, n)
    chao = (Y > 312) & (Y < 402) & (X > 1555) & (r > 170) & (g > 140) & (b < 140); n = np.where(chao[..., None], np.minimum(f * np.array([1.08, 1.08, 1.15], np.float32) + 18, 255), n); im = Image.fromarray(np.clip(n, 0, 255).astype(np.uint8))
    ve = Image.new("RGBA", (W * 2, H)); q = ImageDraw.Draw(ve); q.ellipse((2568, 480 - 0, 2636, 548), fill=(250, 240, 205, 255)); q.ellipse((2588, 470, 2650, 534), fill=(0, 0, 0, 0))
    for x, y, s in [(1150, 112, 2), (1192, 128, 3), (1206, 98, 2), (1250, 106, 3), (1262, 188, 2), (1306, 100, 2), (1145, 250, 2), (1188, 262, 3), (1202, 236, 2), (1255, 246, 2), (1165, 206, 2)]: q.ellipse((x * 2 - s, y * 2 - s, x * 2 + s, y * 2 + s), fill=(235, 238, 255, 230))
    v = ve.crop((2 * 1114, 0, 2 * 1343, 2 * 371 if H * 1 >= 742 else H)).resize((229, 371), Image.LANCZOS); m = Image.fromarray((np.asarray(v)[..., 3] * troi[:371, 1114:1343]).astype(np.uint8)); im.paste(v.convert("RGB"), (1114, 0), m); return np.asarray(im)
def phong_to(a):  # phóng 1,5 lần có kéo nét, làm từng dải cho nhẹ máy
    im = Image.fromarray(a); W, H = im.size; ra = Image.new("RGB", (int(W * K), int(H * K)))
    for y in range(0, H, 160):
        t, d = max(0, y - 8), min(H, y + 168); b = im.crop((0, t, W, d)).resize((int(W * K), int((d - t) * K)), Image.BICUBIC); lo, hi = b.filter(ImageFilter.MinFilter(3)), b.filter(ImageFilter.MaxFilter(3)); s = np.asarray(b, np.float32); s = np.clip(s + (s - np.asarray(b.filter(ImageFilter.GaussianBlur(1.6)), np.float32)) * 1.2, np.asarray(lo, np.float32), np.asarray(hi, np.float32)).astype(np.uint8)
        c = Image.fromarray(s).crop((0, int((y - t) * K), int(W * K), int((min(H, y + 160) - t) * K))); ra.paste(c, (0, int(y * K)))
    return ra
if __name__ == "__main__":
    a = np.asarray(Image.open(os.path.join(D, "phong.webp")).convert("RGB")); H, W = a.shape[0] + THEM, a.shape[1]; m = Image.new("L", (int(W * K) * 2, int(H * K) * 2)); g = ImageDraw.Draw(m)
    for p in TRUOC: g.polygon([(x * K * 2, (y + THEM) * K * 2) for x, y in p], fill=255)
    m = m.resize((int(W * K), int(H * K)), Image.LANCZOS); mau = {}
    for t, b in (("sang", a), ("toi", dem(a))):
        b = noi_tuong(b); mau[t] = "#%02x%02x%02x" % tuple(int(v) for v in b[:20].mean((0, 1))); im = phong_to(b); im.save(os.path.join(RA, f"phong-{t}.webp"), quality=84, method=4); c = im.convert("RGBA"); c.putalpha(m); n = Image.new("RGBA", c.size); n.paste(c, (0, 0), m); n.putalpha(m); n.save(os.path.join(RA, f"phong-{t}-truoc.webp"), quality=84, method=4); print(t, mau[t], [os.path.getsize(os.path.join(RA, f"phong-{t}{x}.webp")) // 1024 for x in ("", "-truoc")], "KB")
    f = os.path.join(RA, "khung.json"); d = json.load(open(f, encoding="utf-8")) if os.path.exists(f) else {}; d["phong"] = {"w": W, "h": H, "them": THEM, "diem": {k: [round(x / W, 4), round((y + THEM) / H, 4), round(40 * s / W, 5)] for k, (x, y, s) in DIEM.items()}}; json.dump(d, open(f, "w", encoding="utf-8"), separators=(",", ":"))
