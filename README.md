# Sanal kimya laboratuvarı

Tarayıcıda çalışan, içinde yürüyerek dolaşılan 3 boyutlu kimya laboratuvarı (Three.js).

## İlk kurulum (bir kez)

1. Node.js'i kur: https://nodejs.org (LTS sürümü).
2. Bu klasörde bir terminal aç ve şunu yaz:

```
npm install
```

## Çalıştırma

```
npm run dev
```

Tarayıcıda kendi sekmesinde açılır (http://localhost:5173). Kodda bir dosyayı kaydettiğinde sayfa kendiliğinden yenilenir.

## Dosyalar

| Dosya | İçinde ne var |
|---|---|
| `index.html` | Sayfa iskeleti ve arayüz kutuları |
| `src/main.js` | Sahne, oda, modeller, kimya hesapları, deneyler, kontroller |
| `src/data.js` | 44 malzemenin ve 34 kimyasalın adları ve açıklamaları |
| `src/style.css` | Arayüz görünümü |

## Kontroller

W A S D yürü · Shift koş · fare bak · sol tık kullan · F incele · R dolaba geri koy · deneylerde 1–4 düğmeler, Q / E adımlar · Esc fareyi bırakır

## Paylaşmak için derleme

```
npm run build
```

Çıktı `dist/` klasörüne yazılır; bu klasör GitHub Pages gibi bir yere yüklenebilir.
