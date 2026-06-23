import pg from "pg";
import { randomUUID } from "node:crypto";
import { env } from "node:process";

const { Pool } = pg;

function makeContent(title: string, sections: string, extraCss = ""): string {
  return JSON.stringify({
    html: `<div class="tp-root">${sections}</div>`,
    css: `body { margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; -webkit-font-smoothing: antialiased; color: #0f172a; line-height: 1.5; }
*, *::before, *::after { box-sizing: border-box; }
.tp-hero { padding: 96px 24px; text-align: center; background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%); color: #fff; }
.tp-hero-label { font-size: 13px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: #c7d2fe; margin: 0 0 16px; }
.tp-hero-title { font-size: clamp(32px, 6vw, 52px); font-weight: 800; line-height: 1.15; margin: 0 0 16px; max-width: 680px; margin-left: auto; margin-right: auto; }
.tp-hero-desc { font-size: clamp(15px, 2vw, 18px); color: #e0e7ff; line-height: 1.6; margin: 0 auto 32px; max-width: 520px; }
.tp-btn { display: inline-flex; align-items: center; padding: 14px 36px; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 15px; }
.tp-btn-primary { background: #fff; color: #4f46e5; }
.tp-btn-secondary { border: 1.5px solid rgba(255,255,255,0.3); color: #fff; }
.tp-section { padding: 80px 24px; max-width: 1100px; margin: 0 auto; }
.tp-section-alt { padding: 72px 24px; background: #f8fafc; }
.tp-section-title { font-size: clamp(22px, 3vw, 30px); font-weight: 700; text-align: center; margin: 0 0 12px; }
.tp-section-sub { font-size: 15px; color: #64748b; text-align: center; max-width: 480px; margin: 0 auto 48px; }
.tp-grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 28px; }
.tp-card { padding: 28px; border: 1px solid #e2e8f0; border-radius: 14px; background: #fff; text-align: center; }
.tp-card-icon { width: 52px; height: 52px; border-radius: 14px; margin: 0 auto 18px; display: flex; align-items: center; justify-content: center; font-size: 26px; background: #eef2ff; }
.tp-card-title { font-size: 17px; font-weight: 600; margin: 0 0 8px; }
.tp-card-desc { font-size: 14px; color: #64748b; line-height: 1.6; margin: 0; }
.tp-cta { padding: 72px 24px; text-align: center; background: #f8fafc; }
.tp-cta-title { font-size: clamp(22px, 3vw, 28px); font-weight: 700; margin: 0 0 12px; }
.tp-cta-desc { font-size: 15px; color: #64748b; margin: 0 0 28px; max-width: 480px; margin-left: auto; margin-right: auto; }
.tp-cta-btn { display: inline-block; padding: 14px 44px; background: #6366f1; color: #fff; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 16px; }
.tp-footer { padding: 32px 24px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
${extraCss}`,
    components: `<div class="tp-root">${sections}</div>`,
    styles: extraCss || "",
  });
}

