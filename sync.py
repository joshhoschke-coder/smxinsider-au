#!/usr/bin/env python3
"""Keeps the SMXInsider.au website in step with the SMXInsider.au dashboard.

1. Save the dashboard's `datasets` and `files` collections to disk (a folder of
   <id>.json documents, or a JSON / JSON-lines list of {"id", "data"} objects), then
   python3 sync.py prepare <datasets path> <files path>
2. python3 sync.py check
   prints what to download:
     DATASET <id> <blob id> <ext>   the dataset's file: save it as incoming/data/<id>.<ext>
     EVENT <id>                     news / teams: save the description of the Google Calendar
                                    event "SMX dashboard data: <id>" as incoming/data/<id>.json
     BLOB <blob id>                 an image or font the page links: save it as incoming/blob/<blob id>
3. python3 sync.py apply
   copies them in, writes data/datasets.json, removes page files the dashboard no
   longer has, and rebuilds docs/. Then commit and push if git shows changes.
"""
import hashlib, json, os, re, shutil, subprocess, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
IN = os.path.join(ROOT, 'incoming')
MANIFEST = os.path.join(ROOT, 'data', 'datasets.json')
EVENTS = ('news', 'teams')

def load(p, default):
    try:
        return json.load(open(p, encoding='utf-8'))
    except FileNotFoundError:
        return default

def src(doc):
    return ((doc.get('data') or {}).get('source') or {})

def blob_of(doc):
    return (src(doc).get('url') or '').rsplit('/', 1)[-1]

def ext_of(doc):
    return 'json' if src(doc).get('format') == 'json' else 'csv'

def is_event(doc):
    return src(doc).get('kind') == 'call' and doc['id'] in EVENTS

def blobs_needed():
    """/_blob/ ids that the page files and the track map list point at."""
    ids = set()
    texts = []
    for folder in (os.path.join(IN, 'app'), os.path.join(ROOT, 'app')):
        if os.path.isdir(folder):
            texts += [open(os.path.join(folder, n), encoding='utf-8').read() for n in os.listdir(folder)]
            break
    for folder in (os.path.join(IN, 'data'), os.path.join(ROOT, 'data')):
        p = os.path.join(folder, 'track_maps.csv')
        if os.path.exists(p):
            texts.append(open(p, encoding='utf-8').read())
            break
    for t in texts:
        ids.update(re.findall(r'/_blob/([0-9a-f]{32})', t))
    return sorted(i for i in ids if not os.path.exists(os.path.join(ROOT, 'blob', i)))

def plan():
    old = load(MANIFEST, {})
    sets, files = old.get('datasets', {}), old.get('files', {})
    todo_d = []
    for d in load(os.path.join(IN, 'datasets.json'), []):
        if is_event(d):
            continue
        b = blob_of(d)
        have = os.path.exists(os.path.join(ROOT, 'data', d['id'] + '.' + ext_of(d)))
        if b and (not have or sets.get(d['id'], {}).get('blob') != b):
            todo_d.append((d['id'], b, ext_of(d)))
    todo_f = [f['id'] for f in load(os.path.join(IN, 'files.json'), [])
              if files.get(f['id']) != f['version'] or not os.path.exists(os.path.join(ROOT, 'app', f['id']))]
    return todo_d, todo_f

def read_docs(path):
    docs = []
    if os.path.isdir(path):
        for root, _, names in os.walk(path):
            for n in sorted(names):
                if n.endswith('.json'):
                    o = json.load(open(os.path.join(root, n), encoding='utf-8'))
                    if isinstance(o, dict) and 'data' in o and isinstance(o['data'], dict):
                        docs.append({'id': o.get('id') or n[:-5], 'data': o['data']})
                    else:
                        docs.append({'id': n[:-5], 'data': o})
        return docs
    text = open(path, encoding='utf-8').read().strip()
    try:
        o = json.loads(text)
        items = o if isinstance(o, list) else o.get('documents') or o.get('docs') or [o]
    except json.JSONDecodeError:
        items = [json.loads(l[l.find('{'):]) for l in text.splitlines() if '{' in l]
    for o in items:
        docs.append({'id': o['id'], 'data': o.get('data', {})})
    return docs

