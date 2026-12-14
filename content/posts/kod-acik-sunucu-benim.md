---
title: "Kod açık, sunucu benim: Tayfam'da GitLab modeli"
slug: kod-acik-sunucu-benim
date: 2026-10-29
description: "Tayfam'ın kodunu MIT lisansıyla açtım. Kendi sunucunda ücretsiz çalıştırabilirsin, ücret yalnızca benim işlettiğim sunucu için."
cover: /assets/covers/kod-acik-sunucu-benim.jpg
cover_alt: "Açık kaynak ve barındırma modeli: public repo ve MIT lisansı, MIT ile AGPL karşılaştırması, ücretli barındırma ve lisans dışında kalan ad ve logo"
tags: [açık-kaynak, lisans, güvenlik]
---

Tayfam, kulüplerin ve arkadaş gruplarının etkinlik, duyuru, soru cevap ve sohbet uygulaması. Hobi olarak başladım; fikir, tanıdığım bir klasik otomobil kulübünün ihtiyacından çıktı.

Başta iki repoyu da private tutmayı planlıyordum. Sonra fikrimi değiştirdim: API de istemci de public ve MIT lisanslı.

## Neden private değil

İlk sebep pratikti. Private repoda dal koruması için ücretli plan gerekiyor. Ajanlarla çalışan bir düzende `main`'i korumasız bırakmak istemiyordum.

Asıl sebep ise şuydu: kodu gizli tutarak koruduğum bir şey yoktu. Değerli olan kod değil, işleyen bir sunucu ve onun üstündeki topluluk.

## Neden MIT, neden AGPL değil

AGPL'yi ciddi düşündüm. Biri kodu alıp kapalı bir ticari kopya çıkarmak isterse onu caydırır.

Ama ben kodun serbestçe kullanılmasını istiyorum. Bir kulüp Tayfam'ı kendi sunucusunda çalıştırmak isterse önünde lisans engeli olmasın.

Bir istisna var. İstemcideki uçtan uca şifreleme, Signal'in AGPL 3.0 lisanslı kütüphanesini kullanıyor. Kodum MIT olsa da dağıtılan uygulama paketi o lisansa tabi.

## Para neyle kazanılacak

GitLab'ın yaptığı gibi: kod ücretsiz, işletilen hizmet ücretli.

İsteyen Tayfam'ı kendi sunucusunda, bedava çalıştırabilir. Ücret yalnızca benim işlettiğim sunucuyu kullananlar için olacak. Neyi ve nasıl ücretlendireceğime henüz karar vermedim.

Bir şeyi açıkça ayırdım: "Tayfam" adı ve logosu lisansın kapsamında değil. Kod herkesin, marka benim.

## Public repo neyi değiştirdi

Kodu açmak, güvenlik konusundaki tembelliklerimi de açığa çıkardı. Bazı kurallar zorunlu hale geldi:

- **Repoya ve geçmişine hiçbir gizli bilgi girmez.** GitHub secret scanning ve push protection açık. SOPS ile şifrelenmiş secret'lar repoda durabilir, özel anahtar asla.
- **Güvenlik gizliliğe dayanmaz.** Yönetim panelinin adresi ADR'lerde açıkça yazıyor. Onu koruyan şey adresin bilinmemesi değil, önündeki erişim katmanı ve token.
- **CI yalnızca `pull_request` olayıyla çalışır.** Fork'tan gelen PR'lar yazma yetkisi ya da secret görmez. `pull_request_target` kullanılmaz, kendi makinemde çalışan runner'lar da kullanılmaz.
- **Açıklar herkese açık issue ile değil, `SECURITY.md`'deki yolla, özel olarak bildirilir.**

Bunların hiçbiri sadece açık kaynak için gerekli değil. Ama private repo, bunları ertelemek için iyi bir bahane oluyordu.

## Kararlar da açık

Kodla birlikte karar kayıtları da public. Bir yapının neden öyle olduğunu merak eden, `docs/adr/` klasöründe gerekçesini ve değerlendirdiğim alternatifleri okuyabilir.

Bu blogun bir karar günlüğü olmasının sebebi de aynı. Kararı yazmak, onu bir kez daha düşünmek demek.

## Geriye kalan

Kodun açık olması kimsenin onu kullanacağı anlamına gelmiyor.

Ama biri kullanmak isterse, tek yapması gereken repoyu klonlamak.
