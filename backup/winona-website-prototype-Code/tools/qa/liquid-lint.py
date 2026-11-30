#!/usr/bin/env python3
"""Checks the Shopify theme pieces for HTML mistakes theme check does not catch:
a tag with the same attribute twice (browsers keep only the first, so the second style= is lost),
and class names in the Feisty sections that the generated CSS does not define.
    python3 tools/qa/liquid-lint.py improved/shopify-theme-pieces"""
import glob, os, re, sys
root = sys.argv[1]
css = ''.join(open(p).read() for p in glob.glob(os.path.join(root, 'assets', '*.css')))
defined = set(re.findall(r'\.(fy(?:-[\w-]+)?|wa-[\w-]+)', css))
problems = 0
for f in sorted(glob.glob(os.path.join(root, '**', '*.liquid'), recursive=True)):
    src = open(f).read()
    src = re.sub(r'{%-?\s*comment\s*-?%}.*?{%-?\s*endcomment\s*-?%}', '', src, flags=re.S)
    src = re.sub(r'{%-?\s*schema\s*-?%}.*?{%-?\s*endschema\s*-?%}', '', src, flags=re.S)
    flat = re.sub(r'{%.*?%}', ' ', re.sub(r'{{.*?}}', 'X', src, flags=re.S), flags=re.S)  # drop Liquid so tags can be read
    for tag in re.findall(r'<[a-zA-Z][^<>]*>', flat):
        names = re.findall(r'\s([a-zA-Z_:][\w:.-]*)(?==)', tag)
        dup = {n for n in names if names.count(n) > 1}
        if dup:
            problems += 1; print(f'{os.path.relpath(f, root)}: duplicate {sorted(dup)} in {tag[:90]}')
    for cls in re.findall(r'class="([^"]*)"', src):
        for c in re.sub(r'{{.*?}}|{%.*?%}', ' ', cls).split():
            if (c.startswith('fy-') or c.startswith('wa-')) and c not in defined:
                print(f'{os.path.relpath(f, root)}: note: class {c} has no rule')
print(f'{problems} problems')
sys.exit(1 if problems else 0)
