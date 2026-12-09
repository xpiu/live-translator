// Demo content: sample phrases, never a real transcript.
// SAMPLES loop in rehearsal mode (open the app with ?demo); SCENE is the
// 30-second demo started from Settings. Neither uses the microphone or an API.

// The rehearsal samples: a Saturday-morning design workshop in English and
// Spanish. The 30-second SCENE below uses the same pair.
export const SAMPLE_LANGUAGES = ['en-US', 'es-ES'];

export const SAMPLES = [
  { source: 'en-US', original: "Good morning, and welcome to today's workshop.", translation: 'Buenos días y bienvenidos al taller de hoy.' },
  { source: 'es-ES', original: 'Gracias a todos por venir.', translation: 'Thank you all for coming.' },
  { source: 'en-US', original: "Let's get started.", translation: 'Empecemos.' },
  { source: 'es-ES', original: '¿Alguien tiene alguna pregunta?', translation: 'Does anyone have a question?' },
  {
    source: 'en-US',
    original: 'This morning we have three short talks, followed by a hands-on session, and there will be coffee and pastries at the back of the room during the break.',
    translation: 'Esta mañana tenemos tres charlas breves, seguidas de una sesión práctica, y durante la pausa habrá café y bollería al fondo de la sala.',
  },
  { source: 'es-ES', original: 'Trabajo como diseñadora de producto en Valencia desde hace tres años.', translation: 'I have been working as a product designer in Valencia for three years.' },
  { source: 'en-US', original: 'Please speak slowly so the translation can keep up.', translation: 'Por favor, hablad despacio para que la traducción pueda seguir el ritmo.' },
  {
    source: 'es-ES',
    original: 'Antes de empezar, quiero dar las gracias a la organización, a los voluntarios que han preparado la sala y el café, y a todos vosotros por dedicar vuestro sábado por la mañana a estar aquí, porque sé que muchos habéis venido en tren desde otras ciudades.',
    translation: 'Before we start, I want to thank the organisers, the volunteers who set up the room and the coffee, and all of you for spending your Saturday morning here, because I know many of you came by train from other cities.',
  },
  { source: 'es-ES', original: 'La siguiente parte tratará sobre el diseño accesible.', translation: 'The next part will be about accessible design.' },
];

// The 30-second demo started from Settings: a short conversation about how AI
// helps people speak to each other. An English speaker who knows no Spanish
// and a Spanish speaker who barely speaks English take turns.
// Times are seconds from the start: the speaker talks from `from` to `to`
// (the status dot and waveform light up), and the caption lands LATENCY
// later, as a real translation would. The scene is labelled "Demo" on screen
// for its whole length.

export const SCENE = {
  duration: 30,
  latency: 0.6,
  lines: [
    {
      speaker: 'host', from: 0.8, to: 4.0, source: 'en-US', target: 'es-ES',
      original: "Hi Lucía, thanks for joining us. I don't speak any Spanish, so AI is translating for us today.",
      translation: 'Hola, Lucía, gracias por acompañarnos. No hablo nada de español, así que hoy la IA traduce por nosotros.',
    },
    {
      speaker: 'guest', from: 5.0, to: 7.4, source: 'es-ES', target: 'en-US',
      original: '¡Encantada! Y yo apenas hablo inglés, pero aquí estamos, conversando.',
      translation: 'Nice to meet you! And I barely speak English, but here we are, talking.',
    },
    {
      speaker: 'host', from: 8.5, to: 10.4, source: 'en-US', target: 'es-ES',
      original: 'How does AI help the people you work with?',
      translation: '¿Cómo ayuda la IA a las personas con las que trabajas?',
    },
    {
      speaker: 'guest', from: 11.5, to: 15.0, source: 'es-ES', target: 'en-US',
      original: 'Trabajo en una clínica en Sevilla. Muchos pacientes no hablan español, y ahora pueden explicar lo que les pasa con sus propias palabras.',
      translation: "I work at a clinic in Seville. Many patients don't speak Spanish, and now they can explain what's wrong in their own words.",
    },
    {
      speaker: 'host', from: 16.2, to: 18.3, source: 'en-US', target: 'es-ES',
      original: 'So nobody has to wait to be understood?',
      translation: '¿Así que nadie tiene que esperar para que lo entiendan?',
    },
    {
      speaker: 'guest', from: 19.5, to: 22.3, source: 'es-ES', target: 'en-US',
      original: 'Exacto. La IA no sustituye a las personas: nos ayuda a entendernos.',
      translation: "Exactly. AI doesn't replace people: it helps us understand each other.",
    },
    {
      speaker: 'host', from: 23.4, to: 25.8, source: 'en-US', target: 'es-ES',
      original: "Which is exactly what we're doing right now. Thank you, Lucía!",
      translation: 'Que es justo lo que estamos haciendo ahora mismo. ¡Gracias, Lucía!',
    },
  ],
};
