// =====================================================================
//  ARDUINO RADAR  -  SUREKLI TARAMA + HER HEDEFI ISARETLEYEN LAZER
//  Menzil: 400 cm (HC-SR04'un olcebildigi en uzak mesafe)
// =====================================================================
//
//  Ne yapar?
//    - Servo 0-180 derece arasinda hic durmadan doner.
//    - Her derecede HC-SR04 ile mesafe olcer.
//    - Menzil icinde (varsayilan 400 cm) ne gorurse gorsun lazeri yakar,
//      yani tespit ettigi HER cismi, HER mesafede isaretler.
//      Cismin onunden gecince lazer soner, servo hedefte DURMAZ.
//    - Yanlis alarmi azaltmak icin bir cisim gorunce ikinci kez olcup
//      dogrular (iki olcum birbirine yakinsa gercek hedef sayilir).
//    - Bilgisayara "aci,mesafe,lazer" satirlari gonderir.
//      Radar ekrani (KSB Games > Arduino Radar ya da radar_ekrani.html)
//      bu satirlari okuyup cizer.
//
//  Baglanti:
//    HC-SR04: VCC -> 5V, GND -> GND, Trig -> D9, Echo -> D10
//    SG90:    Kirmizi -> 5V, Kahverengi -> GND, Turuncu -> D6
//    KY-008:  S -> D7, (-) -> GND, orta pin bos
//
//  Seri port: 115200 baud
//
//  Bilgisayardan gonderilebilen komutlar (radar ekrani bunlari kendisi
//  gonderir; istersen Seri Port Ekranindan elle de yazabilirsin):
//    H33   -> her adimda 33 ms bekle (tarama hizi; 5..200, kucuk = hizli)
//    M400  -> menzil 400 cm (20..400). Lazer sadece bu mesafeye kadar yanar
//    L1    -> lazer acik (varsayilan)     L0 -> lazer tamamen kapali
//    ?     -> ayarlari yazdir
//
//  Not: Radar ekranini kullanirken Arduino IDE'deki Seri Port Ekrani
//       KAPALI olmali, yoksa port mesgul olur.
//
//  !!! GUVENLIK !!!
//  Bu surumde lazer gordugu HER SEYE yanar; buna insanlar ve hayvanlar
//  da dahil. Lazeri goz hizasinin ALTINA, masaya/yere dogru ayarla ve
//  kimsenin gozune gelmeyecegi bir yonde calistir. Gerekirse L0 ile kapat.
// =====================================================================

#include <Servo.h>

// ---------------- Pinler ----------------
const int TRIG = 9;
const int ECHO = 10;
const int SERVO_PIN = 6;
const int LAZER = 7;

// ---------------- Ayarlar ----------------
const int MIN_ACI = 0;
const int MAX_ACI = 180;
const int ADIM = 1;              // her adimda kac derece (kucuk = hassas)

int bekleme = 33;                // her adimda servo icin bekleme (ms)
int menzilCm = 400;              // lazerin isaretleyecegi en uzak mesafe
bool lazerIzinli = true;         // L0 / L1 komutu ile degisir

const int EN_KISA_CM = 2;        // HC-SR04 2 cm'den yakini olcemez
const int EN_UZUN_CM = 400;      // HC-SR04 4 metreden uzagi olcemez
const int DOGRULAMA_FARK_CM = 15;  // iki olcum arasinda izin verilen fark
const unsigned long PING_ARASI_MS = 40;  // iki ses darbesi arasi en az sure
                                         // (onceki darbenin yankisi karismasin)

// Ses hizi sicakliga gore biraz degisir. Oda sicakligini yaz:
const float SICAKLIK_C = 20.0;
const float SES_HIZI_CM_US = (331.3 + 0.606 * SICAKLIK_C) / 10000.0;  // cm / mikrosaniye

// ---------------- Durum ----------------
Servo servo;
int aci = MIN_ACI;
int yon = 1;
unsigned long sonPing = 0;

