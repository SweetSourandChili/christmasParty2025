# KIKI ’27 — Mobil Uygulama & Dağıtım Rehberi

Bu proje tek bir canlı Next.js + MongoDB backend'i üzerinde çalışır; web ve mobil kullanıcılar her zaman aynı veriye, hesaplara, oyunlara ve bildirimlere bağlanır.

---

## 1. Şu An Kendi Telefonundan Deneme (Lokal Wi-Fi)

Bilgisayarın ve telefonun **aynı Wi-Fi ağındayken**:

1. Sunucuyu dış bağlantıya açık başlat:
   ```bash
   npm run dev -- -H 0.0.0.0
   ```
2. Terminalde yerel IP adresini öğren (`ipconfig getifaddr en0`) ve telefon tarayıcısından `http://<YEREL_IP>:3000` adresini aç.
3. Üstteki kurulum çubuğundan veya tarayıcı menüsünden **Ana Ekrana Ekle**'ye bas — tam ekran uygulama gibi açılır.

---

## 2. WhatsApp'tan Herkese Store'suz Uygulama Gönderme (PWA — iPhone + Android, $0)

Site canlı bir HTTPS domainine (örn. Vercel, Railway, Render) çıktığında:
- **Android kullanıcıları**: Linki Chrome'dan açınca tek dokunuşla **"Telefona Kur"** uyarısı alır (Chrome otomatik gerçek bir Android WebAPK kurar).
- **iPhone kullanıcıları**: Linki Safari'den açıp **Paylaş → Ana Ekrana Ekle** dediğinde telefon ana ekranına `kiki ’27` ikonuyla, adres çubuğu olmayan gerçek tam ekran uygulama olarak kurulur.

---

## 3. Android İçin Doğrudan `.apk` Dosyası Üretme (WhatsApp / Google Drive)

Android cihazlara doğrudan `.apk` dosyası göndermek için projede [capacitor.config.ts](capacitor.config.ts) hazırdır:

1. Makinede Android Studio & Android SDK kurulu olduğundan emin ol (`ANDROID_HOME`).
2. Capacitor paketlerini ekle:
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   CAPACITOR_SERVER_URL="https://CANLI-SITEN.com" npx cap add android
   CAPACITOR_SERVER_URL="https://CANLI-SITEN.com" npx cap sync android
   ```
3. Android Studio içinde projeyi açıp (`npx cap open android`):
   - **Build → Build Bundle(s) / APK(s) → Build APK(s)** ile `app-debug.apk` veya imzalı `app-release.apk` üret.
   - Çıkan `.apk` dosyasını doğrudan **WhatsApp** veya **Google Drive** ile Android kullanıcılara gönderebilirsin (tek tıkla kurulur, içeride canlı web uygulamanı açar).

---

## 4. iPhone `.ipa` Hakkında Önemli Gerçek (Apple Kısıtı)

- Android'in aksine **Apple, App Store veya TestFlight dışından WhatsApp/Google Drive ile atılan `.ipa` dosyalarının standart iPhone'lara kurulmasına izin vermez**.
- Bunu aşmak için ya **yıllık $99 Apple Developer hesabı + TestFlight linki** gerekir, ya da ücretsiz olarak:
  1. **Tüm iPhone misafirler için**: Yukarıdaki **Safari PWA (Ana Ekrana Ekle)** %100 yasal, ücretsiz ve 5 saniyede kurulur.
  2. **Sadece kendi iPhone'un için USB testi**: Xcode üzerinden ücretsiz Apple ID'nle kablo bağlayıp (`npx cap add ios && npx cap open ios`) 7 günlük geliştirici imzasıyla yükleyebilirsin.
