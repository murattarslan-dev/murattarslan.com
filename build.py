#!/usr/bin/env python3
"""murattarslan.com — minimal statik site üreteci.

Kullanım:
    python3 build.py          # content/ + templates/ + static/ -> dist/

Yazı eklemek için content/posts/ altına front matter'lı bir .md dosyası koy:

    ---
    title: Yazı başlığı
    date: 2026-08-08
    description: Kısa özet (SEO ve kartlarda görünür)
    tags: [flutter, android]
    ---
    Yazı içeriği markdown olarak...
"""
import json
import re
import shutil
import struct
import html as htmllib
from datetime import datetime, date
from pathlib import Path

import yaml
import markdown
from jinja2 import Environment, FileSystemLoader

ROOT = Path(__file__).parent
DIST = ROOT / "dist"
CONTENT = ROOT / "content"
TEMPLATES = ROOT / "templates"
STATIC = ROOT / "static"

MONTHS_TR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
             "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"]

# Tarayicida calisan araclar. "group" araclar sayfasindaki bolumu, "home" anasayfada gosterilip
# gosterilmeyecegini belirler.
TOOL_GROUPS = [
    ("kod", "Kod ve veri"),
    ("magaza", "Mağaza"),
    ("gorsel", "İkon ve görsel"),
    ("renk", "Renk ve tema"),
    ("guvenlik", "Güvenlik ve bağlantılar"),
]

