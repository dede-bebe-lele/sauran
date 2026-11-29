# Процедуралық суреттер (numpy): бет текстурасы (ACNH стилі — салынған көз/қас/ауыз/ұялшақ),
# қазақ ою-өрнегі «қошқар мүйіз» жолағы, кілем.
import numpy as np, math, bpy, os

def _img(name, arr, path=None):
    h, w, _ = arr.shape
    im = bpy.data.images.new(name, w, h, alpha=True); im.pixels.foreach_set(np.flipud(arr).astype(np.float32).ravel())
    if path: im.filepath_raw = path; im.file_format = 'PNG'; im.save()
    return im

def _srgb2lin(c): c = np.asarray(c, dtype=np.float32); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def hexrgb(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], dtype=np.float32)

def _grid(w, h, ss=3):
    y, x = np.mgrid[0:h * ss, 0:w * ss].astype(np.float32); return (x + 0.5) / (w * ss), (y + 0.5) / (h * ss)
def _down(a, ss): h, w = a.shape[0] // ss, a.shape[1] // ss; return a.reshape(h, ss, w, ss, -1).mean(axis=(1, 3))

def face_texture(skin='#efc09a', iris='#3a2516', path=None, W=1024, H=1024):
    """Бет UV: u=0.5 ± x, v — биіктік. Көздер ~ (0.39/0.61, 0.5)."""
    ss = 2; X, Y = _grid(W, H, ss); col = np.ones((H * ss, W * ss, 4), np.float32); col[..., :3] = hexrgb(skin)
    def ell(cx, cy, rx, ry, rot=0.0):
        c, s = math.cos(rot), math.sin(rot); dx, dy = X - cx, Y - cy; u = (dx * c + dy * s) / rx; v = (-dx * s + dy * c) / ry; return u * u + v * v
    def put(mask, rgb, a=1.0):
        m = np.clip(mask, 0, 1)[..., None] * a; col[..., :3] = col[..., :3] * (1 - m) + hexrgb(rgb) * m
    for sx in (-1, 1):
        cx = 0.5 + sx * 0.112; cy = 0.6
        put(np.exp(-ell(cx + sx * 0.06, cy + 0.085, 0.07, 0.05) * 1.3), '#f49a86', 0.55)  # ұялшақ (жұмсақ)
        put(ell(cx, cy, 0.06, 0.075) < 1, '#1d130e')  # көз ағы жоқ — ACNH: қара сопақ
        put(ell(cx, cy + 0.014, 0.053, 0.063) < 1, iris)  # қоңыр нұр
        put(ell(cx, cy - 0.012, 0.03, 0.036) < 1, '#120b08')
        put(ell(cx - 0.018, cy - 0.03, 0.02, 0.022) < 1, '#ffffff')  # жылтыр
        put(ell(cx + 0.018, cy + 0.024, 0.008, 0.008) < 1, '#ffffff', 0.9)
        # кірпік сызығы (үстіңгі доға)
        d = ell(cx, cy - 0.004, 0.07, 0.083); put((d > 0.85) & (d < 1.08) & (Y < cy - 0.035), '#1d130e')
        # қас — жұмсақ доға
        dB = ell(cx + sx * 0.004, cy - 0.06, 0.05, 0.022, sx * -0.12); put((dB > 0.55) & (dB < 1) & (Y < cy - 0.065), '#2a1d16')
    # ауыз: кішкентай күлкі
    dM = ell(0.5, 0.705, 0.032, 0.02); put((dM > 0.55) & (dM < 1.0) & (Y > 0.708), '#8a3b2c')
    put(ell(0.5, 0.665, 0.012, 0.008) < 1, '#e7a989', 0.7)  # мұрын көлеңкесі
    out = _down(col, ss); out[..., :3] = _srgb2lin(out[..., :3]); return _img('face', out, path)

def ornament_strip(bg='#b8402f', fg='#f2c14e', path=None, W=1024, H=128):
    """Қошқар мүйіз: S-тәрізді қос иірім, жолақ бойы қайталанады."""
    ss = 2; X, Y = _grid(W, H, ss); col = np.ones((H * ss, W * ss, 4), np.float32); col[..., :3] = hexrgb(bg)
    period = 1 / 8; u = (X % period) / period; v = Y
    # иірімдер (поляр координатпен), екі мүйіз — сол және оң
    m = np.zeros_like(X)
    for cx, sgn in ((0.3, 1), (0.7, -1)):
        dx = (u - cx) * (W / 8) / H; dy = (v - 0.5)
        r = np.sqrt(dx * dx + dy * dy); th = np.arctan2(dy, dx * sgn)
        spiral = np.abs(((r * 26 - th / (2 * math.pi) * 1.0) % 1.0) - 0.5) < 0.17
        m += (spiral & (r < 0.33) & (r > 0.04)).astype(np.float32)
    stem = (np.abs(v - 0.5) < 0.05) & ((u < 0.12) | (u > 0.88))
    m = np.clip(m + stem, 0, 1)
    border = (v < 0.1) | (v > 0.9)
    col[..., :3] = np.where(((m > 0) | border)[..., None], hexrgb(fg), col[..., :3])
    out = _down(col, ss); out[..., :3] = _srgb2lin(out[..., :3]); return _img('ornament', out, path)

