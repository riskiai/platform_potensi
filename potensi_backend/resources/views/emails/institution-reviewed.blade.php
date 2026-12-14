<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Hasil Peninjauan Pendaftaran Institusi — POTENSI</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f6fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f6fb;padding:32px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
                    <!-- Header -->
                    <tr>
                        <td style="background-color:{{ $decision === 'approved' ? '#1e3a8a' : '#7f1d1d' }};padding:28px 32px;text-align:left;">
                            <div style="font-size:22px;font-weight:800;letter-spacing:0.5px;color:#ffffff;">POTENSI</div>
                            <div style="font-size:13px;color:#cbd5e1;margin-top:4px;">Platform Rekomendasi Peminatan Akademik Terpadu</div>
                        </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                        <td style="padding:32px;">
                            @if ($decision === 'approved')
                                <div style="display:inline-block;background-color:#dcfce7;color:#166534;font-size:12px;font-weight:700;padding:5px 12px;border-radius:999px;margin-bottom:16px;">
                                    STATUS: DISETUJUI &amp; AKTIF
                                </div>

                                <h1 style="margin:0 0 12px 0;font-size:20px;line-height:1.4;color:#0f172a;">
                                    Selamat! Institusi Anda Telah Disetujui
                                </h1>

                                <p style="margin:0 0 18px 0;font-size:14px;line-height:1.65;color:#475569;">
                                    Halo <strong>{{ $registration->admin_full_name }}</strong>,<br>
                                    Pengajuan kemitraan untuk <strong>{{ $registration->institution_name }}</strong> (No. <code>{{ $registration->registration_number }}</code>) telah <strong>disetujui</strong> oleh Platform Owner. Akun Admin Institusi Anda kini sudah aktif dan dapat langsung digunakan untuk masuk serta mengelola data akademik.
                                </p>

                                <!-- Credentials Box -->
                                <div style="background-color:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:20px;margin:22px 0;">
                                    <div style="font-size:12px;font-weight:700;color:#166534;text-transform:uppercase;letter-spacing:0.7px;margin-bottom:12px;">
                                        Informasi Akun Login Admin Institusi
                                    </div>
                                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;">
                                        <tr>
                                            <td style="padding:6px 0;color:#475569;width:38%;">Email Login</td>
                                            <td style="padding:6px 0;color:#0f172a;font-weight:700;font-family:'Courier New',Courier,monospace;">{{ $registration->admin_email }}</td>
                                        </tr>
                                        <tr>
                                            <td style="padding:6px 0;color:#475569;">Kata Sandi Sementara</td>
                                            <td style="padding:6px 0;color:#0f172a;font-weight:700;font-family:'Courier New',Courier,monospace;">{{ $temporaryPassword }}</td>
                                        </tr>
                                        <tr>
                                            <td style="padding:6px 0;color:#475569;">Institusi</td>
                                            <td style="padding:6px 0;color:#0f172a;font-weight:600;">{{ $registration->institution_name }}</td>
                                        </tr>
                                    </table>
                                    <div style="font-size:12px;color:#15803d;margin-top:12px;">
                                        Jaga kerahasiaan kredensial ini dan jangan bagikan kepada pihak yang tidak berwenang.
                                    </div>
                                </div>

                                @if (!empty($registration->note))
                                    <div style="background-color:#f8fafc;border-left:4px solid #3b82f6;padding:12px 16px;margin:18px 0;font-size:13px;color:#334155;">
                                        <strong>Catatan dari Platform Owner:</strong><br>
                                        {{ $registration->note }}
                                    </div>
                                @endif

                                <!-- Onboarding Steps -->
                                <div style="margin:20px 0;">
                                    <div style="font-size:14px;font-weight:700;color:#0f172a;margin-bottom:8px;">Langkah selanjutnya setelah login:</div>
                                    <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.75;color:#475569;">
                                        <li>Masuk menggunakan email dan kata sandi sementara di atas.</li>
                                        <li>Lengkapi profil serta pengaturan institusi Anda.</li>
                                        <li>Buat <strong>Program Akademik</strong>, <strong>Track Peminatan</strong>, dan <strong>Asesmen / Bank Soal</strong>.</li>
                                        <li>Tambahkan akun <strong>Peserta</strong> agar siswa/mahasiswa dapat mengisi asesmen peminatan.</li>
                                    </ol>
                                </div>

                                <!-- CTA Button -->
                                <div style="text-align:center;margin:28px 0 8px 0;">
                                    <a href="{{ $loginUrl }}" style="display:inline-block;background-color:#1e3a8a;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 26px;border-radius:8px;">
                                        Masuk ke Dashboard Admin
                                    </a>
                                </div>
                            @else
                                <div style="display:inline-block;background-color:#fee2e2;color:#991b1b;font-size:12px;font-weight:700;padding:5px 12px;border-radius:999px;margin-bottom:16px;">
                                    STATUS: DITOLAK
                                </div>

                                <h1 style="margin:0 0 12px 0;font-size:20px;line-height:1.4;color:#0f172a;">
                                    Pengajuan Pendaftaran Belum Dapat Disetujui
                                </h1>

                                <p style="margin:0 0 18px 0;font-size:14px;line-height:1.65;color:#475569;">
                                    Halo <strong>{{ $registration->admin_full_name }}</strong>,<br>
                                    Mohon maaf, pengajuan kemitraan untuk <strong>{{ $registration->institution_name }}</strong> (No. <code>{{ $registration->registration_number }}</code>) saat ini <strong>belum dapat disetujui</strong> oleh Platform Owner.
                                </p>

                                @if (!empty($registration->note))
                                    <div style="background-color:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:16px 18px;margin:20px 0;font-size:14px;color:#7f1d1d;line-height:1.6;">
                                        <strong>Alasan Penolakan:</strong><br>
                                        {{ $registration->note }}
                                    </div>
                                @endif

                                <p style="margin:18px 0;font-size:14px;line-height:1.65;color:#475569;">
                                    Anda dapat memperbaiki kelengkapan data sesuai catatan di atas, lalu mengajukan pendaftaran ulang melalui formulir registrasi institusi.
                                </p>

                                <div style="text-align:center;margin:28px 0 8px 0;">
                                    <a href="{{ $registerUrl }}" style="display:inline-block;background-color:#1e3a8a;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:8px;margin-right:8px;">
                                        Ajukan Pendaftaran Ulang
                                    </a>
                                    <a href="{{ $statusUrl }}" style="display:inline-block;background-color:#f1f5f9;color:#1e293b;text-decoration:none;font-size:14px;font-weight:600;padding:12px 20px;border-radius:8px;">
                                        Lihat Detail Status
                                    </a>
                                </div>
                            @endif
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color:#f8fafc;padding:20px 32px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;line-height:1.6;">
                            Email ini dikirim otomatis oleh sistem <strong>POTENSI</strong>. Nomor pengajuan: {{ $registration->registration_number }}.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
