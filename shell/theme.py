"""Light mode for the Insider.au websites.

The sites are designed in dark navy. This reads their finished stylesheets and writes a matching
light version of every rule that sets a colour, active only when <html data-theme="light">.
It runs on every build, so new styles that arrive from the Claude guides get a light version too.
Colours are changed by what they are used for (text, surface, line, shadow): gold and green buttons
and club colours stay as they are, and gold text becomes a darker gold that reads on white.
"""
import re, colorsys

ON = 'html[data-theme="light"]'
INK, MUTED, GOLDTXT = '#0A1A2F', '#4A5D78', '#805D00'
SURFACE = {'0A1A2F': '#EDF1F6', '10243F': '#FFFFFF', '163052': '#EEF3F9', '24406A': '#C6D2E1', '16304F': '#E3EAF3'}
TEXT = {'F4F6F8': INK, 'FFFFFF': INK, 'A9B8CC': MUTED, 'DCE4EE': '#22344D', 'F5B800': GOLDTXT, '4ADE80': '#15743A', '2FBF71': '#15743A',
        'F87171': '#B42318', 'FACC15': GOLDTXT, '60A5FA': '#1D5FBF', '12804A': '#0F6B3E', '0A1A2F': INK}
TOKEN = re.compile(r'url\((?:"[^"]*"|\'[^\']*\'|[^)]*)\)|#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|var\(--[\w-]+(?=[,)])|(?<![\w-])white(?![\w-])')
TEXTY = ('color', 'fill', 'stroke', '-webkit-text-fill-color', 'text-decoration-color', 'text-decoration', 'caret-color')

def rgb(tok):
    if tok == 'white': return (255, 255, 255, 1.0)
    if tok[0] == '#':
        h = tok[1:]
        if len(h) in (3, 4): h = ''.join(c * 2 for c in h)
        return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + ((int(h[6:8], 16) / 255) if len(h) == 8 else 1.0,)
    n = [x for x in re.split(r'[,\s/]+', tok[tok.index('(') + 1:-1]) if x]
    try: return tuple(int(float(x)) for x in n[:3]) + ((float(n[3].rstrip('%')) / (100 if '%' in n[3] else 1)) if len(n) > 3 else 1.0,)
    except ValueError: return None

def lum(c):
    f = lambda v: v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4
    r, g, b = (f(v / 255) for v in c[:3])
    return .2126 * r + .7152 * g + .0722 * b

def out(c, a):
    c = tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) if isinstance(c, str) else c
    return '#%02X%02X%02X' % c[:3] if a >= .999 else 'rgba(%d,%d,%d,%.3g)' % (*c[:3], a)

def neutral_dark(c):
    return lum(c) < .075 and not (c[0] > 90 and c[1] < 60)

def swap(tok, role, brand):
    if tok.startswith('url('): return tok
    if tok.startswith('var('):
        n = tok[6:]
        if role == 'text':
            if re.search(r'(accent|gold|hay|-sx)$', n) or n == 'gold': return None if brand else 'GOLD'
            if brand and re.search(r'(^|-)fg$', n): return 'FG'
            if re.search(r'-mx$', n): return tok if brand else '#15743A)'
            if re.search(r'(^|-)(bg|ink)$', n) and 'team' not in n and 'club' not in n: return 'INK'
        return tok
    c = rgb(tok)
    if not c: return tok
    a, key = c[3], '%02X%02X%02X' % c[:3]
    if role == 'text':
        if brand: return tok
        if key in TEXT: return out(TEXT[key], 1 if a > .6 else min(1, a * 1.3))
        l = c
        while lum(l) > .17: l = tuple(int(v * .92) for v in l[:3])
        return out(l, a)
    if role == 'shadow':
        if lum(c) < .02: return out((20, 45, 80), a * .3)
        return out(c, a * .8)
    if key == 'FFFFFF' and a < .6: return out((10, 26, 47), a if role == 'surface' else a * 1.2)
    if lum(c) < .02 and max(c[:3]) < 12: return out((20, 45, 80), a * .3)
    if key in SURFACE: return out(SURFACE[key], a)
    if neutral_dark(c):
        r, g, b = c[:3]
        m = .93 if role == 'surface' else .76
        t = max(r, g, b, 1)
        return out(tuple(int(255 * m + v / t * 255 * (1 - m)) for v in (r, g, b)), a)
    return tok

def role_of(p):
    if p in TEXTY: return 'text'
    if p.startswith('background'): return 'surface'
    if 'shadow' in p or p == 'filter': return 'shadow'
    if p.startswith(('border', 'outline')) and not p.endswith(('radius', 'width', 'style', 'offset')): return 'line'
    return None

def is_brand(decls):
    """does this rule paint its own strong colour (gold, green, a club) behind its text?"""
    for p, v in decls:
        if p not in ('background', 'background-color'): continue
        if re.search(r'var\(--[\w-]*(accent|gold|green|club|tc|sx|mx|po|hay|team)\s*[,)]', v) and 'color-mix' not in v: return True
        for t in re.findall(r'#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)', re.sub(r'url\([^)]*\)', '', v)):
            c = rgb(t)
            if c and c[3] > .75 and not neutral_dark(c) and '%02X%02X%02X' % c[:3] not in SURFACE: return True
    return False

