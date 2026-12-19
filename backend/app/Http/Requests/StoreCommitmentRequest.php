<?php

namespace App\Http\Requests;

use App\Domain\Enums\CommitmentStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCommitmentRequest extends FormRequest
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
            'statement_id' => ['nullable', 'integer', 'min:1'],
            'title' => ['required', 'string', 'max:200'],
            'owner_name' => ['required', 'string', 'max:120'],
            'due_date' => ['required', 'date_format:Y-m-d'],
            'status' => ['sometimes', Rule::enum(CommitmentStatus::class)],
            'update_note' => ['nullable', 'string', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'title.required' => 'Teks komitmen wajib diisi.',
            'owner_name.required' => 'Penanggung jawab wajib diisi.',
            'due_date.required' => 'Target tanggal wajib diisi.',
            'due_date.date_format' => 'Format tanggal harus YYYY-MM-DD.',
        ];
    }
}