def rug_texture(path=None, W=1024, H=640, a='#a8322a', b='#f2c14e', c='#1f4f8a', d='#f6ead2'):
    """Текемет/кілем: жиегінде ою жолағы, ортасында ромбтар мен мүйіз мотиві."""
    ss = 2; X, Y = _grid(W, H, ss); col = np.ones((H * ss, W * ss, 4), np.float32); col[..., :3] = hexrgb(a)
    bx = np.minimum(X, 1 - X) * W / H; by = np.minimum(Y, 1 - Y)
    edge = np.minimum(bx, by)
    col[..., :3] = np.where((edge < 0.08)[..., None], hexrgb(c), col[..., :3])
    col[..., :3] = np.where(((edge > 0.025) & (edge < 0.04))[..., None], hexrgb(b), col[..., :3])
    # орталық ромбтар
    u = (X - 0.5) * W / H; v = Y - 0.5
    for cxx in (-0.45, 0.0, 0.45):
        dd = np.abs(u - cxx) + np.abs(v)
        col[..., :3] = np.where(((dd < 0.24) & (dd > 0.2))[..., None], hexrgb(b), col[..., :3])
        col[..., :3] = np.where((dd < 0.12)[..., None], hexrgb(d), col[..., :3])
        col[..., :3] = np.where((dd < 0.07)[..., None], hexrgb(c), col[..., :3])
    out = _down(col, ss); out[..., :3] = _srgb2lin(out[..., :3]); return _img('rug', out, path)

def reed_texture(path=None, W=512, H=512, seed=3):
    """Қамыс бойра: тік жіңішке қамыстар (әр түсі сәл өзгеше) + көлденең тоқу жолдары."""
    rng = np.random.default_rng(seed); X, Y = _grid(W, H, 1); n = 110
    idx = np.floor(X * n).astype(int); tone = rng.uniform(0.9, 1.04, n)[idx]
    f = (X * n) % 1.0; edge = 1 - 0.18 * (np.abs(f - 0.5) * 2) ** 3
    base = hexrgb('#c9ab76')[None, None, :] * (tone * edge)[..., None]
    band = (np.abs(((Y * 5) % 1.0) - 0.5) < 0.018)
    base = np.where(band[..., None], hexrgb('#7a5a32'), base)
    col = np.ones((H, W, 4), np.float32); col[..., :3] = _srgb2lin(np.clip(base, 0, 1)); return _img('reed', col, path)

def face_dot(skin='#f3dcc4', path=None, W=1024, H=1024):
    """Референс-стиль бет: көз — бөлек 3D жылтыр нүктелер; текстурада тек кішкентай күлкі мен ұялшақ.
    UV: u = 0.5 + x/1.0, v = 0.5 + z/0.8 (бас центрінен, метр); Y (сурет жолы) = 1 - v."""
    ss = 2; X, Y = _grid(W, H, ss); col = np.ones((H * ss, W * ss, 4), np.float32); col[..., :3] = hexrgb(skin)
    def ell(cx, cy, rx, ry): dx, dy = (X - cx) / rx, (Y - cy) / ry; return dx * dx + dy * dy
    def put(mask, rgb, a=1.0):
        m = np.clip(mask, 0, 1)[..., None] * a; col[..., :3] = col[..., :3] * (1 - m) + hexrgb(rgb) * m
    for sx in (-1, 1): put(np.exp(-ell(0.5 + sx * 0.155, 0.6, 0.045, 0.028) * 1.2), '#f2a48e', 0.32)  # ұялшақ
    dM = ell(0.5, 0.645, 0.034, 0.024); put((dM > 0.62) & (dM < 1.0) & (Y > 0.652), '#3b312b')  # күлкі
    out = _down(col, ss); return _img('face3', out, path)  # byte-сурет sRGB ретінде сақталады — сызықтыққа айналдырмаймыз
