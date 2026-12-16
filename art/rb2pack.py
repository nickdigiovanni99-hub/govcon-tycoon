"""Pack each assets/rb2/<dir>/*.webp into assets/rb2/<dir>.json ({file: data URL}) so the web artifact stays under its file cap."""
import base64, json, os, sys
root = sys.argv[1] if len(sys.argv) > 1 else 'assets/rb2'
for d in sorted(os.listdir(root)):
    p = os.path.join(root, d)
    if not os.path.isdir(p): continue
    out = {f[:-5]: 'data:image/webp;base64,' + base64.b64encode(open(os.path.join(p, f), 'rb').read()).decode() for f in sorted(os.listdir(p)) if f.endswith('.webp')}
    json.dump(out, open(p + '.json', 'w'))
print('packed')
