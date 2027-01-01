"""Run python3 _tools/search.py after editing root pages or strings.js.
Use --check to detect stale localized pages, search metadata or sitemap."""
from pathlib import Path
import html
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://jianjibox.com/'
LANGS = ('zh-Hans', 'zh-Hant', 'en', 'ja')
IMAGES = {'index':'story.jpg', 'features':'travel.jpg', 'box':'box.jpg',
          'story':'family.jpg', 'help':'guide-family.webp', 'privacy':'privacy.jpg'}
source = (ROOT / 'site/strings.js').read_text()
strings = json.loads(source[source.index('{'):source.rindex('}')+1])
changed = []
# Browser language switching maps localized static labels back to their source keys.
for i, code in enumerate(LANGS[1:]):
    labels = {}
    for key, values in strings.items():
        label = values[i]
        if label in labels:
            raise ValueError(f'Ambiguous {code} translation of {key} and {labels[label]}')
        labels[label] = key

def write(path, text):
    file = ROOT / path
    if file.is_file() and text == file.read_text():
        return
    changed.append(path)
    if '--check' not in sys.argv:
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(text)

def address(page, lang):
    folder = '' if lang == LANGS[0] else lang + '/'
    return folder + ('' if page == 'index' else page + '.html')

def search_tags(page, lang, doc):
    title = re.search(r'<title>(.*?)</title>',doc)[1]
    desc = re.search(r'<meta name="description" content="([^"]+)">',doc)[1]
    url = BASE + address(page,lang)
    image = BASE + 'site/' + IMAGES[page]
    name = ['简记药箱','簡記藥箱','JianjiBox','JianjiBox'][LANGS.index(lang)]
    locale = ['zh_CN','zh_TW','en_US','ja_JP'][LANGS.index(lang)]
    tags = [f'<link rel="canonical" href="{url}">']
    for code in (*LANGS,'x-default'):
        target = BASE + address(page, LANGS[0] if code == 'x-default' else code)
        tags.append(f'<link rel="alternate" hreflang="{code}" href="{target}">')
    for key, value in [('type','website'),('site_name',name),('locale',locale),
                       ('title',title),('description',desc),('url',url),('image',image)]:
        tags.append(f'<meta property="og:{key}" content="{value}">')
    tags += ['<meta name="twitter:card" content="summary_large_image">',
             '<meta name="robots" content="max-image-preview:large">']
    website = {'@id':BASE+'#website'}
    graph = [{'@type':'AboutPage' if page == 'story' else 'WebPage',
              'url':url,'name':html.unescape(title),'description':html.unescape(desc),
              'inLanguage':lang,'image':image,'isPartOf':website}]
    if page == 'index':
        graph.append({**website,'@type':'WebSite','url':BASE,'name':'简记药箱',
                      'alternateName':['JianjiBox','簡記藥箱'],'inLanguage':LANGS})
        graph[0]['about'] = {'@type':'MobileApplication','name':name,
            'operatingSystem':'iOS','applicationCategory':'HealthApplication',
            'url':url,'inLanguage':LANGS,'image':BASE+'site/mark.png'}
    schema = json.dumps({'@context':'https://schema.org','@graph':graph},ensure_ascii=False).replace('<',r'\u003c')
    tags.append(f'<script type="application/ld+json">{schema}</script>')
    return '<!-- search -->\n'+'\n'.join(tags)+'\n<!-- /search -->\n'

def document_sections(doc, lang):
    # Keep the App's guide and policy text intact, including legacy deep links.
    visible = []
    def section(m):
        code = m[2]
        body = m[3]
        if 'PRIVACY SECTIONS' in doc:
            numbers = iter(range(100))
            body = re.sub(r'<div class="card"(?: id="policy-[^"]+")?>',
                lambda _: f'<div class="card" id="policy-{code}-{next(numbers)}">', body)
        if code == lang:
            visible.extend(re.findall(r'<div class="card" id="([^"]+)">\s*<h2>(.*?)</h2>',body))
        return m[1] + ('>' if code == lang else ' hidden>') + body
    doc = re.sub(r'(<div id="[^"]+" lang="([^"]+)")(?: hidden)?>(.*?)(?=<div id="[^"]+" lang="|<!-- END GENERATED)',section,doc,flags=re.S)
    if not visible:
        raise ValueError('Missing chapter links for '+lang)
    toc = ''.join(f'<a href="#{anchor}">{title}</a>' for anchor,title in visible)
    return re.sub(r'(<details class="doc-index".*?<div>).*?(</div>)',lambda m:m[1]+toc+m[2],doc)

def localize(doc, lang):
    i = LANGS.index(lang)
    def translated(text):
        key = html.unescape(text.strip())
        if not key or key not in strings:
            return text
        return text.replace(text.strip(),html.escape(strings[key][i-1],quote=False).replace('"','&quot;'))
    def token(m):
        raw = m[0]
        if raw.startswith(('<script','<style','<select id="language"','<!--')):
            return raw
        if raw.startswith('<'):
            return re.sub(r'((?:aria-label|alt|title|content)=")([^"]*)"',lambda a:a[1]+translated(a[2])+'"',raw)
        return translated(raw)
    # Never translate code, language names, or already localized document sections.
    doc = re.sub(r'<!-- BEGIN GENERATED.*?<!-- END GENERATED[^>]*-->|<!--.*?-->|<script\b.*?</script>|<style\b.*?</style>|<select id="language".*?</select>|<[^>]+>|[^<]+',token,doc,flags=re.S)
    doc = doc.replace('aria-label="选择语言"', 'aria-label="'+strings['选择语言'][i-1]+'"')
    doc = doc.replace('<html lang="zh-Hans">',f'<html lang="{lang}">')
    doc = doc.replace(f'<option lang="{lang}"',f'<option selected lang="{lang}"')
    doc = doc.replace('href="help.html#s','href="help.html#'+'stej'[i])
    doc = doc.replace('href="#policy-zh-Hans-',f'href="#policy-{lang}-')
    return doc.replace('<script src="/site/language.js', '<script src="/site/strings.js?v=23" defer></script><script src="/site/language.js')

urls = []
for page in IMAGES:
    original = (ROOT / (page+'.html')).read_text()
    original = re.sub(r'<!-- search -->.*?<!-- /search -->\n','',original,flags=re.S)
    for lang in LANGS:
        doc = original if lang == LANGS[0] else localize(original,lang)
        if page in ('help','privacy'):
            doc = document_sections(doc,lang)
        desc = re.search(r'<meta name="description".*?>\n',doc)
        doc = doc[:desc.end()] + search_tags(page,lang,doc) + doc[desc.end():]
        path = address(page, lang)
        urls.append(f'  <url><loc>{BASE+path}</loc></url>')
        write(path if path.endswith('.html') else path+'index.html',doc)
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+'\n'.join(urls)+'\n</urlset>\n')
print(len(urls),'pages, changed files:',changed)
if '--check' in sys.argv and changed:
    sys.exit(1)