// ---------------------------------------------------------------------
// Tek bir mesafe olcumu (cm). Yansima gelmezse ya da menzil disindaysa 0.
// ---------------------------------------------------------------------
long tekOlcum() {
  // onceki darbenin yankisi tamamen sonsun
  unsigned long gecen = millis() - sonPing;
  if (gecen < PING_ARASI_MS) delay(PING_ARASI_MS - gecen);

  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);

  // Menzile gore bekleme suresi: gidip gelme suresi + biraz pay
  unsigned long zamanAsimi = (unsigned long)(2.0 * menzilCm / SES_HIZI_CM_US) + 1000;
  unsigned long sure = pulseIn(ECHO, HIGH, zamanAsimi);
  sonPing = millis();

  if (sure == 0) return 0;
  long cm = (long)(sure * SES_HIZI_CM_US / 2.0);
  if (cm < EN_KISA_CM || cm > menzilCm) return 0;
  return cm;
}

// ---------------------------------------------------------------------
// Dogrulamali olcum: bir sey gorulurse hemen bir kez daha olc.
// Iki olcum birbirine yakinsa ortalamasini dondur, degilse 0 (parazit).
// Bos alanda tek olcum yapildigi icin tarama yavaslamaz.
// ---------------------------------------------------------------------
long mesafeOlc() {
  long ilk = tekOlcum();
  if (ilk == 0) return 0;
  long ikinci = tekOlcum();
  if (ikinci == 0) return 0;
  if (abs(ilk - ikinci) > DOGRULAMA_FARK_CM) return 0;
  return (ilk + ikinci) / 2;
}

// ---------------------------------------------------------------------
// Bilgisayardan gelen komutlar
// ---------------------------------------------------------------------
void ayarlariYaz() {
  // Not: bu satirlarda virgul yok, radar ekrani bunlari veri sanmaz
  Serial.print(F("# bekleme=")); Serial.print(bekleme);
  Serial.print(F("ms menzil="));  Serial.print(menzilCm);
  Serial.print(F("cm lazer="));
  if (lazerIzinli) Serial.println(F("acik"));
  else Serial.println(F("kapali"));
}

void komutOku() {
  if (!Serial.available()) return;
  String k = Serial.readStringUntil('\n');
  k.trim();
  if (k.length() == 0) return;

  char harf = toupper(k.charAt(0));
  int deger = k.substring(1).toInt();

  if (harf == 'H' && deger >= 5 && deger <= 200) {
    bekleme = deger;
  } else if (harf == 'M' && deger >= 20 && deger <= EN_UZUN_CM) {
    menzilCm = deger;
  } else if (harf == 'L') {
    lazerIzinli = (deger != 0);
    if (!lazerIzinli) digitalWrite(LAZER, LOW);
  } else if (harf == '?') {
    ayarlariYaz();
  }
}

// ---------------------------------------------------------------------
void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LAZER, OUTPUT);
  digitalWrite(LAZER, LOW);

  servo.attach(SERVO_PIN);
  servo.write(aci);

  Serial.begin(115200);
  Serial.setTimeout(20);
  delay(500);

  // Acilista lazer kisa bir kez yanip soner: lazerin calistigini gosterir
  if (lazerIzinli) {
    digitalWrite(LAZER, HIGH); delay(150);
    digitalWrite(LAZER, LOW);
  }
  Serial.println(F("# ARDUINO RADAR HAZIR"));
  ayarlariYaz();
}

// ---------------------------------------------------------------------
void loop() {
  komutOku();

  servo.write(aci);
  delay(bekleme);                 // servonun yeni aciya varmasini bekle

  long cm = mesafeOlc();

  // Menzil icinde ne gorulduyse lazer onu isaretler (mesafe fark etmez)
  bool hedef = (cm > 0);
  bool lazerYansin = hedef && lazerIzinli;
  digitalWrite(LAZER, lazerYansin ? HIGH : LOW);

  // Bilgisayara gonder: "aci,mesafe,lazer"
  Serial.print(aci);
  Serial.print(',');
  Serial.print(cm);
  Serial.print(',');
  Serial.println(lazerYansin ? 1 : 0);

  // Bir sonraki aci; uclara gelince yon degistir
  aci += yon * ADIM;
  if (aci >= MAX_ACI) { aci = MAX_ACI; yon = -1; }
  if (aci <= MIN_ACI) { aci = MIN_ACI; yon = 1; }
}
