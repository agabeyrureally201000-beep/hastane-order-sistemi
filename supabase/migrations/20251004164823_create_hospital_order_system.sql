/*
  # Hastane Order Yönetim Sistemi Veritabanı

  ## Genel Bakış
  Bu migrasyon hastane order yönetim sistemi için temel veritabanı yapısını oluşturur.
  Doktorların hastalara order vermesini ve hemşirelerin bu order'ları takip etmesini sağlar.

  ## 1. Yeni Tablolar

  ### `hastalar` tablosu
  Hastane sistemindeki tüm hastaların bilgilerini saklar:
  - `id` (uuid, primary key) - Benzersiz hasta kimliği
  - `ad_soyad` (text) - Hastanın adı soyadı
  - `oda_no` (text) - Hasta oda numarası
  - `doktor_adi` (text) - Sorumlu doktorun adı
  - `created_at` (timestamptz) - Kayıt oluşturma zamanı

  ### `orderlar` tablosu
  Doktorların hastalara verdiği tüm order'ları saklar:
  - `id` (uuid, primary key) - Benzersiz order kimliği
  - `hasta_id` (uuid, foreign key) - İlişkili hasta
  - `olusturma_tarihi` (timestamptz) - Order oluşturma zamanı
  - `ilaclar` (text) - İlaç bilgileri ve dozaj
  - `serum` (text) - Serum bilgileri
  - `kontroller` (text) - Hemşire kontrol saatleri
  - `notlar` (text) - Ek notlar ve talimatlar
  - `tamamlanan_gorevler` (text[]) - Tamamlanan görev listesi
  - `aktif` (boolean) - Order aktif mi? (varsayılan: true)
  - `updated_at` (timestamptz) - Son güncelleme zamanı

  ## 2. Güvenlik (RLS)
  
  Her iki tablo için Row Level Security (RLS) etkinleştirilmiştir:
  - Tüm kayıtlar herkes tarafından görüntülenebilir (SELECT)
  - Yeni kayıt eklenebilir (INSERT)
  - Mevcut kayıtlar güncellenebilir (UPDATE)
  - Kayıtlar silinebilir (DELETE)
  
  Not: Gerçek üretim ortamında bu politikalar auth.uid() ile sınırlandırılmalıdır.

  ## 3. Önemli Notlar
  - Foreign key constraint ile order'lar hastalarla ilişkilendirilmiştir
  - Cascade delete ile hasta silindiğinde tüm order'ları da silinir
  - Varsayılan değerler ile veri bütünlüğü sağlanmıştır
  - Order'lar varsayılan olarak aktif durumda oluşturulur
*/

-- Hastalar tablosu oluştur
CREATE TABLE IF NOT EXISTS hastalar (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ad_soyad text NOT NULL,
  oda_no text NOT NULL,
  doktor_adi text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Orderlar tablosu oluştur
CREATE TABLE IF NOT EXISTS orderlar (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hasta_id uuid NOT NULL REFERENCES hastalar(id) ON DELETE CASCADE,
  olusturma_tarihi timestamptz DEFAULT now(),
  ilaclar text DEFAULT '',
  serum text DEFAULT '',
  kontroller text DEFAULT '',
  notlar text DEFAULT '',
  tamamlanan_gorevler text[] DEFAULT '{}',
  aktif boolean DEFAULT true,
  updated_at timestamptz DEFAULT now()
);

-- RLS'i etkinleştir
ALTER TABLE hastalar ENABLE ROW LEVEL SECURITY;
ALTER TABLE orderlar ENABLE ROW LEVEL SECURITY;

-- Hastalar için politikalar
CREATE POLICY "Hastalar görüntülenebilir"
  ON hastalar FOR SELECT
  USING (true);

CREATE POLICY "Hasta eklenebilir"
  ON hastalar FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Hasta güncellenebilir"
  ON hastalar FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Hasta silinebilir"
  ON hastalar FOR DELETE
  USING (true);

-- Orderlar için politikalar
CREATE POLICY "Orderlar görüntülenebilir"
  ON orderlar FOR SELECT
  USING (true);

CREATE POLICY "Order eklenebilir"
  ON orderlar FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Order güncellenebilir"
  ON orderlar FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Order silinebilir"
  ON orderlar FOR DELETE
  USING (true);

-- Örnek veriler ekle
INSERT INTO hastalar (ad_soyad, oda_no, doktor_adi) VALUES
  ('Ahmet Yılmaz', '101', 'Dr. Ayşe Demir'),
  ('Fatma Kaya', '102', 'Dr. Mehmet Şahin'),
  ('Mehmet Öz', '103', 'Dr. Ayşe Demir')
ON CONFLICT DO NOTHING;