# TraceFlow

Canlı HTTP, WebSocket ve Queue olaylarını zaman çizelgesi, Payload Inspector, alan bazlı JSON Diff, tekrar oynatma (Replay) ve JSON içe/dışa aktarma ile incelemeye yönelik Vue 3 + TypeScript + Pinia geliştirici aracı.

## Özellikler

* **Canlı Event Akışı & Zaman Çizelgesi:** Protokol (`HTTP`, `WS`, `QUEUE`), durum kodu (`2xx`, `4xx`, `5xx`) ve gecikme (`ms`) göstergeleri.
* **Payload Inspector & Diff:** Seçili olayın `Response`, `Request`, `Headers` içerikleri ve önceki olaya göre response alan farkları (`Diff`).
* **Filtreleme & Kalıcılık:** Metin arama (`#tag`, endpoint, metod, durum kodu), protokol/durum filtreleri ve `localStorage` kalıcılığı.
* **Klavye Kısayolları:** `/` ile arama kutusuna odaklanma, `Esc` ile seçimi temizleme/odaktan çıkma, `J`/`K` veya `ArrowDown`/`ArrowUp` ile olay gezinme.
* **WebSocket & JSON Desteği:** Canlı WebSocket (`ws://` / `wss://`) akışına bağlanma, burst simülasyonu ve JSON export/import.

## Kurulum ve Çalıştırma

```bash
npm install
npm run dev
npm test