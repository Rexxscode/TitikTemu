import type { Language } from '../services/types'

export interface LocalizedText {
  id: string
  en: string
}

export interface RoomTemplate {
  id: string
  icon: 'book' | 'flag' | 'mic'
  tone: 'pine' | 'vermillion' | 'gold'
  title: LocalizedText
  description: LocalizedText
  category: LocalizedText
  question: LocalizedText
  context: LocalizedText
  seeds: { id: string[]; en: string[] }
}

export function pickLocalized(value: LocalizedText, language: Language): string {
  return value[language] ?? value.id
}

export const ROOM_TEMPLATES: RoomTemplate[] = [
  {
    id: 'kebijakan-sekolah',
    icon: 'book',
    tone: 'pine',
    title: { id: 'Musyawarah Jam Belajar', en: 'Study Hours Deliberation' },
    description: {
      id: 'Kebijakan jam belajar, istirahat, dan kegiatan tambahan untuk satu semester.',
      en: 'Study hours, breaks, and extra activities for one semester.',
    },
    category: { id: 'Kebijakan Sekolah', en: 'School Policy' },
    question: {
      id: 'Bagaimana kebijakan jam belajar yang adil untuk semua siswa?',
      en: 'What study-hour policy is fair for all students?',
    },
    context: {
      id: 'Forum aspirasi OSIS bersama perwakilan kelas untuk menyusun rekomendasi jadwal belajar semester depan.',
      en: 'A student council forum with class representatives to draft next semester’s learning schedule recommendation.',
    },
    seeds: {
      id: [
        'Jam belajar tambahan sebaiknya diumumkan minimal tiga hari sebelumnya.',
        'Kegiatan ekstrakurikuler tidak boleh mengurangi jam istirahat siswa.',
        'Siswa perlu diberi pilihan belajar mandiri di perpustakaan.',
        'Evaluasi jam belajar dilakukan bersama perwakilan siswa setiap akhir semester.',
        'Sekolah sebaiknya menyediakan ruang belajar tenang di luar jam pelajaran.',
      ],
      en: [
        'Extra study sessions should be announced at least three days in advance.',
        'Extracurricular activities must not cut into students’ break time.',
        'Students need the option of independent study in the library.',
        'Study hours should be reviewed with student representatives every semester.',
        'The school should provide quiet study spaces outside class hours.',
      ],
    },
  },
  {
    id: 'evaluasi-acara',
    icon: 'flag',
    tone: 'vermillion',
    title: { id: 'Evaluasi Pekan Olahraga', en: 'Sports Week Review' },
    description: {
      id: 'Meninjau pelaksanaan pekan olahraga sekolah: jadwal, wasit, konsumsi, dan partisipasi.',
      en: 'Reviewing the school sports week: schedule, referees, catering, and participation.',
    },
    category: { id: 'Evaluasi Acara', en: 'Event Review' },
    question: {
      id: 'Apa yang perlu dipertahankan dan diperbaiki dari pekan olahraga tahun ini?',
      en: 'What should we keep and improve from this year’s sports week?',
    },
    context: {
      id: 'Musyawarah panitia dan perwakilan peserta setelah pekan olahraga selesai, sebelum penyusunan laporan pertanggungjawaban.',
      en: 'A forum of organisers and participant representatives after the sports week, before the final report is written.',
    },
    seeds: {
      id: [
        'Jadwal pertandingan sebaiknya diumumkan minimal tiga hari sebelum acara.',
        'Konsumsi peserta sudah cukup dan tepat waktu.',
        'Setiap cabang beregu membutuhkan minimal dua wasit pendamping.',
        'Area tunggu peserta perlu dilengkapi tenda peneduh.',
        'Pertandingan final sebaiknya dilaksanakan pada jam pelajaran terakhir.',
      ],
      en: [
        'Match schedules should be announced at least three days before the event.',
        'Catering for participants was sufficient and on time.',
        'Every team event needs at least two assistant referees.',
        'The waiting area needs shaded tents for participants.',
        'Finals should be held during the last class period.',
      ],
    },
  },
  {
    id: 'studi-kasus-kompetisi',
    icon: 'mic',
    tone: 'gold',
    title: { id: 'Gagasan Lomba Debat Sekolah', en: 'School Debate Competition Ideas' },
    description: {
      id: 'Menghimpun gagasan peserta untuk format, tema, dan hadiah lomba debat antarkelas.',
      en: 'Collecting participant ideas for the format, topics, and prizes of the inter-class debate.',
    },
    category: { id: 'Kegiatan Komunitas', en: 'Community Activity' },
    question: {
      id: 'Bagaimana format lomba debat antarkelas yang seru sekaligus adil untuk semua tim?',
      en: 'What inter-class debate format is both exciting and fair for every team?',
    },
    context: {
      id: 'Ruang curah gagasan pengurus MPK bersama kapten tim debat sebelum buku panduan lomba disusun.',
      en: 'An idea-gathering room for student council officers and debate captains before the rulebook is drafted.',
    },
    seeds: {
      id: [
        'Setiap tim berhak mengirim satu juru bicara untuk setiap sesi.',
        'Tema debat diumumkan minimal dua hari sebelum pertandingan.',
        'Penilaian juri sebaiknya mencakup isi argumen, bukan hanya cara berbicara.',
        'Tim yang kalah tetap mendapat sesi masukan dari juri.',
      ],
      en: [
        'Each team may field one speaker per session.',
        'Debate motions should be announced at least two days before the match.',
        'Judging should weigh argument quality, not only speaking style.',
        'Losing teams still receive a feedback session from the judges.',
      ],
    },
  },
]
