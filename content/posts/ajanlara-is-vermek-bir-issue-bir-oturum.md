---
title: "Ajanlara iş vermek: bir issue, bir oturum, bir PR"
slug: ajanlara-is-vermek-bir-issue-bir-oturum
date: 2026-10-03
description: "İşi küçük issue'lara bölüp her birini ayrı bir ajan oturumuna vermek, kuralları sohbete değil repoya yazmak."
cover: /assets/covers/ajanlara-is-vermek-bir-issue-bir-oturum.jpg
cover_alt: "Ajanlara iş dağıtma akışı: iş paketi olarak issue, her issue için ayrı alt oturum, PR şablonu, mimari oturumunun incelemesi ve hassas alanlarda insan onayı"
tags: [agent, github, mimari]
---

En büyük model yazısında küçük ve net görevlerin, geniş promptlardan daha iyi sonuç verdiğini yazmıştım.

O yazı bir gözlemdi. Yeni bir projeye başlarken bunu bir kurala çevirmem gerekti.

## Sohbet unutur, repo unutmaz

İlk hatam, kararları sohbette bırakmaktı. Uzun bir oturumda bir şey konuşuluyor, iki saat sonra açılan yeni oturum o konuşmayı hiç görmemiş oluyor.

Şimdi her kararın bir dosyası var. Her repoda üç şey duruyor:

- `CLAUDE.md`: kodlama kuralları, klasör yapısı, güvenlik ilkeleri, test beklentileri.
- `ARCHITECTURE.md`: sisteme kısa bir bakış ve kararlara bağlantılar.
- `docs/adr/`: gerekçeli karar kayıtları. Kararı değiştiren her PR ya yeni bir ADR ekliyor ya da eskisini "yerine geçildi" diye işaretliyor.

Ajan bir şeyi hatırlamak zorunda değil. Okuması yetiyor.

## İş paketi: bir issue

Mimariyi küçük parçalara bölüyorum. Her parça bir GitHub issue'su.

Issue şablonu beş başlık soruyor: amaç, kapsam (kapsam dışı olanlar dahil), kabul kriterleri, ilgili kararlar ve hassas alan olup olmadığı.

En çok işe yarayan başlık "kapsam dışı" oldu. Ajana neyi yapmayacağını söylemek, ne yapacağını söylemek kadar önemli.

## Bir oturum, tek bir issue

Her alt oturum yalnızca bir issue alıyor. Kodu ve testleri yazıyor, issue'ya bağlı bir PR açıyor.

İşleri bölerken tek bir şeye dikkat ediyorum: iki ajan aynı dosyalara dokunmasın. Bir issue başka bir issue'nun ortasına düşüyorsa, ikisini birleştiriyor ya da sıraya koyuyorum.

Bir ajanın kafası karışırsa zarar o issue'yla sınırlı kalıyor.

## PR şablonu ajanı sorgulatıyor

PR açmak bir formu doldurmak demek. Şablon şunları istiyor:

- İlgili ADR'ler ve değişikliğin bir kararla çelişip çelişmediği.
- Test kanıtı.
- "Ele geçirilirse" sorusu: bu cihaz ya da oturum ele geçirilirse, bu değişiklik yüzünden saldırgan neye ulaşır?
- Kısa bir güvenlik kontrol listesi.

Ajan bu soruları cevaplarken kendi işini ikinci kez okumuş oluyor. Benim inceleme yükümün bir kısmı daha PR açılırken bitiyor.

## İnceleyen de bir ajan

PR'ları uzun süre yaşayan bir "mimari oturumu" inceliyor. Hafızasına değil, repodaki ADR'lere ve `CLAUDE.md`'ye bakıyor.

Rutin PR'ları CI yeşilse kendisi birleştiriyor. Kimlik doğrulama, yetki kontrolleri, migration'lar ve dağıtım yapılandırması gibi hassas alanlara dokunan PR'larda ise inceleme yorumunu yazıp bana haber veriyor. Onları ben birleştiriyorum.

`main` dalı bir kural setiyle korunuyor: doğrudan push yok, CI geçmeden birleştirme yok. Onay zorunluluğu koymadım, çünkü tek geliştiriciyim.

Bu kural seti dışarıdan gelene karşı değil. Ajanlara ve hatalara karşı.

## Paralel değil, sıralı

Başta mümkün olduğunca çok ajanı aynı anda çalıştırmak istedim. Vazgeçtim.

Aynı anda yalnızca birkaç oturum açık. Acelem yok, token'ım sınırlı ve sıralı ilerleyen işlerde çakışma neredeyse hiç olmuyor.

## Geriye kalan

Ajan kod yazıyor, test yazıyor, PR açıyor, inceliyor, birleştiriyor.

Ne yapılacağına ve neyin hassas olduğuna karar veren hâlâ benim. Ajan bana erişim sağlıyor, fikir değil.