TOOLS = [
    {"slug": "json-model", "group": "kod", "home": True, "icon": "code",
     "title": "JSON'dan model üretici",
     "summary": "API yanıtından Dart, Kotlin ve Swift model sınıfları üretir.",
     "description": "JSON yanıtını yapıştır; json_serializable, freezed, kotlinx.serialization, Moshi "
                    "ve Swift Codable model sınıflarını tarayıcında üret."},
    {"slug": "push-icerik", "group": "kod", "icon": "send",
     "title": "Push bildirimi içeriği oluşturucu",
     "summary": "FCM ve APNs için bildirim JSON'unu hazırlar, boyut sınırını denetler.",
     "description": "Firebase Cloud Messaging (HTTP v1) ve APNs için push bildirimi içeriğini formdan "
                    "oluştur; 4 KB sınırını denetle, curl örneğini kopyala."},
    {"slug": "birim-donusturucu", "group": "kod", "icon": "ruler",
     "title": "dp, px, sp ve pt dönüştürücü",
     "summary": "Android yoğunlukları ve iOS ölçekleri arasında birim çevirir.",
     "description": "dp, px, sp ve pt değerlerini Android yoğunluk grupları (mdpi ile xxxhdpi) ve iOS "
                    "ölçekleri (@1x, @2x, @3x) arasında çevir; yazı ölçeğini de hesaba kat."},
    {"slug": "qr-kod", "group": "kod", "home": True, "icon": "qr",
     "title": "QR kod üretici",
     "summary": "Test linkini ya da deep link'i telefona QR kodla aktarır.",
     "description": "Bağlantı, deep link ya da metin için QR kod üret; hata düzeltme seviyesini ve "
                    "renkleri seç, PNG ya da SVG olarak indir."},
    {"slug": "magaza-gorselleri", "group": "magaza", "icon": "crop",
     "title": "Mağaza görseli kırpıcı",
     "summary": "Görseli Google Play ve App Store'un her medya alanı için doğru boyuta kırpar.",
     "description": "Ekran görüntülerini ve tanıtım görsellerini Google Play ile App Store'un her medya alanının "
                    "istediği boyuta tarayıcında kırp; telefon, tablet, saat, TV ve öne çıkan görsel dahil."},
    {"slug": "magaza-metni", "group": "magaza", "icon": "text",
     "title": "Mağaza metni sayacı",
     "summary": "Play ve App Store metin alanlarının karakter sınırlarını denetler.",
     "description": "Google Play ve App Store mağaza metinlerinin karakter sayısını sınırlarla karşılaştır; "
                    "anahtar kelime ve başlık uyarılarını gör."},
    {"slug": "ikon-uretici", "group": "gorsel", "icon": "grid",
     "title": "Uygulama ikonu üretici",
     "summary": "Tek görselden Android mipmap ve iOS AppIcon boyutlarını zip olarak indirir.",
     "description": "Tek bir görselden Android mipmap, Play Store ve iOS AppIcon boyutlarının hepsini "
                    "tarayıcında üret, zip olarak indir."},
    {"slug": "adaptive-ikon", "group": "gorsel", "icon": "shapes",
     "title": "Adaptive icon ve splash önizleyici",
     "summary": "İkonu farklı maskelerde ve Android 12 splash ekranında gösterir.",
     "description": "Android adaptive icon'u daire, squircle ve diğer maskelerde önizle; güvenli alanı ve "
                    "Android 12 splash ekranındaki kırpılmayı gör, katmanları zip olarak indir."},
    {"slug": "bildirim-ikonu", "group": "gorsel", "icon": "bell",
     "title": "Bildirim ikonu üretici",
     "summary": "Android'in istediği beyaz siluet bildirim ikonunu bütün yoğunluklarda üretir.",
     "description": "Görselinden Android bildirim çubuğu için beyaz siluet küçük ikon üret; mdpi ile xxxhdpi "
                    "arası bütün boyutları zip olarak indir."},
    {"slug": "renk-secici", "group": "renk", "home": True, "icon": "drop",
     "title": "Renk seçici",
     "summary": "Renk kodunu gör, görseldeki pikselin kodunu al, baskın renkleri sırala.",
     "description": "Renk kodunu yazıp rengi gör; ekran görüntüsü ya da fotoğraftaki herhangi bir pikselin "
                    "HEX, RGB, HSL, Flutter ve Android kodunu al, görselin baskın renklerini oranlarıyla sırala."},
    {"slug": "material-renk", "group": "renk", "icon": "palette",
     "title": "Material 3 renk şeması",
     "summary": "Tek renkten açık ve koyu tema paletini Flutter ve Compose koduyla üretir.",
     "description": "Tek bir ana renkten Material 3 açık ve koyu renk şemasını üret; Flutter ColorScheme ve "
                    "Jetpack Compose kodunu kopyala."},
    {"slug": "kontrast", "group": "renk", "icon": "contrast",
     "title": "Renk kontrastı denetleyici",
     "summary": "İki rengin WCAG kontrast oranını ve Flutter/Android karşılığını verir.",
     "description": "İki rengin WCAG 2 kontrast oranını hesapla, AA ve AAA sonucunu gör; "
                    "Flutter Color ve Android renk karşılığını kopyala."},
    {"slug": "ssl-pin", "group": "guvenlik", "icon": "lock",
     "title": "SSL pin hesaplayıcı",
     "summary": "Sertifikadan Android ve OkHttp için SHA-256 SPKI pinini üretir.",
     "description": "PEM ya da DER sertifikadan SHA-256 SPKI pin değerini tarayıcında hesapla; "
                    "OkHttp CertificatePinner ve Android network_security_config çıktısını al."},
    {"slug": "jwt-cozucu", "group": "guvenlik", "icon": "key",
     "title": "JWT çözücü",
     "summary": "Token'ı açar, süresini gösterir, imzasını doğrular.",
     "description": "JWT token'ın header ve payload kısmını tarayıcında çöz; son kullanma tarihini gör, "
                    "HMAC (HS) ve açık anahtarlı (RS, PS, ES) imzaları doğrula."},
    {"slug": "app-links", "group": "guvenlik", "icon": "link",
     "title": "App Links ve Universal Links doğrulayıcı",
     "summary": "assetlinks.json ve apple-app-site-association dosyalarını denetler ve üretir.",
     "description": "Android App Links için assetlinks.json ve iOS Universal Links için "
                    "apple-app-site-association dosyasını doğrula ya da sıfırdan oluştur."},
]

TR_MAP = str.maketrans("çğıöşüÇĞİÖŞÜ", "cgiosuCGIOSU")


def slugify(text: str) -> str:
    text = text.translate(TR_MAP).lower()
    text = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    return text


def fmt_date(d) -> str:
    if isinstance(d, str):
        d = datetime.strptime(d, "%Y-%m-%d").date()
    return f"{d.day} {MONTHS_TR[d.month - 1]} {d.year}"


def parse_front_matter(text: str):
    m = re.match(r"^---\s*\n(.*?)\n---\s*\n(.*)$", text, re.S)
    if not m:
        return {}, text
    return yaml.safe_load(m.group(1)) or {}, m.group(2)


def md_render(text: str) -> str:
    return markdown.markdown(
        text,
        extensions=["fenced_code", "codehilite", "tables", "toc", "smarty"],
        extension_configs={
            "codehilite": {"guess_lang": False, "css_class": "highlight"},
            "toc": {"permalink": False},
        },
        output_format="html5",
    )