const TEMPLATES: { title: string; slug: string; description: string; html: string }[] = [
  {
    title: "Promo Spesial",
    slug: "template-promo-spesial",
    description: "Landing page promosi dengan hero full-width, grid fitur, dan CTA. Cocok untuk campaign diskon atau peluncuran produk.",
    html: makeContent(
      "Promo Spesial",
      `<section class="tp-hero">
  <p class="tp-hero-label">FLASH SALE • DISKON 50%</p>
  <h1 class="tp-hero-title">Promo Spesial Akhir Tahun</h1>
  <p class="tp-hero-desc">Dapatkan penawaran terbatas untuk produk terbaik kami. Periode promo 1–31 Januari 2026.</p>
  <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
    <a class="tp-btn tp-btn-primary" href="#">Dapatkan Promo →</a>
    <a class="tp-btn tp-btn-secondary" href="#">Pelajari Lagi</a>
  </div>
</section>
<section class="tp-section">
  <h2 class="tp-section-title">Mengapa Memilih Kami?</h2>
  <p class="tp-section-sub">Kami memberikan yang terbaik untuk setiap pelanggan.</p>
  <div class="tp-grid-3">
    <div class="tp-card">
      <div class="tp-card-icon">🚀</div>
      <h3 class="tp-card-title">Pengiriman Cepat</h3>
      <p class="tp-card-desc">Produk dikirim dalam 1–2 hari kerja dengan kemasan aman dan gratis ongkir.</p>
    </div>
    <div class="tp-card">
      <div class="tp-card-icon">✨</div>
      <h3 class="tp-card-title">Kualitas Premium</h3>
      <p class="tp-card-desc">Material terbaik dengan kontrol kualitas ketat sebelum dikirim.</p>
    </div>
    <div class="tp-card">
      <div class="tp-card-icon">💎</div>
      <h3 class="tp-card-title">Garansi Puas</h3>
      <p class="tp-card-desc">30 hari garansi uang kembali jika produk tidak sesuai ekspektasi.</p>
    </div>
  </div>
</section>
<section class="tp-cta">
  <h2 class="tp-cta-title">Siap Dapatkan Promo?</h2>
  <p class="tp-cta-desc">Jangan sampai kehabisan. Promo terbatas!</p>
  <a class="tp-cta-btn" href="#">Klaim Promo Sekarang</a>
</section>
<footer class="tp-footer"><p style="margin:0;">© 2026 Brand Anda. All rights reserved.</p></footer>`
    ),
  },
  {
    title: "Landing Page Produk",
    slug: "template-produk-digital",
    description: "Template produk modern dengan hero split, fitur unggulan, testimoni, dan FAQ. Cocok untuk SaaS, aplikasi, atau produk digital.",
    html: makeContent(
      "Landing Page Produk",
      `<section style="display:flex;flex-wrap:wrap;align-items:center;max-width:1100px;margin:0 auto;padding:80px 24px;gap:48px;">
  <div style="flex:1;min-width:300px;">
    <p style="font-size:13px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#6366f1;margin:0 0 12px;">PRODUK BARU</p>
    <h1 style="font-size:clamp(32px,5vw,46px);font-weight:800;line-height:1.15;margin:0 0 16px;">Tingkatkan <span style="color:#6366f1;">Produktivitas</span> Tim Anda</h1>
    <p style="font-size:16px;color:#64748b;line-height:1.7;margin:0 0 32px;">Platform all-in-one untuk kolaborasi tim, manajemen proyek, dan tracking progress secara real-time.</p>
    <div style="display:flex;gap:12px;flex-wrap:wrap;">
      <a href="#" style="display:inline-flex;align-items:center;padding:14px 32px;background:#6366f1;color:#fff;border-radius:10px;text-decoration:none;font-weight:700;font-size:15px;">Mulai Gratis →</a>
      <a href="#" style="display:inline-flex;align-items:center;padding:14px 32px;border:1.5px solid #e2e8f0;border-radius:10px;text-decoration:none;font-weight:600;font-size:15px;color:#334155;">Lihat Demo</a>
    </div>
    <p style="font-size:13px;color:#94a3b8;margin:16px 0 0;">✓ Trial 14 hari gratis • Tidak perlu kartu kredit</p>
  </div>
  <div style="flex:1;min-width:300px;background:linear-gradient(135deg,#eef2ff,#e0e7ff);border-radius:20px;height:340px;display:flex;align-items:center;justify-content:center;font-size:72px;">⚡</div>
</section>
<section style="padding:60px 24px;background:#f8fafc;">
  <div style="max-width:800px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:24px;text-align:center;">
    <div><p style="font-size:34px;font-weight:800;color:#6366f1;margin:0;">10K+</p><p style="font-size:14px;color:#64748b;margin:4px 0 0;">Pengguna Aktif</p></div>
    <div><p style="font-size:34px;font-weight:800;color:#6366f1;margin:0;">500+</p><p style="font-size:14px;color:#64748b;margin:4px 0 0;">Perusahaan</p></div>
    <div><p style="font-size:34px;font-weight:800;color:#6366f1;margin:0;">98%</p><p style="font-size:14px;color:#64748b;margin:4px 0 0;">Kepuasan</p></div>
    <div><p style="font-size:34px;font-weight:800;color:#6366f1;margin:0;">4.9</p><p style="font-size:14px;color:#64748b;margin:4px 0 0;">Rating</p></div>
  </div>
</section>
<section class="tp-section">
  <h2 class="tp-section-title">Fitur Unggulan</h2>
  <p class="tp-section-sub">Semua fitur dirancang untuk memaksimalkan produktivitas.</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px;">
    <div style="display:flex;gap:16px;padding:24px;border:1px solid #e2e8f0;border-radius:14px;align-items:flex-start;">
      <div style="width:44px;height:44px;background:#eef2ff;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;">📋</div>
      <div><h3 style="font-size:15px;font-weight:600;margin:0 0 4px;">Manajemen Tugas</h3><p style="font-size:13px;color:#64748b;margin:0;">Buat, atur, dan lacak tugas. Drag & drop prioritas.</p></div>
    </div>
    <div style="display:flex;gap:16px;padding:24px;border:1px solid #e2e8f0;border-radius:14px;align-items:flex-start;">
      <div style="width:44px;height:44px;background:#eef2ff;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;">📊</div>
      <div><h3 style="font-size:15px;font-weight:600;margin:0 0 4px;">Laporan Real-time</h3><p style="font-size:13px;color:#64748b;margin:0;">Dashboard visual dengan metrik kinerja tim.</p></div>
    </div>
    <div style="display:flex;gap:16px;padding:24px;border:1px solid #e2e8f0;border-radius:14px;align-items:flex-start;">
      <div style="width:44px;height:44px;background:#eef2ff;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;">🔔</div>
      <div><h3 style="font-size:15px;font-weight:600;margin:0 0 4px;">Notifikasi Cerdas</h3><p style="font-size:13px;color:#64748b;margin:0;">Tetap update dengan notifikasi otomatis.</p></div>
    </div>
  </div>
</section>
<section style="padding:72px 24px;background:#f8fafc;text-align:center;">
  <div style="max-width:600px;margin:0 auto;">
    <span style="font-size:44px;">💬</span>
    <blockquote style="font-size:18px;font-style:italic;color:#334155;line-height:1.7;margin:16px 0 24px;">"Produk ini benar-benar mengubah cara tim kami bekerja. Kami jadi lebih terorganisir dan produktif."</blockquote>
    <div style="width:44px;height:44px;border-radius:50%;background:#6366f1;margin:0 auto 8px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:18px;">A</div>
    <p style="font-size:14px;font-weight:600;margin:0;">Andi Pratama</p>
    <p style="font-size:13px;color:#64748b;margin:2px 0 0;">CEO, TechStart</p>
  </div>
</section>
<section class="tp-section" style="max-width:640px;">
  <h2 class="tp-section-title">Pertanyaan Umum</h2>
  <div style="display:flex;flex-direction:column;gap:12px;margin-top:32px;">
    <div style="padding:20px 24px;border:1px solid #e2e8f0;border-radius:12px;">
      <p style="font-size:15px;font-weight:600;margin:0 0 6px;">Bagaimana cara memulainya?</p>
      <p style="font-size:13px;color:#64748b;margin:0;line-height:1.5;">Daftar akun gratis, lalu langsung gunakan semua fitur dasar tanpa biaya.</p>
    </div>
    <div style="padding:20px 24px;border:1px solid #e2e8f0;border-radius:12px;">
      <p style="font-size:15px;font-weight:600;margin:0 0 6px;">Apakah ada biaya tersembunyi?</p>
      <p style="font-size:13px;color:#64748b;margin:0;line-height:1.5;">Tidak ada. Semua biaya transparan. Trial 14 hari gratis tanpa komitmen.</p>
    </div>
    <div style="padding:20px 24px;border:1px solid #e2e8f0;border-radius:12px;">
      <p style="font-size:15px;font-weight:600;margin:0 0 6px;">Bisa upgrade kapan saja?</p>
      <p style="font-size:13px;color:#64748b;margin:0;line-height:1.5;">Tentu. Upgrade atau downgrade kapan saja sesuai kebutuhan tim.</p>
    </div>
  </div>
</section>
<footer class="tp-footer"><p style="margin:0;">© 2026 ProductName. All rights reserved.</p></footer>`
    ),
  },
  {
    title: "Halaman Event / Webinar",
    slug: "template-event-webinar",
    description: "Template untuk promosi acara, webinar, atau konferensi. Dilengkapi hero, profil pembicara, agenda terjadwal, dan form registrasi.",
    html: makeContent(
      "Halaman Event / Webinar",
      `<section style="padding:96px 24px;text-align:center;background:linear-gradient(135deg,#0f172a,#1e293b);color:#fff;">
  <p style="font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#fda4af;margin:0 0 16px;">WEBINAR GRATIS</p>
  <h1 style="font-size:clamp(32px,6vw,48px);font-weight:800;line-height:1.15;margin:0 0 12px;">Masa Depan AI dalam<br>Dunia Bisnis</h1>
  <p style="font-size:clamp(15px,2vw,17px);color:#94a3b8;max-width:460px;margin:0 auto 8px;">Kamis, 15 Jan 2026 • 19:00 – 21:00 WIB</p>
  <p style="font-size:14px;color:#64748b;max-width:400px;margin:0 auto 36px;">Bergabung dengan 3 pakar industri untuk membahas tren AI.</p>
  <a href="#" style="display:inline-flex;align-items:center;padding:16px 40px;background:#e11d48;color:#fff;border-radius:10px;text-decoration:none;font-weight:700;font-size:16px;">Daftar Sekarang →</a>
  <p style="font-size:13px;color:#64748b;margin:14px 0 0;">Terbatas untuk 500 peserta pertama</p>
</section>
<section class="tp-section" style="max-width:860px;">
  <h2 class="tp-section-title">Pembicara</h2>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:28px;margin-top:40px;">
    <div style="text-align:center;padding:28px;border:1px solid #e2e8f0;border-radius:16px;">
      <div style="width:76px;height:76px;border-radius:50%;background:linear-gradient(135deg,#eef2ff,#e0e7ff);margin:0 auto 14px;display:flex;align-items:center;justify-content:center;font-size:32px;">👩‍💼</div>
      <h3 style="font-size:15px;font-weight:600;margin:0 0 4px;">Dr. Sarah Wijaya</h3>
      <p style="font-size:13px;color:#6366f1;font-weight:500;margin:0 0 4px;">AI Researcher</p>
      <p style="font-size:12px;color:#94a3b8;margin:0;">Tech University</p>
    </div>
    <div style="text-align:center;padding:28px;border:1px solid #e2e8f0;border-radius:16px;">
      <div style="width:76px;height:76px;border-radius:50%;background:linear-gradient(135deg,#fef2f2,#fecaca);margin:0 auto 14px;display:flex;align-items:center;justify-content:center;font-size:32px;">👨‍💻</div>
      <h3 style="font-size:15px;font-weight:600;margin:0 0 4px;">Bambang Santoso</h3>
      <p style="font-size:13px;color:#6366f1;font-weight:500;margin:0 0 4px;">CTO</p>
      <p style="font-size:12px;color:#94a3b8;margin:0;">NexMind AI</p>
    </div>
    <div style="text-align:center;padding:28px;border:1px solid #e2e8f0;border-radius:16px;">
      <div style="width:76px;height:76px;border-radius:50%;background:linear-gradient(135deg,#fefce8,#fef08a);margin:0 auto 14px;display:flex;align-items:center;justify-content:center;font-size:32px;">👨‍🏫</div>
      <h3 style="font-size:15px;font-weight:600;margin:0 0 4px;">Rudi Hermawan</h3>
      <p style="font-size:13px;color:#6366f1;font-weight:500;margin:0 0 4px;">Product Manager</p>
      <p style="font-size:12px;color:#94a3b8;margin:0;">TechCorp Indonesia</p>
    </div>
  </div>
</section>
<section style="padding:72px 24px;background:#f8fafc;">
  <div style="max-width:600px;margin:0 auto;">
    <h2 class="tp-section-title">Agenda Acara</h2>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:36px;">
      <div style="display:flex;gap:20px;padding:18px 20px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;">
        <div style="min-width:52px;text-align:center;"><p style="font-size:14px;font-weight:700;color:#6366f1;margin:0;">18:45</p><p style="font-size:10px;color:#94a3b8;margin:0;">WIB</p></div>
        <div><p style="font-size:14px;font-weight:600;margin:0 0 2px;">Registrasi & Check-in</p><p style="font-size:13px;color:#64748b;margin:0;">Peserta masuk dan persiapan</p></div>
      </div>
      <div style="display:flex;gap:20px;padding:18px 20px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;">
        <div style="min-width:52px;text-align:center;"><p style="font-size:14px;font-weight:700;color:#6366f1;margin:0;">19:00</p><p style="font-size:10px;color:#94a3b8;margin:0;">WIB</p></div>
        <div><p style="font-size:14px;font-weight:600;margin:0 0 2px;">Pembukaan & Keynote</p><p style="font-size:13px;color:#64748b;margin:0;">Sambutan dan pengantar acara</p></div>
      </div>
      <div style="display:flex;gap:20px;padding:18px 20px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;">
        <div style="min-width:52px;text-align:center;"><p style="font-size:14px;font-weight:700;color:#6366f1;margin:0;">19:15</p><p style="font-size:10px;color:#94a3b8;margin:0;">WIB</p></div>
        <div><p style="font-size:14px;font-weight:600;margin:0 0 2px;">Sesi 1: AI untuk Bisnis</p><p style="font-size:13px;color:#64748b;margin:0;">Oleh Dr. Sarah Wijaya</p></div>
      </div>
      <div style="display:flex;gap:20px;padding:18px 20px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;">
        <div style="min-width:52px;text-align:center;"><p style="font-size:14px;font-weight:700;color:#6366f1;margin:0;">20:00</p><p style="font-size:10px;color:#94a3b8;margin:0;">WIB</p></div>
        <div><p style="font-size:14px;font-weight:600;margin:0 0 2px;">Sesi 2: Implementasi AI</p><p style="font-size:13px;color:#64748b;margin:0;">Oleh Bambang Santoso</p></div>
      </div>
      <div style="display:flex;gap:20px;padding:18px 20px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;">
        <div style="min-width:52px;text-align:center;"><p style="font-size:14px;font-weight:700;color:#6366f1;margin:0;">20:45</p><p style="font-size:10px;color:#94a3b8;margin:0;">WIB</p></div>
        <div><p style="font-size:14px;font-weight:600;margin:0 0 2px;">Panel Diskusi & Tanya Jawab</p><p style="font-size:13px;color:#64748b;margin:0;">Semua pembicara</p></div>
      </div>
    </div>
  </div>
</section>
<section style="padding:72px 24px;max-width:440px;margin:0 auto;text-align:center;">
  <h2 style="font-size:clamp(22px,3vw,26px);font-weight:700;margin:0 0 8px;">Daftar Sekarang</h2>
  <p style="font-size:14px;color:#64748b;margin:0 0 28px;">Isi data Anda untuk mendapatkan link webinar.</p>
  <div style="display:flex;flex-direction:column;gap:12px;">
    <input type="text" placeholder="Nama Lengkap" style="width:100%;padding:14px 18px;border:1px solid #e2e8f0;border-radius:10px;font-size:15px;box-sizing:border-box;background:#fff;outline:none;">
    <input type="email" placeholder="Alamat Email" style="width:100%;padding:14px 18px;border:1px solid #e2e8f0;border-radius:10px;font-size:15px;box-sizing:border-box;background:#fff;outline:none;">
    <a href="#" style="display:block;padding:14px 24px;background:#e11d48;color:#fff;border-radius:10px;text-decoration:none;font-weight:700;font-size:16px;margin-top:4px;">Daftar — Gratis</a>
    <p style="font-size:12px;color:#94a3b8;margin:8px 0 0;">Link webinar akan dikirim ke email Anda.</p>
  </div>
</section>
<footer class="tp-footer"><p style="margin:0;">© 2026 Event Organizer. All rights reserved.</p></footer>`
    ),
  },
];

async function main() {
  const url = env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");

  const pool = new Pool({ connectionString: url });
  console.log("Reseeding templates...");

  const now = new Date().toISOString();
  for (const t of TEMPLATES) {
    const id = randomUUID();
    await pool.query(
      `INSERT INTO "Page" (id, slug, title, html, description, "isTemplate", published, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, true, true, $6, $6)
       ON CONFLICT (slug) DO UPDATE SET
         title = $3,
         html = $4,
         description = $5,
         "isTemplate" = true,
         published = true,
         "updatedAt" = $6`,
      [id, t.slug, t.title, t.html, t.description, now]
    );
    console.log(`  Upserted "${t.title}"`);
  }

  console.log("Done!");
  await pool.end();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
