/*
 * Teklif hesaplama mantigi (bagimliliksiz).
 * Tarayicida globalThis.TeklifHesaplama, Node.js'de module.exports olarak yuklenir.
 */
(function (kok, fabrika) {
  if (typeof module === "object" && module.exports) {
    module.exports = fabrika();
  } else {
    kok.TeklifHesaplama = fabrika();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var KDV_ORANI = 0.2;
  var ACILIYET_FIYAT_CARPANI = 1.25;
  var ACILIYET_SURE_CARPANI = 0.75;

  var PAKETLER = {
    tanitim: {
      ad: "Tanıtım / Tek Sayfa",
      tabanFiyat: 7500,
      tabanGun: 5,
      dahilSayfa: 1,
      ekSayfaFiyati: 0,
      revizyon: 2,
      aciklama: "Tek sayfalık mobil uyumlu tanıtım sitesi, iletişim bölümü ve temel SEO."
    },
    kurumsal: {
      ad: "Kurumsal / Çok Sayfa",
      tabanFiyat: 14000,
      tabanGun: 10,
      dahilSayfa: 5,
      ekSayfaFiyati: 1500,
      revizyon: 3,
      aciklama: "5 sayfaya kadar kurumsal site; ek sayfalar ücretlendirilir."
    },
    eticaret: {
      ad: "E-Ticaret",
      tabanFiyat: 28000,
      tabanGun: 15,
      dahilSayfa: 5,
      ekSayfaFiyati: 1800,
      revizyon: 4,
      aciklama: "Ürün kataloğu, sepet ve ödeme akışı için başlangıç paketi."
    }
  };

  var EK_HIZMETLER = {
    "iletisim-formu": { ad: "Teklif formu ve WhatsApp yönlendirmesi", fiyat: 1250, gun: 0.5 },
    "blog": { ad: "Blog / haber modülü", fiyat: 3500, gun: 2 },
    "coklu-dil": { ad: "Çoklu dil desteği (2 dil)", fiyat: 4500, gun: 2 },
    "seo": { ad: "Temel SEO kurulumu", fiyat: 2500, gun: 1 },
    "rezervasyon": { ad: "Online randevu / rezervasyon", fiyat: 4000, gun: 2 },
    "uyelik": { ad: "Üyelik / müşteri girişi", fiyat: 5500, gun: 3 },
    "icerik": { ad: "Metin ve görsel düzenleme", fiyat: 2000, gun: 1.5 },
    "logo": { ad: "Logo ve temel marka kimliği", fiyat: 3500, gun: 2 },
    "bakim": { ad: "3 ay bakım ve destek", fiyat: 3000, gun: 0 }
  };

  var ACILIYETLER = {
    normal: { ad: "Normal teslim", fiyatCarpani: 1, sureCarpani: 1 },
    hizli: { ad: "Hızlı teslim (+%25)", fiyatCarpani: ACILIYET_FIYAT_CARPANI, sureCarpani: ACILIYET_SURE_CARPANI }
  };

  function paraFormatla(deger) {
    var yuvarlak = Math.round(Number(deger) * 100) / 100;
    var isaret = yuvarlak < 0 ? "-" : "";
    var mutlak = Math.abs(yuvarlak);
    var tam = Math.floor(mutlak);
    var kurus = Math.round((mutlak - tam) * 100);
    if (kurus === 100) {
      tam += 1;
      kurus = 0;
    }
    var tamMetin = String(tam).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    var kurusMetin = kurus < 10 ? "0" + kurus : String(kurus);
    return isaret + tamMetin + "," + kurusMetin + " TL";
  }

  function sayiYuvarla(deger, basamak) {
    var carpan = Math.pow(10, basamak);
    return Math.round(deger * carpan) / carpan;
  }

  function paketGecerliMi(paketAnahtari) {
    return Object.prototype.hasOwnProperty.call(PAKETLER, paketAnahtari);
  }

  function teklifHesapla(girdi) {
    if (!girdi || typeof girdi !== "object") {
      throw new TypeError("Teklif girdisi bir nesne olmalıdır.");
    }

    var paketAnahtari = girdi.paket || "tanitim";
    if (!paketGecerliMi(paketAnahtari)) {
      throw new RangeError("Bilinmeyen paket: " + paketAnahtari);
    }

    var aciliyetAnahtari = girdi.aciliyet || "normal";
    if (!Object.prototype.hasOwnProperty.call(ACILIYETLER, aciliyetAnahtari)) {
      throw new RangeError("Bilinmeyen aciliyet seçeneği: " + aciliyetAnahtari);
    }

    var paket = PAKETLER[paketAnahtari];
    var aciliyet = ACILIYETLER[aciliyetAnahtari];

    var istenenSayfa = girdi.sayfaSayisi === undefined || girdi.sayfaSayisi === null
      ? paket.dahilSayfa
      : Number(girdi.sayfaSayisi);
    if (!Number.isFinite(istenenSayfa)) {
      throw new TypeError("Sayfa sayısı sayısal olmalıdır.");
    }
    var sayfaSayisi = Math.max(Math.floor(istenenSayfa), 1);
    if (paketAnahtari === "tanitim") {
      sayfaSayisi = 1;
    }

    var ekAnahtarlari = Array.isArray(girdi.ekler) ? girdi.ekler : [];
    var benzersizEkler = [];
    ekAnahtarlari.forEach(function (anahtar) {
      if (typeof anahtar !== "string" || !Object.prototype.hasOwnProperty.call(EK_HIZMETLER, anahtar)) {
        throw new RangeError("Bilinmeyen ek hizmet: " + anahtar);
      }
      if (benzersizEkler.indexOf(anahtar) === -1) {
        benzersizEkler.push(anahtar);
      }
    });

    var kalemler = [];
    kalemler.push({
      kod: "paket:" + paketAnahtari,
      ad: paket.ad + " paketi",
      tutar: paket.tabanFiyat
    });

    var ekSayfaAdedi = Math.max(sayfaSayisi - paket.dahilSayfa, 0);
    if (ekSayfaAdedi > 0 && paket.ekSayfaFiyati > 0) {
      kalemler.push({
        kod: "ek-sayfa",
        ad: "Ek sayfa (" + ekSayfaAdedi + " × " + paraFormatla(paket.ekSayfaFiyati) + ")",
        tutar: ekSayfaAdedi * paket.ekSayfaFiyati
      });
    }

    var toplamGun = paket.tabanGun + ekSayfaAdedi * 0.25;
    benzersizEkler.forEach(function (anahtar) {
      var hizmet = EK_HIZMETLER[anahtar];
      kalemler.push({ kod: "ek:" + anahtar, ad: hizmet.ad, tutar: hizmet.fiyat });
      toplamGun += hizmet.gun;
    });

    var araToplam = kalemler.reduce(function (toplam, kalem) {
      return toplam + kalem.tutar;
    }, 0);

    var aciliyetFarki = 0;
    if (aciliyet.fiyatCarpani !== 1) {
      aciliyetFarki = sayiYuvarla(araToplam * (aciliyet.fiyatCarpani - 1), 2);
      kalemler.push({
        kod: "aciliyet",
        ad: aciliyet.ad,
        tutar: aciliyetFarki
      });
    }

    var araToplamAciliyetli = araToplam + aciliyetFarki;
    var kdv = sayiYuvarla(araToplamAciliyetli * KDV_ORANI, 2);
    var genelToplam = sayiYuvarla(araToplamAciliyetli + kdv, 2);

    return {
      paket: paketAnahtari,
      paketAdi: paket.ad,
      aciliyet: aciliyetAnahtari,
      aciliyetAdi: aciliyet.ad,
      sayfaSayisi: sayfaSayisi,
      ekSayfaAdedi: ekSayfaAdedi,
      ekler: benzersizEkler,
      revizyon: paket.revizyon,
      kalemler: kalemler,
      araToplam: araToplamAciliyetli,
      kdv: kdv,
      genelToplam: genelToplam,
      kdvOrani: KDV_ORANI,
      tahminiGun: Math.max(Math.ceil(toplamGun * aciliyet.sureCarpani), 1)
    };
  }

  function teklifMetniOlustur(hesap, musteriAdi) {
    var satirlar = [];
    satirlar.push("Merhaba" + (musteriAdi ? " " + musteriAdi : "") + ",");
    satirlar.push("");
    satirlar.push("Web sitesi projeniz için hazırladığım teklif özeti aşağıdadır:");
    satirlar.push("");
    satirlar.push("- Paket: " + hesap.paketAdi);
    satirlar.push("- Sayfa sayısı: " + hesap.sayfaSayisi);
    hesap.kalemler.forEach(function (kalem) {
      satirlar.push("  • " + kalem.ad + ": " + paraFormatla(kalem.tutar));
    });
    satirlar.push("- Revizyon hakkı: " + hesap.revizyon);
    satirlar.push("- Tahmini teslim: " + hesap.tahminiGun + " iş günü");
    satirlar.push("- Ara toplam: " + paraFormatla(hesap.araToplam));
    satirlar.push("- KDV (%20): " + paraFormatla(hesap.kdv));
    satirlar.push("- Genel toplam: " + paraFormatla(hesap.genelToplam));
    satirlar.push("");
    satirlar.push("Detaylar ve başlangıç tarihi için yanıt vermeniz yeterli.");
    return satirlar.join("\n");
  }

  return {
    KDV_ORANI: KDV_ORANI,
    PAKETLER: PAKETLER,
    EK_HIZMETLER: EK_HIZMETLER,
    ACILIYETLER: ACILIYETLER,
    paraFormatla: paraFormatla,
    teklifHesapla: teklifHesapla,
    teklifMetniOlustur: teklifMetniOlustur
  };
});