def image_size(url_path: str):
    """/assets/... yolundaki PNG veya JPEG'in (genislik, yukseklik) degerini dondurur.

    Ek bagimlilik istemedigimiz icin dosya basligini elle okuyoruz.
    Olcu cikarilamazsa None doner; sablon o zaman olcu yazmaz.
    """
    if not url_path.startswith("/assets/"):
        return None
    f = STATIC / url_path[len("/assets/"):]
    if not f.is_file():
        return None
    d = f.read_bytes()
    if d[:8] == b"\x89PNG\r\n\x1a\n":
        return struct.unpack(">II", d[16:24])
    if d[:2] == b"\xff\xd8":  # JPEG: SOFn markerini bul
        i = 2
        while i + 9 < len(d):
            if d[i] != 0xFF:
                i += 1
                continue
            marker = d[i + 1]
            if marker == 0xD8 or marker == 0x01 or 0xD0 <= marker <= 0xD7:
                i += 2
                continue
            if marker == 0xD9:
                break
            seg = struct.unpack(">H", d[i + 2:i + 4])[0]
            if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
                h, w = struct.unpack(">HH", d[i + 5:i + 9])
                return w, h
            i += 2 + seg
    return None


def plain_text(html_text: str) -> str:
    """Arama indeksi icin HTML'den duz metin cikarir."""
    t = re.sub(r"<pre.*?</pre>", " ", html_text, flags=re.S)
    t = re.sub(r"<[^>]+>", " ", t)
    return re.sub(r"\s+", " ", htmllib.unescape(t)).strip()


def reading_time(text: str) -> int:
    words = len(re.findall(r"\w+", text))
    return max(1, round(words / 200))


def load_posts():
    posts = []
    for f in sorted((CONTENT / "posts").glob("*.md")):
        meta, body = parse_front_matter(f.read_text(encoding="utf-8"))
        if meta.get("draft"):
            continue
        cover = meta.get("cover", "")
        cover_size = image_size(cover) if cover else None
        d = meta.get("date", date.today())
        if isinstance(d, str):
            d = datetime.strptime(d, "%Y-%m-%d").date()
        slug = meta.get("slug") or slugify(meta.get("title", f.stem))
        upd = meta.get("updated")
        if isinstance(upd, str):
            upd = datetime.strptime(upd, "%Y-%m-%d").date()
        posts.append({
            "title": meta.get("title", f.stem),
            "date": d,
            "date_h": fmt_date(d),
            "date_iso": d.isoformat(),
            "updated_iso": (upd or d).isoformat(),
            "description": meta.get("description", ""),
            "cover": cover,
            "cover_alt": meta.get("cover_alt", meta.get("title", "")),
            "cover_w": cover_size[0] if cover_size else None,
            "cover_h": cover_size[1] if cover_size else None,
            "tags": meta.get("tags", []),
            "slug": slug,
            "url": f"/blog/{slug}/",
            "html": (rendered := md_render(body)),
            "text": plain_text(rendered),
            "reading": reading_time(re.sub(r"<!-- etkilesim -->.*?<!-- /etkilesim -->", " ", body, flags=re.S)),
        })
    posts.sort(key=lambda p: p["date"], reverse=True)
    return posts


