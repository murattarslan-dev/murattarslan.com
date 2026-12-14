---
title: "Sunucusuz geliştirici araçları: hiçbir veri cihazdan çıkmadan"
slug: sunucusuz-gelistirici-araclari
date: 2026-12-14
description: "Sitedeki 15 geliştirici aracının hepsi tarayıcıda çalışıyor. Sertifika, token ya da ekran görüntüsü hiçbir sunucuya gitmiyor. Bu kararı neden verdim ve bedeli ne oldu?"
cover: /assets/covers/sunucusuz-gelistirici-araclari.jpg
cover_alt: "Sunucusuz araçlar: tarayıcıda çalışan araçlar, sunucu ve istek olmadan, verinin cihazda kalması; Web Crypto, zip, 24 bit PNG ve JSON indeks"
tags: [güvenlik, mimari, cloudflare]
---

Siteye bir "Araçlar" bölümü ekledim. SSL pin hesaplayıcıdan JSON'dan model üreticiye, mağaza görseli kırpıcıdan Material 3 renk şemasına kadar 15 araç var.

Hepsinin ortak bir kuralı var: sunucu yok.

## Neden sunucu yok

Bu araçlara girilen veriler masum değil. Sertifika, JWT, gizli anahtar, henüz yayınlanmamış bir uygulamanın ekran görüntüsü.

Bir aracın "verini saklamıyoruz" demesi bir söz. "Verin elimize hiç geçmiyor" demesi ise bir mimari. İkincisini seçtim.

Araçlardan herhangi birini açıp tarayıcının ağ sekmesine bakabilirsin. Sayfa yüklendikten sonra tek bir istek bile gitmiyor.

## Neden bedava da kalabiliyor

Site zaten Cloudflare Workers üzerinde statik olarak yayınlanıyor. Araçlar da birer HTML sayfası ve birkaç JavaScript dosyası.

Veritabanı yok, API yok, sunucu faturası yok. Bakım derdi de yok; bir aracı bozabilecek tek şey tarayıcının kendisi.

## Bağımlılık eklememek

İlk araçlarda hiç dış kütüphane kullanmadım. Bunun için birkaç küçük parçayı elle yazdım:

- **DER okuyucu:** SSL pin hesaplayıcı, sertifikanın içinden açık anahtarı çıkarmak için.
- **Zip yazıcı:** İkon üreticinin onlarca dosyayı tek seferde indirebilmesi için.
- **Web Crypto:** SHA-256 özeti ve JWT imza doğrulaması tarayıcının kendi kriptografi API'siyle yapılıyor.

İki yerde kütüphaneye ihtiyaç duydum: QR kod üretimi ve Material 3 renk algoritması. İkisini de CDN'den çekmek yerine paketleyip siteye gömdüm. CDN'den yüklemek, sayfayı açan herkesin bilgisinin üçüncü bir sunucuya gitmesi demekti.

## Beklemediğim bir tuzak: alfa kanalı

Mağaza görseli kırpıcıyı test ederken bir şey fark ettim. Tarayıcının ürettiği PNG dosyaları, görsel tamamen opak olsa bile her zaman alfa kanalı taşıyor.

App Store ise ekran görüntülerinde alfa kanalını kabul etmiyor. Google Play de öne çıkan görselde saydamlıksız PNG istiyor.

Yani araç doğru boyutta görsel üretip mağazanın reddedeceği bir dosya veriyordu. Çözüm olarak 24 bitlik, alfasız PNG'yi kendim kodladım. Sıkıştırma için tarayıcının yerleşik `CompressionStream` API'sini kullandım. Aynı düzeltme iOS uygulama ikonlarına da gitti.

Bu, "tarayıcıda yapılabilir" ile "doğru yapılmış" arasındaki farkı iyi gösterdi.

## Site içi arama da aynı kuralla

Blogdaki arama kutusu da sunucusuz. Site derlenirken bütün yazılardan küçük bir JSON indeksi üretiliyor, arama tarayıcıda yapılıyor.

Türkçe karakterler eşitleniyor; "guvenlik" yazan da "güvenlik" geçen yazıyı buluyor.

## Sınırlar

Her şey tarayıcıda yapılamıyor. En net örnek App Links doğrulayıcı.

Alan adındaki `assetlinks.json` dosyasını aracın kendisinin çekmesi en kullanışlısı olurdu. Ama tarayıcı, başka bir alan adına istek atmayı CORS kuralları yüzünden çoğu zaman engelliyor. Bunu aşmanın yolu bir ara sunucu kurmak, bu da ilkeyi bozmak demek.

Bu yüzden araç dosyayı çekmiyor; içeriği senin yapıştırmanı istiyor. Biraz daha az kullanışlı, ama hiçbir istek atılmıyor.

## Bundan sonrası için ilke

Yeni araç eklerken soracağım ilk soru şu olacak: bu iş tarayıcıda yapılabiliyor mu?

Yapılabiliyorsa sunucu yazmayacağım. Yapılamıyorsa önce aracın gerçekten gerekli olup olmadığını düşüneceğim.

Araçların tamamı [Araçlar sayfasında](/araclar/) duruyor.
