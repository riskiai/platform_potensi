<?php

namespace App\Mail;

use App\Models\InstitutionRegistration;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class InstitutionReviewedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly InstitutionRegistration $registration,
        public readonly string $decision,
        public readonly ?string $temporaryPassword,
        public readonly string $loginUrl,
        public readonly string $statusUrl,
        public readonly string $registerUrl,
    ) {}

    public function envelope(): Envelope
    {
        $subject = $this->decision === 'approved'
            ? "[POTENSI] Selamat! Pendaftaran {$this->registration->institution_name} Disetujui — Akun Login Siap Digunakan"
            : "[POTENSI] Pembaruan Status Pendaftaran {$this->registration->institution_name}";

        return new Envelope(
            subject: $subject,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.institution-reviewed',
        );
    }
}