def prepare(dpath, fpath):
    shutil.rmtree(IN, ignore_errors=True)
    for d in ('app', 'data', 'blob'):
        os.makedirs(os.path.join(IN, d))
    sets = read_docs(dpath)
    json.dump(sets, open(os.path.join(IN, 'datasets.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    files = []
    for f in read_docs(fpath):
        text = (f['data'] or {}).get('text')
        if not isinstance(text, str) or '/' in f['id'] or f['id'].startswith('.'):
            continue
        open(os.path.join(IN, 'app', f['id']), 'w', encoding='utf-8').write(text)
        files.append({'id': f['id'], 'version': hashlib.sha256(text.encode('utf-8')).hexdigest()[:16]})
    json.dump(files, open(os.path.join(IN, 'files.json'), 'w', encoding='utf-8'))
    print('prepared', len(sets), 'datasets and', len(files), 'page files')
    if not sets or not files:
        sys.exit('nothing read: check the paths')

def check():
    d, f = plan()
    for i, b, e in d:
        print('DATASET', i, b, e)
    for i in EVENTS:
        print('EVENT', i)
    # a new track map list may name new maps: list those once its file is in
    for b in blobs_needed():
        print('BLOB', b)

def valid_event(p):
    try:
        j = json.load(open(p, encoding='utf-8'))
        return isinstance(j, dict) and ('rows' in j or 'teams' in j)
    except Exception:
        return False

def apply():
    todo_d, todo_f = plan()
    missing = [i for i, _, e in todo_d if not os.path.exists(os.path.join(IN, 'data', i + '.' + e))]
    missing += [n for n in todo_f if not os.path.exists(os.path.join(IN, 'app', n))]
    for i in EVENTS:
        p = os.path.join(IN, 'data', i + '.json')
        if os.path.exists(p) and not valid_event(p):
            sys.exit(f'incoming/data/{i}.json is not the event JSON')
    if missing:
        sys.exit('missing downloads: ' + ', '.join(missing))
    os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
    os.makedirs(os.path.join(ROOT, 'blob'), exist_ok=True)
    for i, _, e in todo_d:
        shutil.copy(os.path.join(IN, 'data', i + '.' + e), os.path.join(ROOT, 'data', i + '.' + e))
    for i in EVENTS:
        p = os.path.join(IN, 'data', i + '.json')
        if os.path.exists(p):
            shutil.copy(p, os.path.join(ROOT, 'data', i + '.json'))
    for n in os.listdir(os.path.join(IN, 'blob')):
        if re.fullmatch(r'[0-9a-f]{32}', n):
            shutil.copy(os.path.join(IN, 'blob', n), os.path.join(ROOT, 'blob', n))
    for n in todo_f:
        shutil.copy(os.path.join(IN, 'app', n), os.path.join(ROOT, 'app', n))
    files_now = {f['id']: f['version'] for f in load(os.path.join(IN, 'files.json'), [])}
    if files_now:
        for n in os.listdir(os.path.join(ROOT, 'app')):
            if n not in files_now:
                os.remove(os.path.join(ROOT, 'app', n))
    still = blobs_needed()
    if still:
        print('WARNING: images or fonts still missing:', ' '.join(still))
    sets = {}
    for d in load(os.path.join(IN, 'datasets.json'), []):
        data = d.get('data') or {}
        if is_event(d):
            p = os.path.join(ROOT, 'data', d['id'] + '.json')
            raw = open(p, 'rb').read() if os.path.exists(p) else b''
            upd = None
            try:
                upd = {'at': json.loads(raw).get('updated')}
            except Exception:
                pass
            sets[d['id']] = {'file': d['id'] + '.json', 'kind': 'event', 'format': 'json',
                             'blob': hashlib.sha256(raw).hexdigest()[:16], 'title': data.get('title'), 'updated': upd}
        else:
            s = src(d)
            sets[d['id']] = {'file': d['id'] + '.' + ext_of(d), 'format': s.get('format', 'csv'), 'blob': blob_of(d),
                             'title': data.get('title'), 'updated': data.get('updated')}
    json.dump({'datasets': sets, 'files': files_now, 'params': {}}, open(MANIFEST, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    subprocess.check_call([sys.executable, os.path.join(ROOT, 'build.py')])
    shutil.rmtree(IN, ignore_errors=True)
    print('applied', len(todo_d), 'data files and', len(todo_f), 'page files')

if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'prepare' and len(sys.argv) == 4:
        prepare(sys.argv[2], sys.argv[3])
    elif cmd in ('check', 'apply'):
        {'check': check, 'apply': apply}[cmd]()
    else:
        sys.exit(__doc__)
