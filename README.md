# Teknik Teklif Oluşturucu

Web sitesi projeleri için **paket, sayfa sayısı, ek hizmet ve teslim hızına göre anlık fiyat ve süre teklifi** üreten, bağımlılıksız tek sayfalık bir araç. Freelance / web stüdyosu teklif hazırlama sürecini hızlandırmak ve teklif mantığının test edilebilir olduğunu göstermek için hazırlandı.

## Ne gösteriyor?

- **Vanilla HTML/CSS/JS** ile bağımlılıksız arayüz (framework, CDN, build adımı yok)
- Hesaplama mantığının arayüzden ayrı, saf fonksiyonlar olarak yazılması (`hesaplama.js`)
- Aynı mantığın **tarayıcıda** `globalThis.TeklifHesaplama`, **Node.js'te** `module.exports` olarak paylaşılması
- `node --test` ile 16 birim testi: fiyat, KDV (%20), aciliyet çarpanı, ek sayfa, süre yuvarlama, hata durumları
- Türkçe para biçimlendirme (`1.234,50 TL`) ve kopyalanabilir teklif metni
- Responsive tasarım, yazdırma / PDF görünümü ve klavye erişilebilirliği

## Proje yapısı

```text
teknik-teklif-olusturucu/
├── index.html              # Arayüz + CSS + arayüz etkileşimleri (tek dosya)
├── hesaplama.js            # Saf hesaplama mantığı (tarayıcı + Node.js uyumlu)
├── package.json            # test ve yerel sunucu scriptleri
└── tests/
    └── hesaplama.test.js   # 16 birim testi (node:test + node:assert)
```

## Nasıl çalıştırılır?

**Arayüz için:** `index.html` dosyasını doğrudan tarayıcıda açmanız yeterli (harici istek yok).

İsteğe bağlı olarak yerel sunucu ile:

```bash
npm start
# http://localhost:8080
```

**Testler için:** Node.js 20+

```bash
node --test tests/
# veya
npm test
```

## Fiyat mantığı

| Bileşen | Kural |
|---|---|
| Paket | Tanıtım **7.500 TL** (1 sayfa, 5 gün), Kurumsal **14.000 TL** (5 sayfa dahil, 10 gün), E-Ticaret **28.000 TL** (5 sayfa dahil, 15 gün) |
| Ek sayfa | Kurumsalda sayfa başına **1.500 TL**, E-ticarette **1.800 TL**; tanıtım paketi her zaman 1 sayfa |
| Ek sayfa süresi | Her ek sayfa +0,25 gün; ek hizmetler kendi sürelerini ekler |
| Ek hizmetler | Teklif formu 1.250 TL, blog 3.500 TL, çoklu dil 4.500 TL, SEO 2.500 TL, rezervasyon 4.000 TL, üyelik 5.500 TL, içerik düzenleme 2.000 TL, logo 3.500 TL, 3 ay bakım 3.000 TL |
| Hızlı teslim | Fiyat **×1,25**, tahmini süre **×0,75** (yukarı yuvarlanır) |
| KDV | Tüm ara toplam üzerinden **%20** |
| Yuvarlama | Fiyat ve KDV 2 ondalık basamağa yuvarlanır; süre tam iş gününe yukarı yuvarlanır |
| Revizyon | Pakete göre 2 / 3 / 4 hak (bilgilendirme amaçlı) |

Örnek: *Kurumsal, 8 sayfa* → 14.000 + 3 × 1.500 = 18.500 TL + %20 KDV = **22.200 TL**, tahmini **11 iş günü**.

## Test durumu

`node --test tests/` → **16 test / 16 başarılı** (Node.js 26.15.0, ~0,1 sn).

Test edilen davranışlar:

- Paket taban fiyatı, KDV ve süre hesapları
- Tanıtım paketinde sayfa sayısının 1'e sabitlenmesi
- Kurumsal ve e-ticaret paketlerinde farklı ek sayfa birim fiyatı
- Ek hizmetlerin fiyat ve süreye eklenmesi, mükerrer ek hizmetin bir kez sayılması
- Hızlı teslimin fiyatı +%25 artırıp süreyi ×0,75 yapması
- Ondalık kuruşların doğru yuvarlanması
- Geçersiz paket / aciliyet / ek hizmet / sayfa değerlerinde `RangeError` ve `TypeError`
- Türkçe para biçimlendirme
- Teklif metninin müşteri adı ve tüm kalemleri içermesi
- Tüm paket × ek hizmet kombinasyonlarının hatasız hesaplanması

## Geliştirme fikirleri

- Fiyat listesini `fiyatlar.json` benzeri ayrı bir veri dosyasından okuma
- İskonto, peşin ödeme ve taksit seçenekleri
- Teklif numarası ve geçerlilik tarihi ile PDF dışa aktarma
- Müşteri bilgilerini kaydedip geçmiş teklifleri `localStorage`'da listeleme
- GitHub Pages üzerinde canlı demo
