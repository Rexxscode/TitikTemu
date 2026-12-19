<?php

namespace App\Http\Requests;

use App\Domain\Enums\RejectionReason;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStatementRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'status' => ['required', Rule::in(['approved', 'rejected'])],
            'rejection_reason' => ['nullable', 'required_if:status,rejected', Rule::enum(RejectionReason::class)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'status.required' => 'Status moderasi wajib dipilih.',
            'status.in' => 'Status moderasi harus approved atau rejected.',
            'rejection_reason.required_if' => 'Alasan penolakan wajib dipilih.',
            'rejection_reason.enum' => 'Alasan penolakan tidak dikenali.',
        ];
    }
}
