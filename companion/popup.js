const $ = id => document.getElementById(id);
const labels = { idle: 'Belum dipindai', ok: 'Produk berhasil dibaca', empty: 'Tidak ada kartu produk yang dikenali. Pastikan rekomendasi sudah tampil; muat atau gulir halaman secara manual.', blocked: 'Login atau verifikasi diperlukan. Pindai dihentikan.', changed: 'Tab ditutup, berubah, atau perlu dimuat ulang. Pindai dihentikan.', paused: 'Otomatisasi dijeda' };
function render(s) {
  if (s?.error) { $('status').textContent = s.error; return; }
  $('status').textContent = `${labels[s?.status] || labels.idle}\n${s?.items?.length || 0} produk tersimpan · ${s?.enabled ? 'Otomatis aktif' : 'Otomatis nonaktif'}${s?.lastScan ? '\nTerakhir: ' + new Date(s.lastScan).toLocaleString('id-ID') : ''}`;
}
async function call(message) { try { render(await chrome.runtime.sendMessage(message)); } catch { render({ error: 'Companion gagal merespons. Muat ulang ekstensi.' }); } }
$('consent').addEventListener('change', () => { $('scan').disabled = !$('consent').checked; });
$('scan').addEventListener('click', async () => { $('scan').disabled = true; $('status').textContent = 'Membaca kartu produk…'; await call({ type: 'start', confirmed: $('consent').checked, auto: $('auto').checked }); $('scan').disabled = !$('consent').checked; });
$('stop').addEventListener('click', () => call({ type: 'stop' }));
$('clear').addEventListener('click', () => call({ type: 'clear' }));
call({ type: 'status' });
