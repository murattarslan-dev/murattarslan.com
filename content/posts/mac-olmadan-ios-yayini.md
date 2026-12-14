---
title: "Mac'im yok, iOS uygulaması çıkardım"
slug: mac-olmadan-ios-yayini
date: 2026-11-16
description: "Mac ve iPhone olmadan Flutter uygulamasını GitHub Actions'ta derleyip imzalamak ve TestFlight'a yüklemek."
cover: /assets/covers/mac-olmadan-ios-yayini.jpg
cover_alt: "Mac olmadan iOS yayını: GitHub'ın macOS runner'ı, sürüm, imzasız arşiv ve imzalı yükleme adımları, yalnızca son adımda bulunan anahtar, yetki denetimi ve TestFlight'ta dahili test"
tags: [ios, ci-cd, mobil]
---

Bilgisayarımın başında olmadan sürüm çıkarmayı yazmıştım. Bu kez durum daha da ileri: elimde bir Mac yok, bir iPhone da yok.

Yine de Tayfam'ın iOS sürümü TestFlight'ta.

## Derleme yeri: GitHub'ın macOS runner'ı

Xcode yalnızca macOS'ta çalışıyor, ama o macOS'un benim olması gerekmiyor. GitHub Actions'ın macOS runner'ları bu iş için yeterli.

İki şeyi sabitledim: runner imajını ve Xcode sürümünü. İkisi de iş akışında tek bir yerde yazıyor, `latest` kullanmıyorum. Flutter sürümü de CI'dakiyle aynı.

Bir gün derleme kırılırsa, sebebin benim kodum mu yoksa değişen bir araç mı olduğunu bilmek istiyorum.

## Üç iş, tek anahtar

Yayın iş akışı yalnızca `main`'e birleşmede çalışıyor ve üç ayrı işe bölünüyor:

1. **surum:** Sürüm adını ve derleme numarasını hesaplıyor. Hiçbir secret görmüyor.
2. **arsiv:** İmzasız bir `.xcarchive` üretiyor. Flutter, eklentiler ve bağımlılıklar burada çalışıyor; App Store Connect anahtarını görmüyor.
3. **yukle:** Kod indirmiyor, bağımlılık kurmuyor. Yalnızca arşivi alıyor, imzalıyor ve TestFlight'a yüklüyor.

Ayrımın sebebi basit. Üçüncü taraf kodunun çalıştığı yerde anahtar yok, anahtarın olduğu yerde üçüncü taraf kodu yok.

Anahtar yalnızca `testflight` adlı bir GitHub ortamında duruyor ve o ortam yalnızca `main` dalına açık.

## Derleme numarası iki mağazada aynı

Derleme numarası, `main` dalındaki birinci ebeveyn commit sayısına 1000 eklenerek bulunuyor. Android'deki `versionCode` da aynı formülle hesaplanıyor.

Böylece aynı commit, Play'de ve TestFlight'ta aynı numarayı taşıyor. Bir hata raporu geldiğinde hangi koddan söz ettiğimi bilmem için tek bir sayı yetiyor.

## fastlane yok

iOS yayını denince akla ilk fastlane geliyor. Kullanmadım.

Yalnızca Xcode'un kendi araçları var: `xcodebuild` ve `xcrun`. Üçüncü taraf bir yükleme Action'ı da yok. Her yeni araç, tedarik zincirinde bir halka daha demek.

İmzayı Xcode'un otomatik, bulutta yönetilen dağıtım sertifikasına bıraktım. Sertifika ve profil runner'a kalıcı olarak yazılmıyor.

## Yetkiler tuzağı

En çok vakit aldığım yer burası oldu.

İmzasız bir arşivde yetkiler (entitlements) yok. Dışa aktarım sırasında da kendiliğinden eklenmiyorlar. Sonuç: imzalı, yüklenmiş, ama Apple ile girişi ya da push'u çalışmayan bir uygulama.

Çözümü iki adıma böldüm. `arsiv` işi uygulamayı sertifikasız olarak imzalayıp yetki dosyasını arşive işliyor. `yukle` işi ise yüklemeden önce, imzalı uygulamada beklenen her yetkinin aynı değerle bulunduğunu denetliyor.

Bir yetki eksikse yükleme yapılmıyor. Yetkisi eksik bir derleme TestFlight'a hiç ulaşmıyor.

## Anahtarın rolü

İlk denemede App Manager rolündeki bir anahtarla imzalamaya çalıştım. Bulut imzası buna izin vermedi; Admin rolü gerekiyormuş.

Admin anahtarı geniş bir yetki. Bu yüzden hasarı sınırlamaya odaklandım: anahtar yalnızca o ortamda, yalnızca `main`'den, yalnızca üçüncü taraf kodu çalıştırmayan işte.

## Cihazsız doğrulama

Simülatörde doğrulanabilen her şey CI'da. Her PR'da imzasız bir simülatör derlemesi alınıyor ve Swift testleri çalışıyor.

Push, kamera, uygulama bütünlüğü gibi simülatörde tam çalışmayan şeyler yalnızca TestFlight'taki gerçek bir cihazda doğrulanabiliyor. Her aşamanın iş kaydında, dahili test kullanıcısının izleyeceği kısa bir kontrol listesi var.

Çökme kayıtları için ayrı bir paket eklemedim. dSYM dosyaları yüklemeyle App Store Connect'e gidiyor; TestFlight'ın kendi çökme kayıtları yetiyor.

## Aşama aşama

iOS'u tek seferde değil, aşamalarla getiriyorum. Önce derlenen ve açılan bir uygulama, sonra yetenekler tek tek: Apple ile giriş, push, Universal Links, uygulama bütünlüğü, uçtan uca şifreleme.

İlk derlemeler yalnızca dahili test kullanıcılarına gidiyor; onlar Apple incelemesi beklemiyor. Harici test ve App Store için Apple ile girişin hazır olması şart: Apple, üçüncü taraf girişi sunan uygulamalardan kendi girişini de istiyor.

## Geriye kalan

Mac almam gerekmedi.

Test için bir iPhone'a ihtiyacım var. O da benim cebimde olmak zorunda değil.
