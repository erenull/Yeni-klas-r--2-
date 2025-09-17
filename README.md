# NotKeep - Modern Not Alma Uygulaması

Google Keep tarzında modern, güvenli ve responsive not alma uygulaması. Dark tema ile tasarlanmış, Flask ve SQLite kullanarak geliştirilmiştir.

## 🌟 Özellikler

### ✨ Not Yönetimi
- **CRUD İşlemleri**: Not ekleme, düzenleme, silme ve listeleme
- **Hızlı Arama**: Notlarda başlık ve içerik bazında arama
- **Akıllı Sıralama**: Oluşturma tarihi veya son güncelleme tarihine göre sıralama
- **Otomatik Kaydetme**: Değişiklikler otomatik olarak kaydedilir
- **Klavye Kısayolları**: Hızlı not yönetimi için klavye desteği

### 🔗 Gelişmiş Paylaşım Sistemi
- **Şifreli Paylaşım**: Notları şifre ile koruyarak paylaşma
- **Şifresiz Paylaşım**: Direkt erişim sağlayan linkler
- **Zaman Sınırlı Paylaşım**: 30dk, 1saat, 24saat, 1hafta, 1ay, sonsuz seçenekleri
- **İzin Yönetimi**: Düzenleme ve paylaşım izinleri
- **Paylaşım İstatistikleri**: Görüntülenme sayısı ve paylaşım durumu takibi

### 🎨 Modern Arayüz
- **Dark Tema**: Göz yormayan koyu tema tasarımı
- **Responsive Design**: Mobil ve masaüstü uyumlu
- **Google Keep Benzeri**: Tanıdık kart tabanlı düzen
- **Akıcı Animasyonlar**: Smooth geçişler ve hover efektleri
- **Intuitive UX**: Kullanıcı dostu arayüz tasarımı

### 🔒 Güvenlik
- **Tek Şifreli Giriş**: Basit ama güvenli kimlik doğrulama
- **XSS Koruması**: Cross-site scripting saldırılarına karşı koruma
- **SQL Injection Koruması**: Güvenli veritabanı sorguları
- **CSRF Koruması**: Cross-site request forgery önlemleri
- **Güvenli HTTP Başlıkları**: CSP, HSTS ve diğer güvenlik başlıkları

## 🚀 Kurulum

### Gereksinimler
- Python 3.8+
- Flask 2.3+
- SQLite (dahili)

### Adım Adım Kurulum

1. **Projeyi klonlayın**
```bash
git clone <repository-url>
cd notkeep
```

2. **Virtual environment oluşturun (önerilen)**
```bash
python -m venv venv
source venv/bin/activate  # Linux/Mac
# veya
venv\Scripts\activate     # Windows
```

3. **Bağımlılıkları yükleyin**
```bash
pip install -r requirements.txt
```

4. **Uygulamayı başlatın**
```bash
python app.py
```

5. **Tarayıcıda açın**
```
http://localhost:5000
```

### 🔑 Giriş Bilgileri
- **Şifre**: `Eren21092006.`

## 📁 Proje Yapısı

```
notkeep/
├── app.py                 # Ana Flask uygulaması
├── requirements.txt       # Python bağımlılıkları
├── README.md             # Bu dosya
├── notes.db              # SQLite veritabanı (otomatik oluşur)
├── templates/            # HTML şablonları
│   ├── base.html        # Ana şablon
│   ├── login.html       # Giriş sayfası
│   ├── index.html       # Ana uygulama
│   ├── shared_note.html # Paylaşılan not görüntüleme
│   ├── shared_password.html # Şifreli not giriş
│   └── shared_expired.html  # Süresi dolmuş not
└── static/              # Statik dosyalar
    ├── css/
    │   └── style.css    # Ana stil dosyası
    └── js/
        ├── utils.js     # Yardımcı fonksiyonlar
        ├── app.js       # Ana uygulama JavaScript
        └── notes.js     # Not özel işlevleri
```

## 🔧 Yapılandırma

### Üretim Ortamı İçin Öneriler

1. **Güvenli Secret Key Ayarlayın**
```python
app.config['SECRET_KEY'] = 'your-production-secret-key'
```

