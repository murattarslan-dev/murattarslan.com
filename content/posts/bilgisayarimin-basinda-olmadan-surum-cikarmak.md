---
title: "Bilgisayarımın başında olmadan sürüm çıkarmak"
slug: bilgisayarimin-basinda-olmadan-surum-cikarmak
date: 2026-09-01
description: "Tag ile tetiklenen pipeline, iki ayrı runner ve telefondan yönlendirdiğim bir agent. Geliştirmeden testçinin cihazına uzanan akışı nasıl kurduğum."
cover: /assets/covers/bilgisayarimin-basinda-olmadan-surum-cikarmak.jpg
cover_alt: "Claude Code'dan GitLab CI'a, oradan Firebase App Distribution'a uzanan akış: otonom kod üretimi, build / test / deploy adımları ve testçilere dağıtım"
tags: [ci-cd, agent, mobil]
---

Mobil CI/CD yazısında tag ile otomatikleştirmeyi hiç denemediğimi, seri bittiğinde bir bakacağımı yazmıştım.

Baktım. Sonra o parça, beklemediğim başka bir parçayla birleşti ve ortaya kurmayı planlamadığım bir akış çıktı.

Bu yazı bir tutorial değil. Ne yaptığımı ve şu an nasıl çalıştığını anlatıyorum.

## Eksik kalan yer: tag

Önceki yapıda merge'i de sürümü de insan başlatıyordu. Gerekçem şuydu: commit atmak geliştirmenin bittiği anlamına gelmiyor.

Gerekçe hâlâ aynı, ben yanlış sinyale bakıyormuşum. Commit "bu ara kaydı kaybetmeyeyim" demek, tag ise doğrudan "bu bitti" demek. Aradığım insan kararı zaten tag'in kendisiymiş.

Şu anki akış şöyle: bir tag geldiğinde unit testler koşuyor. Testler geçerse Android ve iOS için dev flavor ile release paketi hazırlanıyor ve ikisi de Firebase App Distribution üzerinden dağıtılıyor.

Testler geçmezse hiçbir şey dağıtılmıyor. Yani tag bir sürüm emri değil, sürüm talebi.

## Aynı pipeline, iki farklı makine

Unit testler ve Android dağıtımı Linux tabanlı bir Docker sunucuda koşuyor. iOS dağıtımı ise kendi bilgisayarımda hazırladığım VM runner'da.

Dışarıdan tek bir akış gibi görünüyor ama iki ayrı dünyada iş yapılıyor. Bunun pratikteki karşılığı şu: tag'i atan kişinin hangi işin nerede koştuğunu bilmesi gerekmiyor.

Zaten CI'dan beklediğim şey de tam olarak buydu. Bilmem gereken şeylerin listesini kısaltmak.

## Firebase tarafı

Üç işi de Firebase üstleniyor:

- Bildirim için FCM
- Exception takibi için Crashlytics
- Dağıtım için App Distribution

Her iki platform da bu üçüyle tam entegre çalışıyor. Yakında Analytics'i de bağlayıp uygulamadaki event'lerin gerçekten kullanılıp kullanılmadığını izlemeyi planlıyorum.

Buradaki tercih tek tek en iyi aracı seçmek değildi. Dağıtım, çökme kaydı ve bildirim aynı yerde durunca, "bu sürüm ne zaman çıktı" ile "bu sürümde ne patladı" arasındaki bağı ayrıca kurmam gerekmiyor.

## Sistem promptu olarak CLAUDE.md

Claude Code, proje kök dizinindeki `CLAUDE.md` dosyasını sistem promptu olarak alıyor.

Ben de mimariyi, yapılması ve yapılmaması gerekenleri, kod yazma stillerini ayrı ayrı md dosyalarına yazdım. `CLAUDE.md` bu dosyalara referans veriyor. Yani tek bir dev prompt yok; birbirine bağlı, sınırı belli küçük dosyalar var.

Bu ayrımın sebebini önceki yazıda anlatmıştım: uzun ve kapsamlı bir prompt modelin gözünde tek bir iş oluyor ve o işin ne zaman bittiğine kendisi karar veriyor.

En kritik kural ise şu: inisiyatif alma, sor.

Önceki yazıdaki `MockRepositoryImpl` örneği tam olarak bu yüzden sorun oluyordu. Agent söylemediğim şeyi kendi kafasına göre tamamlıyordu. Kuralı prompt'a yazınca o davranış ortadan kalktı. Artık geliştirmeyi tek başına şekillendirmiyor, bana sorup aldığı cevaba göre ilerliyor.

## Telefondan bağlanmak

VS Code için Anthropic'in hazırladığı bir Claude Code eklentisi var. Üstelik bu eklenti mobil uygulamadan remote control ile prompt alabiliyor.

Bu bağlantı sistemi o kadar fütüristik bir hâle getirdi ki, kurarken kendime sürekli aynı soruyu sordum: sahiden oluyor mu?

Oluyor.

## Şu anki akış

Bir geliştirme gerektiğinde telefondan bir session açıp ne istediğimi basitçe anlatıyorum.

Claude, sistem promptundaki kurallar gereği inisiyatif almadan soruyor. Ben de bir arkadaşımla mesajlaşır gibi cevaplıyorum. Geliştirme, o mesajlaşmanın içinde şekilleniyor.

Kod benim bilgisayarımda yazılıyor. Claude Code uygulamayı kablosuz şekilde bilgisayarıma bağlı olan telefonumda açıyor, ben ekranda kontrol edip gerekli yerlerde düzeltme istiyorum.

Geliştirme tamamlandığında Claude Code bir tag ile push atıyor. Sonrası yazının başında anlattığım pipeline.

Yani telefondan verdiğim yönlendirmelerle bilgisayarım sıfırdan geliştirme yapıp testçiye sürüm çıkarabiliyor.

Somut karşılığı şu: eskiden iki günümü alan bir iş artık iki saatte bitiyor. Üstelik o iki saat boyunca başka işlerime yoğunlaşabiliyorum.

Yani kazanç sadece sürenin kısalması değil, o sürenin bana kalması.

## Geriye kalan tek şart

Bu akışta bilgisayarımın başında olmam gerekmiyor. Tek şart aynı ağda olmak.

O şart da geliştirme için değil. Aynı ağda olmam sadece uygulamayı kendi telefonumda test edebilmek için gerekli; geliştirmenin kendisinin buna ihtiyacı yok.

Önceki yazıda tag otomasyonu için "bu, çözemediğim bir eksik değil, ertelediğim bir karar" demiştim. Ertelediğim şey bir pipeline adımı değilmiş, zincirin son halkasıymış.

Yaptığım iş de değişti. Eskiden kodu ben yazıyordum. Okunabilir olsun, aynı işi yapan iki fonksiyon oluşmasın diye gereken araştırmayı da ben yapıyordum.

Artık bunları agent hallediyor. Bana ne istediğimi söylemek kalıyor.

Onun için de bir yerde oturuyor olmam gerekmiyor.
