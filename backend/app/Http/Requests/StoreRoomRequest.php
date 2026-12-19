<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRoomRequest extends FormRequest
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
            'title' => ['required', 'string', 'max:160'],
            'question' => ['required', 'string', 'max:500'],
            'description' => ['nullable', 'string', 'max:2000'],
            'language' => ['required', Rule::in(['id', 'en'])],
            'category' => ['nullable', 'string', 'max:80'],
            'academic_year' => ['nullable', 'string', 'max:16'],
            'moderation_enabled' => ['sometimes', 'boolean'],
            'seeds' => ['required', 'array', 'min:3', 'max:5'],
            'seeds.*' => ['required', 'string', 'max:200', 'distinct'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'title.required' => 'Judul ruang wajib diisi.',
            'title.max' => 'Judul ruang maksimal 160 karakter.',
            'question.required' => 'Pertanyaan utama wajib diisi.',
            'question.max' => 'Pertanyaan utama maksimal 500 karakter.',
            'description.max' => 'Deskripsi maksimal 2000 karakter.',
            'language.in' => 'Bahasa utama harus id atau en.',
            'seeds.required' => 'Isi 3 sampai 5 pernyataan pemantik.',
            'seeds.min' => 'Minimal 3 pernyataan pemantik.',
            'seeds.max' => 'Maksimal 5 pernyataan pemantik.',
            'seeds.*.required' => 'Pernyataan pemantik tidak boleh kosong.',
            'seeds.*.max' => 'Setiap pernyataan pemantik maksimal 200 karakter.',
            'seeds.*.distinct' => 'Pernyataan pemantik tidak boleh duplikat.',
        ];
    }
}
