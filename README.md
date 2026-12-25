# O Anın Göğü

Bir doğumun, düğünün ya da ilk buluşmanın tarihini ve yerini girin; o anda tepenizde duran gökyüzü baskıya hazır poster olarak çıksın.

![Üç poster düzeni: Kubbe, Ufuk ve Taşkın](docs/ornekler.png)

## Neler var

- **Üç düzen.** Kubbe klasik yuvarlak haritadır. Ufuk, seçilen yöne bakan kişinin gördüğü gökyüzünü çizer. Taşkın sayfayı kenardan kenara kaplar.
- **Altı renk, üç başlık yazısı, altı baskı boyutu.** A4, A3, 30 × 40, 50 × 70, 8 × 10 inç, 18 × 24 inç. Ayrıca 1080 × 2400 telefon duvar kâğıdı.
- **Saat kaydırıcısı.** Gökyüzü saatle birlikte döner.
- **Paylaşım bağlantısı.** Posterin tamamı bağlantının içindedir; açan kişi aynı posteri görür.
- **Örnek anlar.** Cumhuriyet'in ilanı, Ay'a ilk adım, 1999 Güneş tutulması.
- **Gerçek gökyüzü.** 5.044 yıldız, 88 takımyıldız, Samanyolu, Güneş, Ay (evresiyle) ve beş gezegen o ana ve yere göre hesaplanır.
- **Doğru saat.** Saat dilimi yerden bulunur, geçmişteki yaz saati uygulamaları hesaba katılır.
- **Baskı çıktısı.** Vektör PDF (yazılar eğriye çevrili, isteğe bağlı 3 mm kesim payı) ve 300 dpi PNG.
- **Gizlilik.** Sunucu yoktur; siz bağlantı paylaşmadıkça girilen bilgiler tarayıcıda kalır.
- Türkçe ve İngilizce.

## Çalıştırma

```sh
npm install
npm run dev
```

| Komut | İş |
| --- | --- |
| `npm test` | Gökyüzü, saat, düzen ve PDF testleri |
| `npm run build` | `dist/` klasörüne yayın sürümü |
| `npm run data` | Yıldız, takımyıldız ve şehir verisini yeniden üretir |
| `npm run data:samanyolu` | Samanyolu noktalarını yeniden üretir, birkaç dakika sürer |

## Yapı

- `src/core`: saat dilimi, gökyüzü hesabı, izdüşüm
- `src/poster`: seçenekler ve poster düzeni. Çıktı, milimetre cinsinden bir şekil listesidir.
- `src/export`: aynı listeyi SVG, PDF ve PNG olarak yazar

## Bilinen sınırlar

- PDF renkleri RGB'dir. CMYK isteyen matbaada dönüşümü matbaa yapar; renk için önce deneme baskısı alın.
- Yıldızların öz hareketi hesaba katılmaz; 1850–2100 aralığında poster ölçeğinde fark edilmez.

## Kaynaklar

Yıldızlar, takımyıldızlar ve Samanyolu: [d3-celestial](https://github.com/ofrohn/d3-celestial) (BSD-3-Clause). Şehirler: [GeoNames](https://www.geonames.org) (CC BY 4.0), [all-the-cities](https://github.com/zeke/all-the-cities) üzerinden. Hesaplar: [Astronomy Engine](https://github.com/cosinekitty/astronomy) (MIT). Yazı tipleri: Young Serif, Familjen Grotesk, Big Shoulders Display (OFL). Paketlerle gelen lisans metinleri `public/lisanslar` klasöründedir; Astronomy Engine ve Big Shoulders Display paketleri metni içermez, yayından önce eklenmelidir.
