"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  KDV_ORANI,
  PAKETLER,
  EK_HIZMETLER,
  teklifHesapla,
  paraFormatla,
  teklifMetniOlustur
} = require("../hesaplama.js");

test("KDV oranı %20 sabittir", () => {
  assert.equal(KDV_ORANI, 0.2);
});

test("Tanıtım paketi taban fiyat, KDV ve süre", () => {
  const h = teklifHesapla({ paket: "tanitim" });
  assert.equal(h.araToplam, 7500);
  assert.equal(h.kdv, 1500);
  assert.equal(h.genelToplam, 9000);
  assert.equal(h.tahminiGun, 5);
  assert.equal(h.sayfaSayisi, 1);
  assert.equal(h.revizyon, 2);
  assert.equal(h.kalemler.length, 1);
});

test("Tanıtım paketinde sayfa sayısı her zaman 1'e sabitlenir", () => {
  const h = teklifHesapla({ paket: "tanitim", sayfaSayisi: 9 });
  assert.equal(h.sayfaSayisi, 1);
  assert.equal(h.ekSayfaAdedi, 0);
  assert.equal(h.genelToplam, 9000);
});

test("Kurumsal pakette 5 sayfa dahil, ek sayfalar ücretlendirilir", () => {
  const h = teklifHesapla({ paket: "kurumsal", sayfaSayisi: 8 });
  assert.equal(h.ekSayfaAdedi, 3);
  // 14000 + 3*1500 = 18500 -> KDV 3700 -> 22200
  assert.equal(h.araToplam, 18500);
  assert.equal(h.kdv, 3700);
  assert.equal(h.genelToplam, 22200);
  // 10 gun + 3*0.25 = 10.75 -> 11 is gunu
  assert.equal(h.tahminiGun, 11);
});

test("Kurumsal pakette 5 sayfa veya altı ek sayfa üretmez", () => {
  const h = teklifHesapla({ paket: "kurumsal", sayfaSayisi: 3 });
  assert.equal(h.ekSayfaAdedi, 0);
  assert.ok(h.kalemler.every((k) => k.kod !== "ek-sayfa"));
  // Taban süre yine de 10 gün
  assert.equal(h.tahminiGun, 10);
});

test("E-ticaret paketi ek sayfalarda farklı birim fiyat kullanır", () => {
  const h = teklifHesapla({ paket: "eticaret", sayfaSayisi: 7 });
  // 28000 + 2*1800 = 31600
  assert.equal(h.araToplam, 31600);
  assert.equal(h.kdv, 6320);
  assert.equal(h.genelToplam, 37920);
});

test("Ek hizmetler fiyata ve süreye eklenir", () => {
  const h = teklifHesapla({
    paket: "kurumsal",
    sayfaSayisi: 5,
    ekler: ["iletisim-formu", "blog", "bakim"]
  });
  // 14000 + 1250 + 3500 + 3000 = 21750
  assert.equal(h.araToplam, 21750);
  assert.equal(h.kdv, 4350);
  assert.equal(h.genelToplam, 26100);
  // 10 + 0.5 + 2 + 0 = 12.5 -> 13 gün
  assert.equal(h.tahminiGun, 13);
  assert.deepEqual(h.ekler, ["iletisim-formu", "blog", "bakim"]);
});

test("Aynı ek hizmet iki kez verilirse bir kez ücretlendirilir", () => {
  const h = teklifHesapla({ paket: "tanitim", ekler: ["seo", "seo"] });
  assert.equal(h.araToplam, 7500 + 2500);
  assert.deepEqual(h.ekler, ["seo"]);
});

test("Hızlı teslim fiyatı +%25 artırır, süreyi 0,75 ile çarpar (yukarı yuvarlanır)", () => {
  const h = teklifHesapla({ paket: "kurumsal", aciliyet: "hizli" });
  // 14000 * 1.25 = 17500; KDV 3500; toplam 21000
  assert.equal(h.araToplam, 17500);
  assert.equal(h.genelToplam, 21000);
  // 10 * 0.75 = 7.5 -> 8 gün
  assert.equal(h.tahminiGun, 8);
  assert.ok(h.kalemler.some((k) => k.kod === "aciliyet"));
});

