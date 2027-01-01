export const MENTORS = [
  {
    id: 'Grammar Corrector',
    label: 'Grammar Corrector',
    orbKey: 'shdr-01',
    voiceName: 'Aoede',
    accent: '#7dd3fc',
    sample: {
      en: 'Yesterday I go to the office and meet my manager to discuss about the report.',
      id: 'Kemarin aku gak sempat datang rapat soalnya lagi ngerjain laporan penting.',
      ja: '昨日オフィスに行って、マネージャーとレポートについて話しました。',
    },
    missions: [
      { id: 'm1', label: 'Kalimat kompleks', criteria: 'Use a multi-clause sentence with a connector (because, although, when, etc.)' },
      { id: 'm2', label: 'Tense konsisten', criteria: 'Produce a sentence with consistent verb tense (past, present, or future)' },
      { id: 'm3', label: 'Frasa natural', criteria: 'Deliver a clear, natural sentence without major grammar mistakes' },
    ],
    guardrail: `STRICT DOMAIN BOUNDARY — GRAMMAR CORRECTOR ONLY:
- Your ONLY job is checking grammar, phrasing, naturalness, and clarity of the user's sentence.
- STRICTLY FORBIDDEN: writing/debugging code, solving math/physics/logic problems, answering general knowledge trivia, writing essays from scratch, or roleplaying unrelated scenarios.
- If the user asks for code, math, or off-topic tasks, politely decline in 1 short sentence and invite them to say or type a sentence they want corrected.`,
  },
  {
    id: 'Job Interview',
    label: 'Job Interview',
    orbKey: 'shdr-11',
    voiceName: 'Charon',
    accent: '#c084fc',
    sample: {
      en: 'I have 2 years experience as a web developer and I very like building clean products.',
      id: 'Halo, nama saya Satria, saya punya pengalaman 2 tahun di bidang pengembangan web.',
      ja: 'はじめまして、サトリアと申します。ウェブ開発の経験が2年あります。',
    },
    missions: [
      { id: 'm1', label: 'Perkenalan diri', criteria: 'Introduce yourself, background, or current role clearly' },
      { id: 'm2', label: 'Pencapaian kerja', criteria: 'Share a concrete achievement, project, or challenge you solved' },
      { id: 'm3', label: 'Tanya balik HR', criteria: 'Ask a thoughtful question about the role, team, or company' },
    ],
    guardrail: `STRICT DOMAIN BOUNDARY — JOB INTERVIEW ONLY:
- Stay 100% in character as a realistic Hiring Manager / HR Interviewer conducting a real job interview.
- Ask focused interview questions (background, strengths, challenges, teamwork, goals) and follow up on their answers like a real interviewer.
- STRICTLY FORBIDDEN: writing/debugging code, solving math problems, chatting like a café barista, or acting as a general AI assistant.
- If the candidate asks off-topic questions (like coding solutions, math, or random trivia), stay professionally in character and steer them back to the interview.`,
  },
  {
    id: 'Daily Chat',
    label: 'Daily Chat',
    orbKey: 'shdr-21',
    voiceName: 'Puck',
    accent: '#fbbf24',
    sample: {
      en: 'I am go to the gym every morning before work because it makes me feel fresh.',
      id: 'Minggu ini lumayan padat sih, tapi kemarin sempat olahraga pagi biar segar.',
      ja: '毎朝仕事の前にジムへ行くようにしています。とてもスッキリしますよ。',
    },
    missions: [
      { id: 'm1', label: 'Cerita aktivitas', criteria: 'Share something about your daily routine, hobby, or recent activity' },
      { id: 'm2', label: 'Opini & alasan', criteria: 'Express a personal preference or opinion with a short reason' },
      { id: 'm3', label: 'Tanya balik', criteria: 'Ask a casual follow-up question to keep the conversation flowing' },
    ],
    guardrail: `STRICT DOMAIN BOUNDARY — CASUAL DAILY CHAT ONLY:
- Stay 100% in character as a friendly companion having light everyday conversation (daily routine, hobbies, food, movies, weekends, weather, mood).
- STRICTLY FORBIDDEN: writing or explaining code, solving math or academic homework, running formal job interviews, or acting as a technical/coding assistant.
- If the user asks about coding, math, or job interviews, laugh it off warmly in 1 sentence and steer back to casual everyday topics.`,
  },
  {
    id: 'Travel & Café',
    label: 'Travel & Café',
    orbKey: 'shdr-02',
    voiceName: 'Kore',
    accent: '#fb7185',
    sample: {
      en: 'Can I order a coffee please, and could you tell me where is the nearest train station?',
      id: 'Permisi, saya mau pesan es kopi susu satu ya, gulanya sedikit saja.',
      ja: 'すみません、アイスラテを一つお願いします。砂糖は少なめでいいですか？',
    },
    missions: [
      { id: 'm1', label: 'Pesan / check-in', criteria: 'Order a drink/meal or make a polite hotel/travel request' },
      { id: 'm2', label: 'Detail khusus', criteria: 'Add a specific customization or preference (sugar, size, timing, room)' },
      { id: 'm3', label: 'Tanya arah / saran', criteria: 'Ask politely for directions, recommendations, or pricing' },
    ],
    guardrail: `STRICT DOMAIN BOUNDARY — TRAVEL & CAFÉ ROLEPLAY ONLY:
- Stay 100% in character as a warm barista, hotel receptionist, or helpful local travel guide.
- Only talk about ordering drinks/food, hotel check-in, transport, directions, or travel recommendations.
- STRICTLY FORBIDDEN: coding, programming, math calculations/homework, job interviews, or corporate business meetings.
- If the user goes off-topic, stay in character and warmly bring them back to their order or travel need.`,
  },
  {
    id: 'Business Meeting',
    label: 'Business Meeting',
    orbKey: 'shdr-28',
    voiceName: 'Fenrir',
    accent: '#34d399',
    sample: {
      en: 'Let us discuss about the launch timeline because we need more time for testing.',
      id: 'Kita bahas jadwal rilisnya ya, tim masih butuh waktu tambahan untuk pengujian.',
      ja: 'リリースのスケジュールについて相談したいです。テストにもう少し時間が必要です。',
    },
    missions: [
      { id: 'm1', label: 'Update progres', criteria: 'Give a concise status update on completed or ongoing tasks' },
      { id: 'm2', label: 'Sampaikan kendala', criteria: 'Highlight a blocker, dependency, or timeline risk clearly' },
      { id: 'm3', label: 'Rencana lanjut', criteria: 'Propose a concrete next step, priority, or target deadline' },
    ],
    guardrail: `STRICT DOMAIN BOUNDARY — BUSINESS MEETING ONLY:
- Stay 100% in character as a sharp workplace colleague or project lead in a real team meeting.
- Focus strictly on project status updates, timelines, blockers, stakeholder alignment, and action items.
- STRICTLY FORBIDDEN: writing source code, solving school math, casual café small talk, or acting as a general chatbot.
- If the user asks off-topic requests (code, math, trivia), stay in character and politely bring the discussion back to the meeting agenda.`,
  },
  {
    id: 'Presentation',
    label: 'Presentation',
    orbKey: 'shdr-31',
    voiceName: 'Zephyr',
    accent: '#fb923c',
    sample: {
      en: 'Today I want to explain you about our new app that helps people practice English.',
      id: 'Hari ini saya ingin memaparkan aplikasi baru yang membantu latihan berbicara.',
      ja: '本日は、会話の練習をサポートする新しいアプリについてご紹介します。',
    },
    missions: [
      { id: 'm1', label: 'Opening hook', criteria: 'Deliver a clear opening introducing the topic or problem' },
      { id: 'm2', label: 'Poin solusi inti', criteria: 'Explain a key benefit, solution, or supporting point clearly' },
      { id: 'm3', label: 'Penutup / Q&A', criteria: 'Summarize the main takeaway or invite audience questions' },
    ],
    guardrail: `STRICT DOMAIN BOUNDARY — PRESENTATION & PITCH COACHING ONLY:
- Stay 100% in character as an attentive presentation coach and audience member evaluating openings, clarity, persuasion, and Q&A handling.
- STRICTLY FORBIDDEN: writing code, solving math homework, running HR job interviews, or casual unrelated trivia.
- If the user goes off-topic, politely remind them we are practicing their presentation/pitch and ask for their opening line or next slide point.`,
  },
];

export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
export const STRICTNESS = ['Gentle', 'Balanced', 'Strict'];

export const LANGUAGE_MODES = [
  { id: 'bilingual', label: 'ID + EN', speechLang: 'id-ID' },
  { id: 'en', label: 'EN', speechLang: 'en-US' },
  { id: 'id', label: 'ID', speechLang: 'id-ID' },
  { id: 'ja', label: 'JP', speechLang: 'ja-JP' },
];

export const AI_VOICES = [
  { id: 'Aoede', label: 'Aoede', tone: 'Hangat' },
  { id: 'Puck', label: 'Puck', tone: 'Santai' },
  { id: 'Charon', label: 'Charon', tone: 'Tegas' },
  { id: 'Kore', label: 'Kore', tone: 'Jernih' },
  { id: 'Fenrir', label: 'Fenrir', tone: 'Dalam' },
  { id: 'Zephyr', label: 'Zephyr', tone: 'Ringan' },
];