def main():
    site = yaml.safe_load((ROOT / "site.yaml").read_text(encoding="utf-8"))
    site["about_html"] = md_render(site.get("about", ""))
    env = Environment(loader=FileSystemLoader(TEMPLATES), autoescape=False)
    env.globals["site"] = site
    env.globals["year"] = date.today().year
    env.globals["tools"] = TOOLS

    for t in TOOLS:
        cov = f"/assets/covers/araclar/{t['slug']}.jpg"
        size = image_size(cov)
        t["cover"] = cov if size else ""
        t["cover_w"], t["cover_h"] = size if size else (None, None)
        t["cover_alt"] = t["title"] + " aracının akışını anlatan kapak görseli"

    posts = load_posts()
    all_tags = sorted({t for p in posts for t in p["tags"]})

    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir(parents=True)
    shutil.copytree(STATIC, DIST / "assets")

    def render(template, out_path, **ctx):
        html_out = env.get_template(template).render(**ctx)
        out = DIST / out_path
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(html_out, encoding="utf-8")

    render("index.html", "index.html", posts=posts[:3],
           page={"url": "/", "title": None, "description": site["description"]})
    render("blog.html", "blog/index.html", posts=posts, all_tags=all_tags,
           page={"url": "/blog/", "title": "Blog",
                 "description": "Mobil geliştirme, uygulama güvenliği ve CI/CD üzerine yazdıklarım; "
                                "Android, Kotlin, Flutter ve GitLab deneyimlerimden çıkan notlar."})
    for p in posts:
        render("post.html", f"blog/{p['slug']}/index.html", post=p,
               page={"url": p["url"], "title": p["title"], "description": p["description"],
                     "type": "article", "date_iso": p["date_iso"],
                     "modified_iso": p["updated_iso"], "tags": p["tags"],
                     "image": p["cover"], "image_alt": p["cover_alt"],
                     "image_w": p["cover_w"], "image_h": p["cover_h"]})
    render("hakkimda.html", "hakkimda/index.html",
           page={"url": "/hakkimda/", "title": "Hakkımda",
                 "description": "Murat Arslan kimdir? Beş yılı aşkın süredir Android ve Flutter ile mobil "
                                "uygulama geliştiren bir yazılımcının deneyimi, uzmanlık ve ilgi alanları."})
    render("projeler.html", "projeler/index.html",
           page={"url": "/projeler/", "title": "Projeler",
                 "description": "Geliştirdiğim projeler: Flutter ile kurduğum Hanio, markdown tabanlı bu "
                                "statik site ve CPU üzerinde çalışan niyet tespiti modeli."})
    render("araclar.html", "araclar/index.html", tools=TOOLS, groups=TOOL_GROUPS,
           page={"url": "/araclar/", "title": "Araçlar", "kind": "tools",
                 "description": "Mobil geliştiriciler için tarayıcıda çalışan araçlar: JSON'dan model üretici, "
                                "mağaza görseli kırpıcı, ikon üretici, Material 3 renk şeması, SSL pin "
                                "hesaplayıcı ve daha fazlası. Verin cihazından çıkmaz."})
    for t in TOOLS:
        render(f"tools/{t['slug']}.html", f"araclar/{t['slug']}/index.html", tool=t,
               page={"url": f"/araclar/{t['slug']}/", "title": t["title"], "kind": "tool",
                     "description": t["description"], "image": t["cover"], "image_alt": t["cover_alt"],
                     "image_w": t["cover_w"], "image_h": t["cover_h"]})

    # --- Arama indeksi (blog sayfasindaki arama kutusu kullanir) ---
    index = [{"t": p["title"], "u": p["url"], "d": p["description"], "g": p["tags"],
              "x": p["text"]} for p in posts]
    (DIST / "search.json").write_text(json.dumps(index, ensure_ascii=False), encoding="utf-8")

    render("404.html", "404.html",
           page={"url": "/404", "title": "Sayfa bulunamadı", "description": "404", "noindex": True})

    # --- RSS ---
    items = []
    for p in posts[:20]:
        items.append(f"""  <item>
    <title>{htmllib.escape(p['title'])}</title>
    <link>{site['url']}{p['url']}</link>
    <guid>{site['url']}{p['url']}</guid>
    <pubDate>{p['date'].strftime('%a, %d %b %Y 09:00:00 +0300')}</pubDate>
    <description>{htmllib.escape(p['description'])}</description>
  </item>""")
    rss = f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>{htmllib.escape(site['title'])}</title>
  <link>{site['url']}</link>
  <atom:link href="{site['url']}/rss.xml" rel="self" type="application/rss+xml"/>
  <description>{htmllib.escape(site['description'])}</description>
  <language>tr</language>
{chr(10).join(items)}
</channel>
</rss>
"""
    (DIST / "rss.xml").write_text(rss, encoding="utf-8")

    # --- Sitemap (lastmod destekli) ---
    # / ve /blog/ yeni yazi geldikce degisiyor; hakkimda ve projeler icin
    # guvenilir bir tarih yok, lastmod yazmak yerine hic yazmiyoruz.
    latest = max((p["updated_iso"] for p in posts), default=date.today().isoformat())
    entries = [("/", latest), ("/blog/", latest), ("/hakkimda/", None),
               ("/projeler/", None), ("/araclar/", None)] + \
        [(f"/araclar/{t['slug']}/", None) for t in TOOLS] + \
        [(p["url"], p["updated_iso"]) for p in posts]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u, lm in entries:
        mod = f"<lastmod>{lm}</lastmod>" if lm else ""
        sm.append(f"  <url><loc>{site['url']}{u}</loc>{mod}</url>")
    sm.append("</urlset>")
    (DIST / "sitemap.xml").write_text("\n".join(sm), encoding="utf-8")

    # --- robots.txt ---
    (DIST / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\n\nSitemap: {site['url']}/sitemap.xml\n", encoding="utf-8")

    print(f"✓ {len(posts)} yazı, {len(entries)} sayfa -> dist/")


if __name__ == "__main__":
    main()