2. **HTTPS Kullanın**
- SSL sertifikası ile HTTPS'yi etkinleştirin
- Güvenlik başlıkları HTTPS için optimize edilmiştir

3. **Veritabanı Yedekleme**
```bash
# SQLite veritabanını yedekleyin
cp notes.db notes_backup.db
```

4. **Ortam Değişkenleri**
```bash
export FLASK_ENV=production
export FLASK_DEBUG=False
```

## 🎯 Kullanım

### Temel Kullanım
1. Giriş şifresi ile uygulamaya giriş yapın
2. **+** butonuna tıklayarak yeni not oluşturun
3. Not kartlarına tıklayarak düzenleyin
4. Arama çubuğunu kullanarak notlarda arama yapın

### Paylaşım
1. Not kartındaki paylaş butonuna tıklayın
2. Paylaşım ayarlarını yapılandırın:
   - Şifre (isteğe bağlı)
   - Süre sınırı
   - İzinler (düzenleme/paylaşım)
3. Oluşturulan linki paylaşın

### Klavye Kısayolları
- `Ctrl/Cmd + N`: Yeni not oluştur
- `Ctrl/Cmd + K`: Arama çubuğuna odaklan
- `Ctrl/Cmd + S`: Not kaydet (modal açıkken)
- `Escape`: Modal/dropdown'ları kapat
- `Arrow keys`: Notlar arasında gezin
- `Enter`: Seçili notu aç
- `Delete`: Seçili notu sil

## 🛠️ Geliştirme

### Debug Modu
```bash
export FLASK_DEBUG=True
python app.py
```

### Özelleştirme
- **Tema Renkleri**: `static/css/style.css` dosyasındaki CSS değişkenlerini düzenleyin
- **Giriş Şifresi**: `app.py` dosyasındaki `MASTER_PASSWORD` değerini değiştirin
- **Veritabanı**: SQLite yerine PostgreSQL/MySQL kullanmak için SQLAlchemy URI'sini değiştirin

## 🔐 Güvenlik Özellikleri

### Uygulanan Güvenlik Önlemleri
- **Input Validation**: Tüm kullanıcı girdileri doğrulanır ve temizlenir
- **XSS Protection**: HTML içeriği güvenli şekilde işlenir
- **SQL Injection Prevention**: Parametreli sorgular kullanılır
- **CSRF Protection**: Flask-WTF ile CSRF koruması
- **Secure Headers**: Güvenlik başlıkları otomatik eklenir
- **Password Hashing**: Werkzeug ile güvenli şifre hashleme

### Güvenlik Başlıkları
```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Strict-Transport-Security: max-age=31536000; includeSubDomains
Content-Security-Policy: [Kısıtlayıcı CSP politikası]
```

## 📱 Responsive Tasarım

Uygulama tüm cihaz boyutlarında mükemmel çalışacak şekilde tasarlanmıştır:

- **Desktop** (1200px+): Tam özellikli grid düzen
- **Tablet** (768px-1199px): Optimize edilmiş grid
- **Mobile** (320px-767px): Tek sütun düzen, dokunmatik uyumlu

## 🤝 Katkıda Bulunma

1. Fork yapın
2. Feature branch oluşturun (`git checkout -b feature/yeni-ozellik`)
3. Değişikliklerinizi commit edin (`git commit -am 'Yeni özellik eklendi'`)
4. Branch'inizi push edin (`git push origin feature/yeni-ozellik`)
5. Pull Request oluşturun

## 📝 Lisans

Bu proje MIT lisansı altında lisanslanmıştır.

## 🚀 Gelecek Özellikler

- [ ] Not kategorileri/etiketleri
- [ ] Dosya ekleme desteği
- [ ] Export/Import işlemleri
- [ ] Gelişmiş arama filtreleri
- [ ] Tema özelleştirme
- [ ] Çoklu kullanıcı desteği
- [ ] RESTful API dokümantasyonu

## 📞 Destek

Herhangi bir sorun yaşarsanız veya öneriniz varsa:
- Issue açın
- E-posta gönderin
- Pull request oluşturun

---

**NotKeep** - Modern not alma deneyimi için tasarlandı. 💙
