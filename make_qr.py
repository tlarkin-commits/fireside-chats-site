"""Build the Fireside Chats signup QR (PNG print, PNG web, SVG, flyer card). Run with .venv-qr/bin/python."""
import segno
from PIL import Image, ImageDraw, ImageFont
URL = "https://tlarkin-commits.github.io/fireside-chats-site/#join"
q = segno.make(URL, error='q')
kw = dict(dark='#16110f', light='#fff8ee', finder_dark='#d9531e', alignment_dark='#d9531e', border=4)
q.save('docs/qr/fireside-join-qr.svg', scale=10, **kw)
q.save('docs/qr/fireside-join-qr.png', scale=48, **kw)       # print (~2000px)
q.save('docs/qr/fireside-join-qr-web.png', scale=12, **kw)
qr = Image.open('docs/qr/fireside-join-qr.png').convert('RGB')
W, H = qr.width + 400, qr.height + 900
card = Image.new('RGB', (W, H), '#16110f'); d = ImageDraw.Draw(card)
F = lambda n, s: ImageFont.truetype(f'/usr/share/fonts/truetype/dejavu/{n}', s)
d.rounded_rectangle((150, 330, W - 150, 330 + qr.height + 100), radius=60, fill='#fff8ee')
card.paste(qr, (200, 380))
for t, f, y, c in [('FIRESIDE CHATS', F('DejaVuSans-Bold.ttf', 150), 120, '#f0a640'),
                   ('Scan to join the list', F('DejaVuSans.ttf', 80), H - 400, '#fff8ee'),
                   ('Show dates, straight to your inbox', F('DejaVuSans.ttf', 56), H - 280, '#c9b8a8')]:
    d.text(((W - d.textlength(t, font=f)) / 2, y), t, font=f, fill=c)
card.save('docs/qr/fireside-join-qr-card.png', dpi=(300, 300))
print('version', q.version, qr.size, card.size)
