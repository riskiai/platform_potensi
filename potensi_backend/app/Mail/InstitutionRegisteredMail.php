<?php

namespace App\Mail;

use App\Models\InstitutionRegistration;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class InstitutionRegisteredMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly InstitutionRegistration $registration,
        public readonly string $statusUrl,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "[POTENSI] Pendaftaran Institusi Diterima — {$this->registration->registration_number}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.institution-registered',
        );
    }
}
