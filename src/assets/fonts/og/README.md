# Fonts of the OG cards

Static TrueType instances of the site's own fonts (Latin subset), used only at build to set the
text of the link preview cards: sharp's text renderer reads TrueType, not woff2. Same licence as
the woff2 files (`../OFL-Inter-Tight.txt`, `../OFL-Inter.txt`).

Made with fontTools from the woff2 files one folder up:

```sh
python -c "
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont as inst
for src, w, out in [('inter-tight-latin-wght-normal', 700, 'inter-tight-700'),
                    ('inter-latin-wght-normal', 400, 'inter-400')]:
    f = inst(TTFont(f'../{src}.woff2'), {'wght': w}); f.flavor = None; f.save(f'{out}.ttf')
"
```
