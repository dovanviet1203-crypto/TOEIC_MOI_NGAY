# Ghép các GIF động của Mun thành tấm lưới cho trang chủ và linh vật: python khung-hinh/mun.py <thư mục chứa GIF> [tên đoạn...]  ->  public/canh/mun-*.webp, khung.json
import io, json, math, os, sys, zlib
import numpy as np
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); RA = os.path.join(D, "../public/canh"); E = 160  # E: bề ngang hai tai trên tấm lưới, để mọi đoạn cùng cỡ mèo
# đoạn: tệp, bề ngang hai tai trong GIF, các khung lấy, mặt đất (y), điểm chân (x), số cột
DOAN = {"chay": ("MeoChay_V2", 249, range(0, 36, 2), 597, 520, 6), "nhay": ("MeoNhay_Phim", 164, range(7, 43), 593, None, 6), "ngoi": ("MeoNgoi_Mem", 352, range(0, 100, 2), 810, 490, 8), "vui": ("MeoVui_V2", 287, range(0, 60, 2), 879, 480, 6),
        "len": ("MeoChoiLen_Phim", 233, range(0, 64, 2), 572, 500, 5), "chi": ("MeoChiChan", 325, range(0, 72, 2), 756, 480, 6), "ngu": ("MeoNgu", 366, range(0, 150, 4), 545, 540, 6), "xoay": ("MeoXoay360_V5", 325, range(0, 144, 4), 822, 440, 6)}
U = 76  # chỗ đeo đồ và mắt tính theo đơn vị này: bề ngang hai tai = 76
class Khung(list):  # giữ khung ở dạng nén, chỉ mở ra từng khung một: đỡ tốn vài trăm MB
    def them(s, a, ms): s.append((a.size, zlib.compress(a.tobytes(), 1), ms))
    def __iter__(s): return ((Image.frombytes("RGBA", c, zlib.decompress(b)), ms) for c, b, ms in list.__iter__(s))
def manh(m, it):  # các mảng liền nhau của mặt nạ, xét trên lưới thưa 1/3 cho nhanh; trả về [số ô, x0, y0, x1, y1]
    m = m[::3, ::3]; h, w = m.shape; thay = np.zeros_like(m); ra = []
    for y, x in zip(*np.nonzero(m)):
        if thay[y, x]: continue
        q = [(y, x)]; thay[y, x] = True; o = []
        while q:
            a, b = q.pop(); o.append((a, b))
            for c, d in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                if 0 <= c < h and 0 <= d < w and m[c, d] and not thay[c, d]: thay[c, d] = True; q.append((c, d))
        if len(o) >= it: o = np.array(o) * 3; ra.append([len(o), o[:, 1].min(), o[:, 0].min(), o[:, 1].max() + 3, o[:, 0].max() + 3])
    return sorted(ra, reverse=True)
