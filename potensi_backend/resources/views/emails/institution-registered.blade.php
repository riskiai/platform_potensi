<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Pendaftaran Institusi Diterima — POTENSI</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f6fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f6fb;padding:32px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
                    <!-- Header -->
                    <tr>
                        <td style="background-color:#1e3a8a;padding:28px 32px;text-align:left;">
                            <div style="font-size:22px;font-weight:800;letter-spacing:0.5px;color:#ffffff;">POTENSI</div>
                            <div style="font-size:13px;color:#cbd5e1;margin-top:4px;">Platform Rekomendasi Peminatan Akademik Terpadu</div>
                        </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                        <td style="padding:32px;">
                            <div style="display:inline-block;background-color:#fef3c7;color:#92400e;font-size:12px;font-weight:700;padding:5px 12px;border-radius:999px;margin-bottom:16px;">
                                STATUS: MENUNGGU PENINJAUAN
                            </div>

                            <h1 style="margin:0 0 12px 0;font-size:20px;line-height:1.4;color:#0f172a;">
                                Pendaftaran Institusi Berhasil Diterima
                            </h1>

                            <p style="margin:0 0 18px 0;font-size:14px;line-height:1.65;color:#475569;">
                                Halo <strong>{{ $registration->admin_full_name }}</strong>,<br>
                                Terima kasih telah mengajukan pendaftaran kemitraan institusi <strong>{{ $registration->institution_name }}</strong> di platform <strong>POTENSI</strong>.
                                Pengajuan Anda telah masuk ke sistem kami dan saat ini sedang menunggu peninjauan oleh Platform Owner.
                            </p>

                            <!-- Registration Number Box -->
                            <div style="background-color:#eff6ff;border:1px dashed #3b82f6;border-radius:10px;padding:18px 20px;margin:20px 0;text-align:center;">
                                <div style="font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:0.8px;">Nomor Pengajuan</div>
                                <div style="font-size:22px;font-weight:800;font-family:'Courier New',Courier,monospace;color:#1e3a8a;margin-top:6px;">
                                    {{ $registration->registration_number }}
                                </div>
                                <div style="font-size:12px;color:#64748b;margin-top:6px;">
                                    Simpan nomor ini untuk memantau status pengajuan Anda.
                                </div>
                            </div>

                            <!-- Summary Table -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin:20px 0;font-size:13px;">
                                <tr>
                                    <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;width:42%;">Nama Institusi</td>
                                    <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#0f172a;font-weight:600;">{{ $registration->institution_name }}</td>
                                </tr>
                                <tr>
                                    <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Jenis Institusi</td>
                                    <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#0f172a;">{{ ucwords(str_replace('_', ' ', $registration->institution_type)) }}</td>
                                </tr>
                                <tr>
                                    <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Email Institusi</td>
                                    <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#0f172a;">{{ $registration->institution_email }}</td>
                                </tr>
                                <tr>
                                    <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Penanggung Jawab</td>
                                    <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#0f172a;">{{ $registration->admin_full_name }} ({{ $registration->admin_position }})</td>
                                </tr>
                                <tr>
                                    <td style="padding:8px 0;color:#64748b;">Email Penanggung Jawab</td>
                                    <td style="padding:8px 0;color:#0f172a;">{{ $registration->admin_email }}</td>
                                </tr>
                            </table>

                            <p style="margin:18px 0;font-size:14px;line-height:1.65;color:#475569;">
                                Setelah pengajuan Anda disetujui oleh Platform Owner, kami akan mengirimkan email lanjutan berisi <strong>informasi akun login dan kata sandi sementara</strong> agar Anda dapat langsung mengakses Dashboard Admin Institusi.
                            </p>

                            <!-- CTA Button -->
                            <div style="text-align:center;margin:28px 0 8px 0;">
                                <a href="{{ $statusUrl }}" style="display:inline-block;background-color:#1e3a8a;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:8px;">
                                    Cek Status Pengajuan
                                </a>
                            </div>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color:#f8fafc;padding:20px 32px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;line-height:1.6;">
                            Email ini dikirim otomatis oleh sistem <strong>POTENSI</strong>. Jika Anda tidak merasa melakukan pendaftaran ini, Anda dapat mengabaikan email ini.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
