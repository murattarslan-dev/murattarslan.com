---
title: "En büyük model, en iyi sonuç değil"
slug: en-buyuk-model-en-iyi-sonuc-degil
date: 2026-08-23
description: "Tek kompleks modele her şeyi yüklemek mi, işi mikro parçalara bölüp küçük modelle koşturmak mı? Maliyet, hız, yönetim ve okunabilirlik ekseninde kendi pratiğim."
cover: /assets/covers/en-buyuk-model-en-iyi-sonuc-degil.jpg
cover_alt: "Tek kompleks LLM ile işi bölüşmüş basit agent'ların karşılaştırması: maliyet, yanıt süresi, yönetim zorluğu ve ölçeklenebilirlik eksenleri"
tags: [llm, agent, mimari]
---

Bugünlerde kod yazma, araştırma, rapor çıkarma ve seçenek sunma işlerini agent'lar yapıyor. Ben bu sırada mimariyi kurguluyorum ve agent çalışırken yanlış yaptığında müdahale edebilmek için takip ediyorum.

Bu yazı, o takibin neden gerekli olduğu ve neden en büyük modele tek prompt'la her şeyi vermediğim üzerine.

Kabaca iki yaklaşım var: tek bir kompleks modele işin tamamını yüklemek, ya da işi küçük ve sınırı belli parçalara bölüp her parçayı ayrı ayrı koşturmak. İkisini de denedim; ikincisinde kaldım.

Baştan söyleyeyim: büyük modeller gerçekten çok iyi. Kapsamlı bir tek prompt ile bir MVP bile çıkarabilirler. Teknik bilgisini konuşturmak istemeyen ya da teknik bilgisine güvenmeyen biri, token'ı gözden çıkarıp kapsamlı ürünler çıkarmaya pekâlâ devam edebilir. İtirazım modelin kapasitesine değil.

## Agent neyi optimize ediyor?

Agent çalışan bir sistem kurmak istiyor. Onun gözünde başka hiçbir şeyin önemi yok.

Somut bir örnek: bir `MockRepositoryImpl` sınıfı hazırlatıp anlık olarak UI'ı görmek istiyorum. Bunu açıkça söylemezsem agent o repository'i doğrudan endpoint'lere bağlayıp geçecek. Ürettiği kod yanlış değil — ama benim bulunduğum aşamaya ait değil.

Performans optimizasyonu, güvenlik kriterleri, "şu an hangi aşamadayım" bilgisi... Bunların hiçbiri agent'ın başarı kriterinde yok. Onun için tek bir eşik var: çalışıyor mu?

Çoğu zaman bu eşik yeterli. Yetmediği yerde ise agent farkı göremiyor, çünkü göremeyeceği şekilde kurgulanmış.

## Tek prompt neden çalışmıyor?

En kompleks modele tüm işi tek prompt ile versem, görevlerin yarısına bakmıyor bile. Genellikle birkaç görevi tamamladığında işinin bittiğini düşünüyor.

Buradaki darboğaz modelin zekâsı değil, görev tanımının netliği. Uzun ve kapsamlı bir prompt, modelin gözünde tek bir iş; o işin ne zaman bittiğine de kendisi karar veriyor.

Bu yüzden işleri mikro parçalara bölüyorum. Her parça tek başına anlaşılır, tek başına bitirilebilir ve bittiği tartışmasız belli oluyor. Bu şekilde en küçük modelle bile harika işler çıkıyor.

Aradaki fark sadece kalitede de değil. En büyük modeli kullandığım dönemde token limitim iki saatte biterdi. Şu an daha küçük bir modele aynı işi aynı sürede yaptırıyorum ve limitim bitmeye yaklaşmıyor bile.

Ortaya çıkan şey de aynı ürün değil: biri çalışıyor, diğeri çalışıyor *ve* okunabiliyor.

Kendi pratiğimde iki yaklaşımın farkı şuraya oturuyor:

| | Tek kompleks model | İşi bölüp küçük model |
|---|---|---|
| Token | İki saatte limit doluyordu | Limite yaklaşmıyorum |
| Görev tamamlama | Yarısına bakmadan "bitti" diyor | Her parçanın bittiği tartışmasız |
| Bağlam | Codebase'i her seferinde yeniden keşfediyor | Parçanın sınırı baştan belli |
| Çıktı | Çalışıyor | Çalışıyor ve okunabiliyor |

Bunu yapan tek kişi olmadığımı da düşünüyorum.

## "Madem bölmek iyi, en iyi bölücüye böldürsene"

Haklı bir soru. Kapsamlı bir tek prompt verip büyük modele bu işi parçalatabilir, hatta her parçayı eş zamanlı geliştirtebilirim. Teknik olarak mümkün ve muhtemelen daha hızlı biter.

Tercih etmiyorum. Çünkü yaygın bilinenin aksine işler çoğu zaman başladığı gibi bitmiyor.

En başta kusursuz bir plan arayışıyla vakit kaybetmek yerine, basit bir iskelet üzerinde başlayıp iş ilerledikçe şekillenmesinden yanayım. Kusursuz yapı, planlanarak değil, kusurların yaşanarak bulunması ve çözülmesi sonucunda oluşuyor.

Bu, mimariyi neden devretmediğimin de gerçek sebebi. Mesele agent'ın mimari kuramaması değil — devredilecek net bir plan zaten yok. Plan iş ilerledikçe oluşuyor ve o oluşumun içinde olmam gerekiyor.

## Agent'ta olmayan: bağlam

Agent bazen basit bir sorunun cevabını bulabilmek için tüm codebase'i gezmek istiyor. O sırada durdurup aradığı cevabı veriyorum, böylece fazladan token harcamasına engel oluyorum.

Burada olan şey token tasarrufundan fazlası. Agent projeyi her seferinde sıfırdan keşfediyor; bende ise projenin haritası zaten var. İşi mikro parçalara bölebilmemi sağlayan şey de bu harita — hangi parçanın nerede biteceğini bilmek, mimariyi bilmek demek.

Rolüm tam olarak bu farkın üzerine kuruluyor.

## Büyük model hiç mi gerekmiyor?

Gerekiyor. Sınırı belirsiz, keşif gerektiren işlerde — "bu davranışın sebebi nerede", "bu tasarımın alternatifleri neler" gibi — geniş bakış işe yarıyor. Orada zaten bölünecek net bir görev yok; olsaydı bölerdim.

Ayırt etmek için kendime tek bir soru soruyorum: bu işin bittiğini nasıl anlayacağım? Cevabı net veremiyorsam iş henüz bölünmeye hazır değil, önce büyük modelle konuşup netleştiriyorum. Cevap netse, bölünmüş hâli her seferinde hem daha ucuza hem daha temiz çıkıyor.

## Peki neden bu kadar uğraşıyorum?

Günümüzde herkes agent kullanıyor, kullanmayanı dövüyorlar zaten. Agent kullandıktan sonra da kod okunabilir olmasa ne olur ki, nasılsa kimse okumayacak(!)

İşte tam bu noktada tüm işi agent'lara devretmeye karşı çıkıyorum.

Ölçeklenebilir, okunabilir, anlaşılabilir ve tahmin edilebilir bir mimari gerekiyor. Sadece "çalışsın" diye yazılmış bir kod bunların hiçbirini karşılamıyor.

Aradaki fark aslında zaman. Agent bugün çalışan kodu yazıyor. Ben altı ay sonra birinin açıp anlayacağı kodu istiyorum — ki o "biri" büyük ihtimalle yine ben olacağım.

Mock repository örneğindeki sorun da buydu: kodun yanlış olması değil, zamanın hesaba katılmaması.
