<?php

namespace App\Http\Requests;

use App\Domain\Enums\CommitmentStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCommitmentRequest extends FormRequest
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
            'title' => ['sometimes', 'string', 'max:200'],
            'owner_name' => ['sometimes', 'string', 'max:120'],
            'due_date' => ['sometimes', 'date_format:Y-m-d'],
            'status' => ['sometimes', Rule::enum(CommitmentStatus::class)],
            'update_note' => ['nullable', 'string', 'max:500'],
        ];
    }
}