def convert(p, v, brand):
    role = role_of(p)
    if p.startswith('--'):
        m = re.fullmatch(r'\s*(#[0-9a-fA-F]{3,8})\s*', v)
        c = m and rgb(m.group(1))
        if not c: return re.sub(r'rgba\(255,\s*255,\s*255,\s*([\d.]+)\)', r'rgba(10,26,47,\1)', v)
        key = '%02X%02X%02X' % c[:3]
        if 'ink' in p or re.search(r'-(sx|mx|po|hay)$', p) or key in ('F5B800', '12804A'): return v
        if key in SURFACE and not re.search('fg|text', p): return SURFACE[key]
        return TEXT.get(key) or (swap(m.group(1), 'surface', False))
    if role is None: return v
    def f(m):
        t = m.group(0); r = swap(t, role, brand)
        if r is None: return t
        # a token that stood for var(--x closes with the bracket that follows
        if r == '#15743A)': return 'var(--insider-greentext'
        return {'GOLD': 'var(--insider-goldtext', 'FG': 'var(--insider-onbrand', 'INK': 'var(--insider-ink'}.get(r, r)
    return TOKEN.sub(f, v)

def longhand(p, v):
    """only the colour parts of a shorthand, so sizes and positions set elsewhere keep working"""
    imp = ' !important' if '!important' in v else ''
    v = v.replace('!important', '').strip()
    if p == 'background':
        img, col = [], 'transparent'
        for layer in split(v, ','):
            fs = [x for x in split(layer.strip().replace('\n', ' '), ' ') if x]
            im = [x for x in fs if re.match(r'url\(|[\w-]*gradient\(', x)]
            c = [x for x in fs if re.match(r'#|rgba?\(|var\(|color-mix\(|white$|currentcolor$|inherit$', x, re.I)]
            img.append(im[0] if im else 'none')
            if c: col = c[0]
        return [('background-image', ', '.join(img) + imp), ('background-color', col + imp)]
    m = re.fullmatch(r'(border(?:-(?:top|right|bottom|left))?|outline)', p)
    if m:
        c = [x for x in split(v, ' ') if re.match(r'#|rgba?\(|var\(|color-mix\(|transparent$|currentcolor$|white$', x, re.I)]
        return [(p + '-color', c[0] + imp)] if c else []
    return [(p, v + imp)]

def split(s, sep):
    parts, d, q, cur = [], 0, '', ''
    for ch in s:
        if q: q = '' if ch == q else q
        elif ch in '"\'': q = ch
        elif ch in '([': d += 1
        elif ch in ')]': d -= 1
        elif ch == sep and d == 0: parts.append(cur); cur = ''; continue
        cur += ch
    return parts + [cur]

def scope(sel):
    res = []
    for s in split(sel, ','):
        s = s.strip()
        if not s: continue
        m = re.match(r'(html|:root)(?![\w-])(.*)', s, re.S)
        res.append(ON + (m.group(2) if m else ' ' + s))
    return ', '.join(res)

def rules(css, i=0):
    """yields (selector, body text or list of rules)"""
    res, cur, q = [], '', ''
    while i < len(css):
        ch = css[i]
        if q:
            cur += ch; q = '' if ch == q else q
        elif ch in '"\'': q = ch; cur += ch
        elif ch == ';': cur = ''
        elif ch == '}': return res, i + 1
        elif ch == '{':
            sel = cur.strip(); cur = ''
            if sel.startswith(('@media', '@supports', '@container', '@layer')):
                sub, i = rules(css, i + 1); res.append((sel, sub)); continue
            j, d, qq = i + 1, 1, ''
            while d and j < len(css):
                c = css[j]
                if qq: qq = '' if c == qq else qq
                elif c in '"\'': qq = c
                elif c == '{': d += 1
                elif c == '}': d -= 1
                j += 1
            if not sel.startswith('@'): res.append((sel, css[i + 1:j - 1]))
            i = j; continue
        else: cur += ch
        i += 1
    return res, i

def write(rs):
    o = []
    for sel, body in rs:
        if isinstance(body, list):
            if 'print' in sel: continue
            inner = write(body)
            if inner: o.append(sel + ' {\n' + inner + '}\n')
            continue
        decls = [(d.split(':', 1)[0].strip().lower(), d.split(':', 1)[1].strip()) for d in split(body, ';') if ':' in d]
        brand = is_brand(decls); new = []
        for p, v in [x for d in decls for x in longhand(*d)]:
            n = convert(p, v, brand)
            # a colour named by variable alone still has to be restated where an earlier light rule changed it
            if n != v or (role_of(p) and re.search(r'var\(|currentcolor|inherit|transparent|none|#|rgb', v, re.I)): new.append((p, n))
        if new: o.append(scope(sel) + ' { ' + '; '.join(f'{p}: {v}' for p, v in new) + ' }\n')
    return ''.join(o)

def light(css, extra=''):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    return ('/* made by shell/theme.py on each build: do not edit */\n'
            f'{ON} {{ color-scheme: light; --insider-goldtext: {GOLDTXT}; --insider-onbrand: #F4F6F8; --insider-ink: {INK}; --insider-greentext: #15743A }}\n'
            + write(rules(css)[0]) + extra)