def do_mat(f, t, i, tai):  # mắt trái rồi mắt phải trên hình: [x, y, nửa rộng, nửa cao], px của GIF. Khung nhắm mắt thì trả về rỗng
    a = np.asarray(f).astype(np.int16); m = (a[..., 3] > 0) & (a[..., :3].min(2) > 238)
    ds = [q for q in manh(m, 12) if q[4] - q[2] > tai * .12][:2]; return sorted([[(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2] for _, x0, y0, x1, y1 in ds])
def do_dau(f, t, tai):  # tâm đầu theo bóng lông, dùng cho lúc xoay lưng và lúc ngủ
    a = np.asarray(f).astype(np.int16); m = (a[..., 3] > 0) & (a[..., :3].max(2) < 72); y0 = np.nonzero(m.sum(1) > 6)[0][0]; v = m[int(y0 + tai * .42):int(y0 + tai * .95)]; h = np.array([np.nonzero(q)[0][[0, -1]].mean() for q in v if q.sum() > 40]); return float(np.median(h)), y0 + tai * .72
def neo(F, t, tai):  # mỗi khung: tâm đầu, dáng (âm là quay trái), độ nghiêng thêm;, hai mắt, các khung nhắm mắt
    n = len(F); mat = [do_mat(f, t, i, tai) for i, (f, _) in enumerate(F)]
    if t == "xoay":
        o = []
        for i, (f, _) in enumerate(F):
            g = i * 360 / n; g = g if g <= 180 else g - 360; k = abs(g); d = "f" if k < 16 else "q" if k < 62 else "s" if k < 104 else "a" if k < 150 else "b"; x, y = do_dau(f, t, tai); o.append([x, y, ("-" if g < 0 and d not in "fb" else "") + d, 0])
        return o, mat, []
    if t == "ngu":  # nhắm mắt suốt: theo chóp tai
        tip = []
        for f, _ in F: a = np.asarray(f)[..., 3] > 0; x0 = tip[0][0] if tip else np.nonzero(a[np.nonzero(a.any(1))[0][0] + 4])[0].mean(); a = a[:, int(x0) - 40:int(x0) + 40]; y = np.nonzero(a.any(1))[0][0]; tip.append((np.nonzero(a[y + 4])[0].mean() + int(x0) - 40, y))
        tip = np.array(tip, float); d = tip - tip[0]; return [[736 + x, 362 + y, "n", 0] for x, y in d], [[[670 + x, 350 + y, 48, 44], [802 + x, 362 + y, 44, 40]] for x, y in d], list(range(n))
    co = [i for i in range(n) if len(mat[i]) == 2 and min(q[3] for q in mat[i]) > tai * .1]
    P = np.array([[(mat[i][0][0] + mat[i][1][0]) / 2, (mat[i][0][1] + mat[i][1][1]) / 2, math.degrees(math.atan2(mat[i][1][1] - mat[i][0][1], mat[i][1][0] - mat[i][0][0]))] for i in co]); P = np.array([np.interp(range(n), co, P[:, j]) for j in range(3)]).T
    if t == "vui":  # lúc nhắm mắt cười thì đo theo chóp hai tai
        tai1 = []
        for f, _ in F: a = np.asarray(f)[..., 3] > 0; y = np.nonzero(a.sum(1) > 3)[0][0]; tai1.append((np.nonzero(a[y:y + int(tai * .22)].any(0))[0][[0, -1]].mean(), y))
        tai1 = np.array(tai1, float); lech = np.median(P[co, :2] - tai1[co], 0)
        for i in set(range(n)) - set(co): P[i] = [*(tai1[i] + lech), 0]
    nham = [i for i in range(n) if i not in co]; Q = np.array([[[a - P[i][0], b - P[i][1], c, e] for a, b, c, e in mat[i]] for i in co]); Q = np.array([[[np.interp(i, co, Q[:, j, v]) for v in range(4)] for j in range(2)] for i in range(n)])
    for i in nham: mat[i] = [[a + P[i][0], b + P[i][1], c, e] for a, b, c, e in Q[i]]  # khung nhắm mắt vẫn cần chỗ đeo kính
    dang = {"ngoi": "c", "chi": "c", "len": "r", "chay": "r", "nhay": "r", "vui": "f"}[t]; g0 = {"c": -7, "r": -9, "f": 0}[dang]; return [[x, y, dang, g - g0] for x, y, g in P], mat, nham
def lam(thu, t):
    ten, tai, ds, dat, cx, cot = DOAN[t]; im = Image.open(os.path.join(thu, ten + ".gif")); F = Khung(); k = E / tai
    for i in ds: im.seek(i); F.them(im.convert("RGBA"), im.info["duration"])
    N = []
    for f, _ in F:
        a = np.asarray(f)[..., 3] > 0; y, x = np.nonzero(a); N.append((x.mean() if cx is None else cx, y.max() + 1 if cx is None else dat, x.min(), y.min(), x.max() + 1, y.max() + 1))
    N = np.array(N, float); tr, tn = max(N[:, 0] - N[:, 2]), max(N[:, 1] - N[:, 3]); ph, du = max(N[:, 4] - N[:, 0]), max(0, max(N[:, 5] - N[:, 1]))
    w, h = math.ceil((tr + ph) * k) + 4, math.ceil((tn + du) * k) + 4; tam = Image.new("RGBA", (cot * w, math.ceil(len(F) / cot) * h)); m = {"n": len(F), "cot": cot, "w": w, "h": h, "e": E, "x": round(tr * k + 2, 1), "y": round(tn * k + 2, 1), "ms": round(np.diff(list(ds)).mean() * F[0][2])}
    if t != "len":
        ne, ma, m["nham"] = neo(F, t, tai); q = U / tai; px = lambda i, x: round(float((x - N[i][0] + tr) * q + 2 * U / E), 1); py = lambda i, y: round(float((y - N[i][1] + tn) * q + 2 * U / E), 1)
        m["neo"] = [[px(i, x), py(i, y), d, round(float(g), 1)] for i, (x, y, d, g) in enumerate(ne)]; m["mat"] = [[[px(i, x), py(i, y), round(float(a * q), 1), round(float(b * q), 1)] for x, y, a, b in v] for i, v in enumerate(ma)]
    for i, (f, _) in enumerate(F):
        # nhân sẵn độ trong rồi thu nhỏ, viền mịn và không bị quầng
        x0, y0, gx, gy = N[i][0] - tr, N[i][1] - tn, i % cot * w, i // cot * h; b = f.transform((w * 2, h * 2), Image.AFFINE, (1 / k / 2, 0, x0 - 2 / k, 0, 1 / k / 2, y0 - 2 / k), Image.NEAREST).convert("RGBa").resize((w, h), Image.BOX).convert("RGBA"); tam.paste(b, (gx, gy))
    if t == "nhay": x = N[:, 0]; m["di"] = [round(float(v), 3) for v in (x - x[0]) / (x[-1] - x[0])]; r = dat - N[:, 1]; m["len"] = [round(float(max(0, v)), 3) for v in r / r.max()]
    if t == "vui": a = tam.crop((0, 0, w, h)); a = a.crop(a.getbbox()); a.resize((round(a.width * 220 / a.height), 220), Image.LANCZOS).save(os.path.join(RA, "meo-nho.webp"), quality=88)  # hình đứng yên dùng làm ảnh đại diện
    if t == "ngoi": nho = [tam.crop((i % cot * w, i // cot * h, i % cot * w + w, i // cot * h + h)).resize((140, round(140 * h / w)), Image.LANCZOS) for i in range(0, len(F), 2)]; nho[0].save(os.path.join(RA, "mun-nho.webp"), save_all=True, append_images=nho[1:], duration=160, loop=0, quality=78, method=4)  # Mun nhỏ trên bản đồ
    p = os.path.join(RA, f"mun-{t}.webp"); n = len(F); F.clear(); im.close(); r = io.BytesIO(); tam.save(r, "WEBP", quality=82, method=4, alpha_quality=90); open(p, "wb").write(r.getvalue()); print(t, n, "khung", (w, h), tam.size, os.path.getsize(p) // 1024, "KB", flush=True); return m
if __name__ == "__main__":
    thu, ds = sys.argv[1], sys.argv[2:] or list(DOAN); r = {t: lam(thu, t) for t in ds}; f = os.path.join(RA, "khung.json"); d = json.load(open(f, encoding="utf-8")); d.setdefault("mun", {}).update(r); json.dump(d, open(f, "w", encoding="utf-8"), separators=(",", ":")); print("xong")
