"""Assemble index.html from tools/page.template.html, v3/layout.json and tools/notes.html."""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
t = (root/'tools/page.template.html').read_text()
layout = json.loads((root/'v3/layout.json').read_text())
t = t.replace('__LAYOUT__', json.dumps(layout, ensure_ascii=False, separators=(',',':')))
t = t.replace('__NOTES__', (root/'tools/notes.html').read_text())
(root/'index.html').write_text(t)
print('index.html', len(t))
