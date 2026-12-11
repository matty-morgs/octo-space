"""Assemble index.html from tools/page.template.html, v2/room.json and tools/notes.html."""
import json, pathlib, hashlib
root = pathlib.Path(__file__).resolve().parent.parent
t = (root/'tools/page.template.html').read_text()
room = json.loads((root/'v2/room.json').read_text())
v = hashlib.sha1(b''.join((root/f).read_bytes() for f in ['v3/chat.js','v3/chat.css'])).hexdigest()[:8]
t = t.replace('__ROOM__', json.dumps(room, ensure_ascii=False, separators=(',',':')).replace('</','<\\/'))
t = t.replace('__NOTES__', (root/'tools/notes.html').read_text()).replace('__V__', v)
(root/'index.html').write_text(t)
print('index.html', len(t), v)
