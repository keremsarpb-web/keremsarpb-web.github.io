// Arduino Radar - SUREKLI TARAMA + LAZER (hic durmaz)
// Servo 0-180 derece arasinda yavasca ve surekli doner, her adimda mesafe
// olcer. ESIK_CM'den yakin bir cisim gorurse lazer yanar, cismin onunden
// gecince soner. Servo hedefte DURMAZ.
// Bilgisayara "aci,mesafe,lazer" gonderir -> radar_ekrani.html ile izle.
//
// Baglanti:
//   HC-SR04: VCC -> 5V, GND -> GND, Trig -> D9, Echo -> D10
//   SG90:    Kirmizi -> 5V, Kahverengi -> GND, Turuncu -> D6
//   KY-008:  S -> D7, (-) -> GND, orta pin bos
//
// Hiz: 115200 baud
// Tarama hizi: radar ekranindaki "Hiz" kaydiricisi ile ayarlanir.
//   Seri Port Ekranindan da elle gonderilebilir: H20 (hizli) ... H120 (yavas)
// Not: Radar ekranini kullanirken Arduino IDE'deki Seri Port Ekrani KAPALI olmali.
// UYARI: Lazeri insanlara ve hayvanlara dogrultma!

#include <Servo.h>

// ---- Pinler ----
const int TRIG = 9;
const int ECHO = 10;
const int SERVO_PIN = 6;
const int LAZER = 7;

// ---- Ayarlar ----
const int MIN_ACI = 0;
const int MAX_ACI = 180;
const int ADIM = 1;       // her adimda kac derece donsun (kucuk = daha yavas, daha hassas)
int bekleme = 33;         // her adimda bekleme (ms). Buyuk = yavas, kucuk = hizli
                          // Radar ekranindaki "Hiz" ayari bunu degistirir (H33 komutu)
const int ESIK_CM = 30;   // bu mesafeden yakin cisme lazer sik

Servo servo;
int aci = MIN_ACI;
int yon = 1;

// Mesafe olc (cm). Yansima gelmezse 0 dondurur.
long mesafeOlc() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long sure = pulseIn(ECHO, HIGH, 25000);   // ~4 metreye kadar
  if (sure == 0) return 0;
  return sure * 0.0343 / 2;
}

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
}

// Bilgisayardan hiz komutu: "H33" -> her adimda 33 ms bekle
void komutOku() {
  if (!Serial.available()) return;
  String k = Serial.readStringUntil('\n');
  k.trim();
  if (k.length() > 1 && (k.charAt(0) == 'H' || k.charAt(0) == 'h')) {
    int yeni = k.substring(1).toInt();
    if (yeni >= 5 && yeni <= 200) bekleme = yeni;
  }
}

void loop() {
  komutOku();
  servo.write(aci);
  delay(bekleme);

  long cm = mesafeOlc();

  // Hedef varsa lazer yansin, yoksa sonsun (servo durmadan devam eder)
  bool hedef = (cm > 0 && cm < ESIK_CM);
  digitalWrite(LAZER, hedef ? HIGH : LOW);

  // Bilgisayara gonder: "aci,mesafe,lazer"
  Serial.print(aci);
  Serial.print(',');
  Serial.print(cm);
  Serial.print(',');
  Serial.println(hedef ? 1 : 0);

  // Bir sonraki aci, uclara gelince yon degistir
  aci += yon * ADIM;
  if (aci >= MAX_ACI) { aci = MAX_ACI; yon = -1; }
  if (aci <= MIN_ACI) { aci = MIN_ACI; yon = 1; }
}
