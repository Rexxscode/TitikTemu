<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreVoteRequest extends FormRequest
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
            'statement_id' => ['required', 'integer', 'min:1'],
            'value' => ['required', 'integer', Rule::in([1, -1, 0])],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'statement_id.required' => 'Pernyataan wajib dipilih.',
            'value.in' => 'Nilai suara harus 1 (setuju), -1 (tidak setuju), atau 0 (lewat).',
        ];
    }
}