test("Hızlı teslim + ek hizmet birlikte doğru hesaplanır", () => {
  const h = teklifHesapla({
    paket: "tanitim",
    ekler: ["seo", "rezervasyon"],
    aciliyet: "hizli"
  });
  // 7500 + 2500 + 4000 = 14000; +%25 = 17500; KDV 3500; toplam 21000
  assert.equal(h.araToplam, 17500);
  assert.equal(h.genelToplam, 21000);
  // (5 + 1 + 2) * 0.75 = 6 gün
  assert.equal(h.tahminiGun, 6);
});

test("Ondalık kuruşlar KDV ve toplamda doğru yuvarlanır", () => {
  // Tanıtım + iletisim-formu = 8750; hizli: 8750*1.25 = 10937.50; KDV 2187.50; toplam 13125
  const h = teklifHesapla({ paket: "tanitim", ekler: ["iletisim-formu"], aciliyet: "hizli" });
  assert.equal(h.araToplam, 10937.5);
  assert.equal(h.kdv, 2187.5);
  assert.equal(h.genelToplam, 13125);
});

test("Sayfa sayısı 1'in altına inerse 1'e yükseltilir; ondalık aşağı yuvarlanır", () => {
  assert.equal(teklifHesapla({ paket: "kurumsal", sayfaSayisi: 0 }).sayfaSayisi, 1);
  assert.equal(teklifHesapla({ paket: "kurumsal", sayfaSayisi: 6.9 }).sayfaSayisi, 6);
});

test("Geçersiz paket, aciliyet, ek hizmet ve sayfa değerleri hata verir", () => {
  assert.throws(() => teklifHesapla({ paket: "yok" }), RangeError);
  assert.throws(() => teklifHesapla({ paket: "tanitim", aciliyet: "super" }), RangeError);
  assert.throws(() => teklifHesapla({ paket: "tanitim", ekler: ["bilinmeyen"] }), RangeError);
  assert.throws(() => teklifHesapla({ paket: "tanitim", sayfaSayisi: "abc" }), TypeError);
  assert.throws(() => teklifHesapla(null), TypeError);
});

test("paraFormatla Türkçe binlik ve kuruş biçimi üretir", () => {
  assert.equal(paraFormatla(0), "0,00 TL");
  assert.equal(paraFormatla(1234.5), "1.234,50 TL");
  assert.equal(paraFormatla(1234567.8), "1.234.567,80 TL");
  assert.equal(paraFormatla(5), "5,00 TL");
});

test("teklifMetniOlustur müşteri adı ve tüm kalemleri içerir", () => {
  const h = teklifHesapla({ paket: "kurumsal", sayfaSayisi: 6, ekler: ["seo"] });
  const metin = teklifMetniOlustur(h, "Ayşe Hanım");
  assert.match(metin, /Merhaba Ayşe Hanım,/);
  assert.match(metin, /Kurumsal \/ Çok Sayfa/);
  assert.match(metin, /Sayfa sayısı: 6/);
  assert.match(metin, /Temel SEO kurulumu: 2\.500,00 TL/);
  assert.match(metin, /Genel toplam: 21\.600,00 TL/);
});

test("Tüm paket ve ek hizmetler için hesaplama hata vermez", () => {
  for (const paket of Object.keys(PAKETLER)) {
    for (const ek of Object.keys(EK_HIZMETLER)) {
      const h = teklifHesapla({ paket, sayfaSayisi: 7, ekler: [ek], aciliyet: "hizli" });
      assert.equal(typeof h.genelToplam, "number");
      assert.ok(h.genelToplam > 0);
      assert.ok(h.tahminiGun >= 1);
    }
  }
  for (const paket of Object.keys(PAKETLER)) {
    const izinsiz = teklifHesapla({ paket, sayfaSayisi: 2 });
    assert.ok(izinsiz.genelToplam > 0);
  }
});
