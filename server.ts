import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// ─── Multi-key Gemini Failover Pool (1 Primary + up to 3 Backups from Secrets) ───
interface GeminiSlot {
  slot: number; // 1 = primary, 2..4 = backups
  key: string;
  ai: GoogleGenAI;
  audioAi: GoogleGenAI;
}

const slotCache = new Map<string, GeminiSlot>();

function getGeminiSlots(): GeminiSlot[] {
  const candidates: Array<{ slot: number; key: string | undefined }> = [
    { slot: 1, key: process.env.GEMINI_API_KEY },
    { slot: 2, key: process.env.GEMINI_API_KEY_2 },
    { slot: 3, key: process.env.GEMINI_API_KEY_3 },
    { slot: 4, key: process.env.GEMINI_API_KEY_4 },
  ];

  const active: GeminiSlot[] = [];
  const seen = new Set<string>();

  for (const c of candidates) {
    const trimmed = (c.key || '').trim();
    if (!trimmed || trimmed.startsWith('MY_GEMINI_API_KEY') || seen.has(trimmed)) continue;
    seen.add(trimmed);
    let cached = slotCache.get(trimmed);
    if (!cached) {
      cached = {
        slot: c.slot,
        key: trimmed,
        ai: new GoogleGenAI({
          apiKey: trimmed,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        }),
        audioAi: new GoogleGenAI({
          apiKey: trimmed,
          apiVersion: 'v1beta',
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        }),
      };
      slotCache.set(trimmed, cached);
    }
    active.push(cached);
  }
  return active;
}

function isFailoverEligible(err: unknown): boolean {
  const anyErr = err as { status?: number; statusCode?: number; message?: string };
  const status = Number(anyErr?.status || anyErr?.statusCode || 0);
  const msg = String(anyErr?.message || '').toLowerCase();
  return (
    status === 429 ||
    msg.includes('resource_exhausted') ||
    msg.includes('rate limit') ||
    msg.includes('quota') ||
    msg.includes('too_many_requests') ||
    msg.includes('token') && msg.includes('limit')
  );
}

async function runWithGeminiFailover<T>(
  label: string,
  fn: (slot: GeminiSlot) => Promise<T>
): Promise<{ result: T; keySlotUsed: number; usedBackup: boolean }> {
  const slots = getGeminiSlots();
  if (slots.length === 0) {
    const missingErr = new Error(
      'GEMINI_API_KEY belum tersedia di server. Silakan atur di Settings > Secrets.'
    ) as Error & { status?: number };
    missingErr.status = 500;
    throw missingErr;
  }

  let lastErr: unknown;
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    try {
      const result = await fn(slot);
      return {
        result,
        keySlotUsed: slot.slot,
        usedBackup: slot.slot > 1,
      };
    } catch (err) {
      lastErr = err;
      const canRetry = i < slots.length - 1 && isFailoverEligible(err);
      if (canRetry) {
        console.warn(
          `[${label}] Kunci API #${slot.slot} terkena batas kuota. Otomatis beralih ke kunci cadangan #${slots[i + 1].slot}...`
        );
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

// ─── Allowed Visual Catalog Enums ───────────────────────────────────────────
const ALLOWED_ENVS = [
  'sunny_sky',
  'ocean',
  'space',
  'lab',
  'volcano',
  'forest',
  'weather',
  'human_body',
  'garden_underground',
  'desert_dinosaurs',
  'rainbow_meadow',
  'polar_ice',
  'city_street',
  'kitchen_science',
  'river_water_cycle',
  'outer_solar_system',
  'microscopic_world',
  'music_sound_waves',
];

const ALLOWED_DIAGRAMS = [
  'none',
  'water_cycle',
  'light_prism',
  'volcano_cross_section',
  'photosynthesis',
  'atom_orbit',
  'solar_orbit',
  'sound_wave',
  'magnet_field',
  'convection_heat',
  'food_chain',
  'heart_circulation',
  'scale_comparison',
];

const ALLOWED_PROPS = [
  'planet_saturn',
  'earth',
  'moon',
  'sun',
  'star',
  'rocket',
  'atom',
  'dna',
  'flask_bubbling',
  'beaker',
  'test_tube',
  'microscope',
  'telescope',
  'magnifying_glass',
  'lightbulb',
  'volcano_mini',
  'cloud',
  'raindrop',
  'lightning',
  'rainbow',
  'heart',
  'leaf',
  'seed',
  'magnet',
  'battery',
  'thermometer',
  'apple',
  'fish',
  'book',
  'clock',
  'gear',
  'bubble',
  'snowflake',
  'penguin',
];

const ALLOWED_SFX = [
  'pop',
  'whoosh',
  'boing',
  'sparkle',
  'wow',
  'boom',
  'ding',
  'bubbles',
  'zap',
  'chime',
];

const ALLOWED_EXPRESSIONS = [
  'happy',
  'curious',
  'amazed',
  'thinking',
  'shocked',
  'laugh',
  'proud',
  'sleepy',
  'excited',
  'idea',
  'confused',
  'wink',
  'determined',
];

const ALLOWED_HATS = [
  'none',
  'scientist_hair',
  'goggles',
  'cap',
  'explorer',
  'astronaut',
  'glasses',
  'crown',
  'bow',
  'headband',
  'wizard',
];

const ALLOWED_POSES = [
  'wave',
  'point_up',
  'point_right',
  'jump',
  'think',
  'cheer',
  'explain',
  'hold',
  'walk',
  'surprised',
  'high_five',
  'point_at_friend',
  'shrug',
  'salute',
  'listen',
  'run',
  'celebrate',
  'look_up',
];

const ALLOWED_INTERACTIONS = [
  'none',
  'high_five',
  'debate',
  'show_and_tell',
  'celebrate',
  'compare',
];

const ALLOWED_BUBBLES = ['none', 'exclaim', 'question', 'idea', 'star', 'music', 'heart'];

// ─── JSON Schemas ───────────────────────────────────────────────────────────
const NARRATIVE_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Catchy short kid-friendly video title (no em dashes).',
    },
    hook: {
      type: 'string',
      description: 'Best punchy opening curiosity hook line for the first 3 seconds.',
    },
    hookOptions: {
      type: 'array',
      items: { type: 'string' },
      description: '3 distinct catchy opening curiosity hook alternatives for the first 3 seconds.',
    },
    fullNarration: {
      type: 'string',
      description:
        'Complete smooth spoken narration ready to paste directly into ElevenLabs. Must start with the hook, explain the science simply with vivid examples, and end with a cheerful follow call-to-action.',
    },
    scienceFactSummary: {
      type: 'string',
      description: 'One-sentence verified science takeaway.',
    },
    followCta: {
      type: 'string',
      description: 'The cheerful closing sentence asking kids/viewers to follow for more science stories.',
    },
  },
  required: ['title', 'hook', 'hookOptions', 'fullNarration', 'scienceFactSummary', 'followCta'],
};

const ALIGNED_SCENES_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    scienceFactSummary: { type: 'string' },
    scenes: {
      type: 'array',
      description: 'Chronological scenes covering the entire audio from 0s to totalDuration exactly.',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          start: { type: 'number', description: 'Start time in seconds (starts at 0 for first scene).' },
          end: { type: 'number', description: 'End time in seconds (last scene ends at totalDuration).' },
          narration: {
            type: 'string',
            description: 'Exact verbatim words spoken during this scene from the transcript.',
          },
          says: {
            type: 'array',
            items: { type: 'string' },
            description: '2 to 4 lowercase keywords that appear in this scene narration.',
          },
          env: { type: 'string', enum: ALLOWED_ENVS },
          diagram: {
            type: 'string',
            enum: ALLOWED_DIAGRAMS,
            description: 'Animated science process diagram ONLY when specifically explaining one of those 12 mechanisms. Otherwise use "none" so the bespoke custom cartoon illustration takes center stage!',
          },
          illustrationSubject: {
            type: 'string',
            description: 'Exact literal real-world subject spoken in this scene (e.g. "macan oranye loreng hitam mengaum ceria", "uang kertas hijau dan koin emas berkilau", "pohon rindang hijau dengan akar kuat", "burung biru terbang mengepakkan sayap").',
          },
          illustrationSvg: {
            type: 'string',
            description: 'Bespoke vibrant kid-friendly cartoon SVG (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">...</svg>) illustrating the EXACT literal subject spoken in this scene. Transparent background (NO full-canvas background rect). Use 10 to 24 crisp bold vector shapes with thick dark comic ink outline stroke="#221c22" stroke-width="6" stroke-linejoin="round" stroke-linecap="round".',
          },
          interaction: {
            type: 'string',
            enum: ALLOWED_INTERACTIONS,
            description: 'Two-character interaction choreography if 2 characters are present.',
          },
          cameraMove: {
            type: 'string',
            enum: ['push_in', 'pull_out', 'pan_left', 'pan_right', 'bounce_zoom', 'float'],
          },
          transition: { type: 'string', enum: ['whip', 'cut'] },
          kineticTag: {
            type: 'string',
            description: 'Optional short formal symbol/number (max 16 chars) like "100°C", "H₂O", "365 hari" that does not repeat spoken words. Empty string if none.',
          },
          impactAt: { type: 'number', description: '0 for none, or 0.1 to 0.85 for burst/shake emphasis.' },
          accentColor: { type: 'string', description: 'Vibrant hex color matching scene mood.' },
          characters: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                x: { type: 'number' },
                y: { type: 'number' },
                scale: { type: 'number' },
                shirtColor: { type: 'string' },
                shoeColor: { type: 'string' },
                hat: { type: 'string', enum: ALLOWED_HATS },
                expression: { type: 'string', enum: ALLOWED_EXPRESSIONS },
                pose: { type: 'string', enum: ALLOWED_POSES },
                facing: { type: 'string', enum: ['left', 'right'] },
                bubble: { type: 'string', enum: ALLOWED_BUBBLES },
              },
              required: ['name', 'x', 'y', 'scale', 'shirtColor', 'shoeColor', 'hat', 'expression', 'pose', 'facing', 'bubble'],
            },
          },
          props: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: { type: 'string', enum: ALLOWED_PROPS },
                x: { type: 'number' },
                y: { type: 'number' },
                scale: { type: 'number' },
                animation: {
                  type: 'string',
                  enum: ['float', 'bounce', 'spin', 'pulse', 'wobble', 'rise'],
                },
                label: { type: 'string' },
              },
              required: ['type', 'x', 'y', 'scale', 'animation'],
            },
          },
          sfx: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: { type: 'string', enum: ALLOWED_SFX },
                offsetRatio: { type: 'number' },
              },
              required: ['type', 'offsetRatio'],
            },
          },
        },
        required: [
          'title',
          'start',
          'end',
          'narration',
          'says',
          'env',
          'diagram',
          'illustrationSubject',
          'illustrationSvg',
          'interaction',
          'cameraMove',
          'transition',
          'kineticTag',
          'impactAt',
          'accentColor',
          'characters',
          'props',
          'sfx',
        ],
      },
    },
  },
  required: ['title', 'scienceFactSummary', 'scenes'],
};

// ─── Helpers ────────────────────────────────────────────────────────────────
function sanitizeHex(value: unknown, fallback: string): string {
  if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())) {
    return value.trim();
  }
  return fallback;
}

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  const num = Number(n);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function cleanNoEmDash(text: unknown): string {
  return String(text ?? '')
    .replace(/[—–]/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeServerSvg(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let s = raw
    .replace(/^```(?:svg|xml)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const match = s.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return '';
  s = match[0];
  s = s.replace(/<(script|foreignObject|iframe|object|embed|style|link|meta|image|feImage)[\s\S]*?<\/\1>/gi, '');
  s = s.replace(/<(script|foreignObject|iframe|object|embed|style|link|meta|image|feImage)[^>]*\/?>/gi, '');
  s = s.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  s = s.replace(/(?:xlink:)?href\s*=\s*("[^"]*"|'[^']*')/gi, (m) =>
    /["']#[a-zA-Z0-9_-]+["']/.test(m) ? m : ''
  );
  // Strip javascript: and external http(s) URLs EXCEPT the mandatory SVG xmlns namespace!
  s = s.replace(/javascript:/gi, '');
  s = s.replace(/\sxmlns\s*=\s*["'][^"']*["']/gi, '');
  s = s.replace(/https?:\/\/(?!www\.w3\.org\/2000\/svg\b)/gi, '');
  s = s.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  if (!/viewBox\s*=/i.test(s)) {
    s = s.replace(/<svg\b/i, '<svg viewBox="0 0 320 320"');
  }
  return s.length > 60 ? s : '';
}

const SINGLE_ILLUSTRATION_SCHEMA = {
  type: 'object',
  properties: {
    illustrationSubject: {
      type: 'string',
      description: 'Short Indonesian description of the exact literal subject drawn.',
    },
    illustrationSvg: {
      type: 'string',
      description: 'Detailed kid-friendly cartoon SVG (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">...</svg>) with transparent background, thick #221c22 outlines, vibrant flat colors, well centered inside x:24..296 y:24..296.',
    },
    env: { type: 'string', enum: ALLOWED_ENVS },
    expression: { type: 'string', enum: ALLOWED_EXPRESSIONS },
    pose: { type: 'string', enum: ALLOWED_POSES },
    bubble: { type: 'string', enum: ALLOWED_BUBBLES },
  },
  required: ['illustrationSubject', 'illustrationSvg', 'env', 'expression', 'pose', 'bubble'],
};

async function generateCustomIllustrationForScene(opts: {
  narration: string;
  subjectHint?: string;
  title?: string;
  variationSeed?: string;
}): Promise<{
  illustrationSubject: string;
  illustrationSvg: string;
  env: string;
  expression: string;
  pose: string;
  bubble: string;
  keySlotUsed: number;
  usedBackup: boolean;
}> {
  const prompt = `Create ONE ultra-charming, instantly recognizable cartoon sticker SVG for a kids educational video!
Spoken sentence: "${opts.narration}"
${opts.title ? `Video topic: "${opts.title}"` : ''}
${opts.subjectHint ? `REQUIRED EXACT SUBJECT TO DRAW: "${opts.subjectHint}"` : ''}
${opts.variationSeed ? `Make a fresh visual angle/pose variation (${opts.variationSeed}).` : ''}

STRICT ART RULES:
- MANDATORY: Draw the EXACT literal object/animal/concept mentioned (if tiger/macan -> orange tiger with black stripes, ears, whiskers, tail; if money/keuangan/uang -> crisp green banknotes + shiny gold coins/piggy bank; if tree/pohon -> lush green canopy + brown trunk + roots; if bird/burung -> colorful bird with wings & beak; if fish/ikan -> vibrant tropical fish with fins; if sun/matahari -> glowing yellow sun with rays; etc.). NEVER draw generic filler icons!
- Output valid <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">...</svg>
- TRANSPARENT background (do NOT add a full-canvas background <rect>).
- Style: bold children's picture-book sticker matching thick-outlined stickman animation:
  - 14 to 30 crisp, clean vector shapes (path, circle, ellipse, rect, polygon, line).
  - Thick dark comic ink outline: stroke="#221c22" stroke-width="6" stroke-linejoin="round" stroke-linecap="round".
  - Vibrant cheerful flat colors + bright highlight crescents/dots.
  - Keep everything comfortably centered inside x: 28..292, y: 28..292 (zero clipping!).
  - Friendly expressive eyes/smile when drawing animals or living characters!
- Also pick the best matching env (${ALLOWED_ENVS.join(', ')}), stickman expression, pose, and comic reaction bubble.`;

  const call = await runWithGeminiFailover('custom-illustration', async (slot) => {
    const interaction = await slot.ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: prompt,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: SINGLE_ILLUSTRATION_SCHEMA,
      },
      store: false,
    });
    const text = interaction.output_text?.trim();
    if (!text) throw new Error('AI tidak mengembalikan gambar SVG.');
    return JSON.parse(text);
  });

  const svg = sanitizeServerSvg(call.result?.illustrationSvg);
  if (!svg) throw new Error('Format gambar ilustrasi tidak valid. Coba klik Gambar Ulang.');

  return {
    illustrationSubject: cleanNoEmDash(call.result?.illustrationSubject || opts.subjectHint || ''),
    illustrationSvg: svg,
    env: ALLOWED_ENVS.includes(String(call.result?.env)) ? String(call.result.env) : 'sunny_sky',
    expression: ALLOWED_EXPRESSIONS.includes(String(call.result?.expression))
      ? String(call.result.expression)
      : 'amazed',
    pose: ALLOWED_POSES.includes(String(call.result?.pose)) ? String(call.result.pose) : 'point_up',
    bubble: ALLOWED_BUBBLES.includes(String(call.result?.bubble))
      ? String(call.result.bubble)
      : 'none',
    keySlotUsed: call.keySlotUsed,
    usedBackup: call.usedBackup,
  };
}

function extractApiError(err: unknown): { status: number; message: string; retryAfterSeconds?: number } {
  const anyErr = err as { status?: number; statusCode?: number; message?: string };
  const rawMessage = anyErr?.message || 'Terjadi kesalahan saat menghubungi layanan AI.';
  const status = Number(anyErr?.status || anyErr?.statusCode || 500);

  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED') || status === 403) {
    return {
      status: status === 403 ? 403 : 400,
      message: 'API key tidak valid atau belum aktif. Silakan periksa API key di Settings > Secrets.',
    };
  }
  if (
    rawMessage.includes('RESOURCE_EXHAUSTED') ||
    rawMessage.includes('Rate limit') ||
    status === 429
  ) {
    const match = rawMessage.match(/retry in\s+(\d+)\s*s/i);
    const retryAfterSeconds = match ? Number(match[1]) : 45;
    return {
      status: 429,
      retryAfterSeconds,
      message: `Semua kunci API yang tersedia sedang mencapai batas kuota. Coba lagi dalam ${retryAfterSeconds} detik atau tambahkan kunci cadangan di Settings > Secrets.`,
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

// ─── Express App ────────────────────────────────────────────────────────────
const app = express();
app.use(express.json({ limit: '25mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Safe config status endpoint (returns only count, never exposes secret key strings!)
app.get('/api/config-status', (_req, res) => {
  const slots = getGeminiSlots();
  res.json({
    configuredKeyCount: slots.length,
    slotsActive: slots.map((s) => s.slot),
  });
});

// STEP 1: Generate simple Title + Hook + Narration (30–90s) ending with cheerful Follow CTA
app.post('/api/generate-narrative', async (req, res) => {
  try {
    const topic = cleanNoEmDash(req.body?.topic || '');
    const language = req.body?.language === 'en' ? 'en' : 'id';
    const targetDuration = Math.round(clamp(req.body?.targetDuration, 30, 90, 50));

    if (!topic) {
      res.status(400).json({ error: 'Masukkan judul atau topik yang ingin dibahas terlebih dahulu.' });
      return;
    }

    // Natural spoken pace ~2.35 words/sec for friendly kid storytelling
    const minWords = Math.round(targetDuration * 2.05);
    const maxWords = Math.round(targetDuration * 2.55);
    const langDesc =
      language === 'en'
        ? 'friendly, playful, simple English suitable for curious kids'
        : 'Bahasa Indonesia yang santai, ceria, ramah anak, dan mudah diucapkan seperti pendongeng sains favorit';

    const systemInstruction = `You are an expert short-form children's science storyteller writing voiceover scripts for ElevenLabs narration.
Rules:
1. Language: ${langDesc}.
2. Target duration when read aloud at a warm kid-friendly pace: about ${targetDuration} seconds (${minWords} to ${maxWords} words total). Match this length closely!
3. Required structure:
   - Start immediately with a catchy curiosity HOOK ("Pernah nggak sih kamu mikir..." / "Have you ever wondered...").
   - State the fun common guess kids usually have.
   - Reveal the surprising twist ("Tapi ternyata...!" / "But wait...").
   - Explain the science clearly with vivid, everyday kid analogies (no boring textbook jargon, hedge theories softly).
   - End with a short, warm, cheerful FOLLOW call-to-action (e.g., "Jangan lupa follow supaya nggak ketinggalan cerita sains seru lainnya!").
4. Write clean spoken prose WITHOUT stage directions, WITHOUT brackets like [musik], WITHOUT bullet numbers, and WITHOUT em dashes (use commas or periods).
5. Put natural punctuation (periods, commas, exclamation/question marks) so ElevenLabs reads it with lively emotion and natural pacing.
6. Ensure every science fact is accurate.`;

    const { result, keySlotUsed, usedBackup } = await runWithGeminiFailover(
      'generate-narrative',
      async (slot) => {
        const interaction = await slot.ai.interactions.create({
          model: 'gemini-helium',
          input: `Buatkan judul, hook pembuka, dan narasi lengkap video edukasi sains anak berdurasi sekitar ${targetDuration} detik tentang: "${topic}"`,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: NARRATIVE_SCHEMA,
          },
          store: false,
        });
        const text = interaction.output_text?.trim();
        if (!text) throw new Error('Model AI tidak mengembalikan teks narasi.');
        return JSON.parse(text);
      }
    );

    let fullNarration = cleanNoEmDash(result.fullNarration || '');
    const firstSentence = (fullNarration.match(/^[^.!?]+[.!?]/)?.[0] || '').trim();
    const hook = cleanNoEmDash(result.hook || firstSentence || '');
    const rawOptions: string[] = Array.isArray(result.hookOptions)
      ? result.hookOptions.map((item: unknown) => cleanNoEmDash(item)).filter(Boolean)
      : [];
    const hookOptions = Array.from(new Set([hook, ...rawOptions].filter(Boolean))).slice(0, 3);

    if (hook && fullNarration) {
      const hookNorm = hook.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
      const narStartNorm = fullNarration
        .slice(0, Math.min(fullNarration.length, hook.length + 25))
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, '');
      if (hookNorm && !narStartNorm.startsWith(hookNorm.slice(0, Math.min(18, hookNorm.length)))) {
        fullNarration = `${hook} ${fullNarration}`;
      }
    }

    const wordCount = fullNarration ? fullNarration.split(/\s+/).length : 0;

    res.json({
      title: cleanNoEmDash(result.title || topic),
      hook,
      hookQuestion: hook,
      hookOptions,
      fullNarration,
      scienceFactSummary: cleanNoEmDash(result.scienceFactSummary || ''),
      followCta: cleanNoEmDash(result.followCta || ''),
      wordCount,
      estimatedSeconds: Math.round(wordCount / 2.3),
      keySlotUsed,
      usedBackup,
    });
  } catch (err) {
    console.error('Error in /api/generate-narrative:', err);
    const { status, message, retryAfterSeconds } = extractApiError(err);
    res.status(status).json({ error: message, retryAfterSeconds });
  }
});

// STEP 2: Transcribe uploaded ElevenLabs audio with gemini-3.5-transcribe (v1beta)
// and map exact timestamped stickman scenes + animated diagrams + 2-character interactions!
app.post('/api/align-audio', async (req, res) => {
  try {
    const audioBase64 = String(req.body?.audioBase64 || '').trim();
    const mimeType = String(req.body?.mimeType || 'audio/mpeg').trim();
    const totalDuration = clamp(req.body?.duration, 5, 180, 45);
    const originalTitle = cleanNoEmDash(req.body?.title || 'Video Sains Anak');
    const originalNarration = cleanNoEmDash(req.body?.narration || req.body?.plannedNarration || '');
    const language = req.body?.language === 'en' ? 'en' : 'id';

    if (!audioBase64) {
      res.status(400).json({ error: 'File audio tidak ditemukan. Silakan unggah audio terlebih dahulu.' });
      return;
    }

    // 1. Transcribe verbatim audio using gemini-3.5-transcribe on v1beta
    const transcribeCall = await runWithGeminiFailover('align-transcribe', async (slot) => {
      const tx = await slot.audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text:
              language === 'en'
                ? 'Transcribe this audio verbatim in English with exact punctuation.'
                : 'Transkripsikan audio ini secara persis kata demi kata dalam Bahasa Indonesia lengkap dengan tanda baca yang tepat.',
          },
        ],
        store: false,
      });
      const text = tx.output_text?.trim();
      if (!text) throw new Error('Transkrip audio kosong. Pastikan file audio berisi suara narasi yang jelas.');
      return text;
    });

    const transcript = cleanNoEmDash(transcribeCall.result);

    // 2. Plan rich, diverse, LITERALLY matched scenes + bespoke cartoon SVGs using gemini-helium
    const idealScenes = Math.max(5, Math.min(14, Math.round(totalDuration / 4.8)));
    const planCall = await runWithGeminiFailover('align-scenes', async (slot) => {
      const systemInstruction = `You are a master children's cartoon animation director & vector illustrator.
You receive:
- The REAL verbatim transcript of a user's uploaded ElevenLabs audio.
- The EXACT total audio duration in seconds: ${totalDuration.toFixed(2)}s.
- The video title: "${originalTitle}".

CRITICAL MANDATORY RULE (NON-TEMPLATE, LITERAL VISUALS):
- Every SINGLE scene MUST visually depict the EXACT real-world subject being spoken in that scene!
  - If the narration mentions a tiger ("macan"/"harimau") -> draw a cute bold orange tiger with black stripes, ears, whiskers, snout, tail!
  - If it mentions money/finance ("uang"/"keuangan"/"tabung"/"koin") -> draw crisp green banknotes, shiny gold coins, or a cute piggy bank!
  - If it mentions trees ("pohon"/"hutan"/"daun") -> draw a lush green tree with trunk, branches, swaying leaves!
  - If it mentions birds ("burung") -> draw a colorful flying bird with wings, beak, feathers!
  - If it mentions fish ("ikan") -> draw a vibrant tropical fish with fins, tail, bubbles!
  - If it mentions sun ("matahari") -> draw a radiant yellow sun with beams!
  - For ANY topic (cats, elephants, airplanes, coffee, robots, houses, hearts, dinosaurs, guitars, etc.), draw THAT exact literal subject as a bespoke cartoon SVG sticker!
- NEVER reuse generic filler icons like lightbulbs, books, or atoms unless the narration literally talks about lightbulbs, books, or atoms!

SVG ILLUSTRATION STYLE RULES (for EVERY scene's "illustrationSvg"):
- Valid standalone <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">...</svg>
- TRANSPARENT background (NO full-canvas background rectangle!).
- Compact & crisp: 8 to 18 bold recognizable vector shapes (path, circle, ellipse, rect, polygon, line).
- Bold thick dark ink outline: stroke="#221c22" stroke-width="6" stroke-linejoin="round" stroke-linecap="round".
- Vibrant cheerful flat kid-friendly colors with simple bright highlights.
- Nicely centered inside x: 28..292, y: 28..292 (zero edge clipping!).
- Friendly expressive eyes/smile when drawing animals or characters!

TIMING & STORYBOARD RULES:
1. Divide the verbatim transcript chronologically into roughly ${idealScenes} engaging scenes covering 0.0s to EXACTLY ${totalDuration.toFixed(2)}s with NO gaps and NO overlaps (scene[i+1].start === scene[i].end, scene[0].start === 0, last scene.end === ${totalDuration.toFixed(2)}).
2. Listen to the audio pacing so visuals switch RIGHT when each new idea is actually spoken!
3. Choose matching background env (vary envs across adjacent scenes!). Use diagram ONLY when specifically explaining one of the 12 formal science processes (${ALLOWED_DIAGRAMS.join(', ')}); otherwise set diagram to "none" so the bespoke custom cartoon illustration shines big & clear!
4. Use 1 to 2 colorful stickman characters grounded at y 0.58–0.64 with varied shirts, hats, poses, expressions, and comic bubbles. Use paired 2-character interactions (high_five, debate, show_and_tell, celebrate, compare) on exciting moments & the closing follow CTA!
5. Leave props empty [] or max 1 truly relevant prop (never generic filler!) because the bespoke illustrationSvg is the visual hero!
6. Add 1 to 2 fun cartoon SFX cues per scene (pop, whoosh, boing, sparkle, wow, boom, ding, bubbles, zap, chime) timed with offsetRatio (0.08 to 0.85).
7. Use kineticTag ONLY for short formal symbols/numbers (like "H₂O", "100°C", "Rp10.000", "365 hari") that do NOT repeat narration words verbatim.
8. Do NOT use em dashes anywhere!
9. Keep "narration" verbatim from the transcript so captions stay 100% synced with the real audio.`;

      const interaction = await slot.ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: `Total audio duration: ${totalDuration.toFixed(2)} seconds.
Original planned title: ${originalTitle}
${originalNarration ? `Original script reference:\n${originalNarration}\n` : ''}
Exact verbatim transcript from audio:
${transcript}

Build the timestamped storyboard scenes JSON now.`,
          },
        ],
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ALIGNED_SCENES_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) throw new Error('Gagal merancang adegan visual dari audio.');
      return JSON.parse(rawText);
    });

    const rawScenes: Record<string, unknown>[] = Array.isArray(planCall.result?.scenes)
      ? planCall.result.scenes
      : [];
    if (rawScenes.length === 0) {
      res.status(502).json({ error: 'Rancangan adegan kosong. Silakan coba selaraskan ulang.' });
      return;
    }

    // Normalize scene timestamps so they span EXACTLY [0, totalDuration] seamlessly
    let rawDurs = rawScenes.map((s) => Math.max(1.2, Number(s.end || 0) - Number(s.start || 0)));
    const sumRaw = rawDurs.reduce((a, b) => a + b, 0) || totalDuration;
    const scaleFactor = totalDuration / sumRaw;
    let cursor = 0;

    const scenes = rawScenes.map((s, idx) => {
      const scaledDur =
        idx === rawScenes.length - 1
          ? Math.max(1.0, totalDuration - cursor)
          : Math.max(1.2, rawDurs[idx] * scaleFactor);
      const start = Number(cursor.toFixed(3));
      const end = Number(Math.min(totalDuration, cursor + scaledDur).toFixed(3));
      const duration = Number(Math.max(1.0, end - start).toFixed(3));
      cursor = end;

      const narration = cleanNoEmDash(s.narration || '');
      const env = ALLOWED_ENVS.includes(String(s.env)) ? String(s.env) : 'sunny_sky';
      const diagram = ALLOWED_DIAGRAMS.includes(String(s.diagram)) ? String(s.diagram) : 'none';
      const interaction = ALLOWED_INTERACTIONS.includes(String(s.interaction))
        ? String(s.interaction)
        : 'none';
      const cameraMove = ['push_in', 'pull_out', 'pan_left', 'pan_right', 'bounce_zoom', 'float'].includes(
        String(s.cameraMove)
      )
        ? String(s.cameraMove)
        : 'push_in';
      const transition = s.transition === 'cut' ? 'cut' : 'whip';

      const chars = Array.isArray(s.characters) ? s.characters.slice(0, 2) : [];
      const characters = chars.map((c: Record<string, unknown>, cIdx: number) => ({
        id: `ch_${idx}_${cIdx}`,
        name: cleanNoEmDash(c.name || (cIdx === 0 ? 'Bima' : 'Kiko')).slice(0, 18),
        x: clamp(c.x, 0.2, 0.8, chars.length === 2 ? (cIdx === 0 ? 0.34 : 0.66) : 0.44),
        y: clamp(c.y, 0.58, 0.64, 0.62),
        scale: clamp(c.scale, 0.82, 1.18, chars.length === 2 ? 0.94 : 1.0),
        shirtColor: sanitizeHex(c.shirtColor, cIdx === 0 ? '#0EA5E9' : '#F97316'),
        shoeColor: sanitizeHex(c.shoeColor, cIdx === 0 ? '#F59E0B' : '#EC4899'),
        hat: ALLOWED_HATS.includes(String(c.hat)) ? String(c.hat) : cIdx === 0 ? 'goggles' : 'bow',
        expression: ALLOWED_EXPRESSIONS.includes(String(c.expression)) ? String(c.expression) : 'happy',
        pose: ALLOWED_POSES.includes(String(c.pose)) ? String(c.pose) : 'explain',
        facing: c.facing === 'left' ? 'left' : 'right',
        bubble: ALLOWED_BUBBLES.includes(String(c.bubble)) ? String(c.bubble) : 'none',
        speaking: cIdx === 0,
      }));

      if (characters.length === 0) {
        characters.push({
          id: `ch_${idx}_0`,
          name: 'Bima',
          x: 0.45,
          y: 0.62,
          scale: 1,
          shirtColor: '#0EA5E9',
          shoeColor: '#F59E0B',
          hat: 'goggles',
          expression: 'happy',
          pose: 'wave',
          facing: 'right',
          bubble: 'none',
          speaking: true,
        });
      }

      const propsLimit = diagram !== 'none' ? 2 : 3;
      const propsRaw = Array.isArray(s.props) ? s.props.slice(0, propsLimit) : [];
      const props = propsRaw.map((p: Record<string, unknown>, pIdx: number) => ({
        id: `pr_${idx}_${pIdx}`,
        type: ALLOWED_PROPS.includes(String(p.type)) ? String(p.type) : 'lightbulb',
        x: clamp(p.x, 0.14, 0.86, pIdx === 0 ? 0.18 : 0.82),
        y: clamp(p.y, 0.18, 0.52, 0.36),
        scale: clamp(p.scale, 0.6, 1.25, diagram !== 'none' ? 0.78 : 0.98),
        animation: ['float', 'bounce', 'spin', 'pulse', 'wobble', 'rise'].includes(String(p.animation))
          ? String(p.animation)
          : 'float',
        label: cleanNoEmDash(p.label || '').slice(0, 14),
      }));

      const sfxRaw = Array.isArray(s.sfx) ? s.sfx.slice(0, 2) : [];
      const sfx = sfxRaw.map((fx: Record<string, unknown>, fxIdx: number) => ({
        id: `fx_${idx}_${fxIdx}`,
        type: ALLOWED_SFX.includes(String(fx.type)) ? String(fx.type) : 'pop',
        offsetRatio: clamp(fx.offsetRatio, 0.08, 0.88, fxIdx === 0 ? 0.2 : 0.65),
      }));

      const rawSays = Array.isArray(s.says)
        ? s.says.map((w) => cleanNoEmDash(w).toLowerCase()).filter(Boolean)
        : [];

      const illustrationSubject = cleanNoEmDash(s.illustrationSubject || s.title || '').slice(0, 120);
      const illustrationSvg = sanitizeServerSvg(s.illustrationSvg);

      return {
        id: `aligned_${Date.now()}_${idx}`,
        title: cleanNoEmDash(s.title || `Adegan ${idx + 1}`),
        narration,
        says: rawSays,
        env,
        diagram,
        illustrationSubject,
        illustrationSvg,
        interaction,
        cameraMove,
        transition,
        kineticTag: cleanNoEmDash(s.kineticTag || '').slice(0, 18),
        impactAt: clamp(s.impactAt, 0, 0.88, 0),
        accentColor: sanitizeHex(s.accentColor, '#0EA5E9'),
        start,
        end,
        duration,
        audioDuration: duration,
        characters,
        props,
        sfx,
      };
    });

    // Guarantee EVERY scene gets a literal custom cartoon SVG if any came back empty/invalid
    const missingIndices = scenes
      .map((sc, i) => (!sc.illustrationSvg ? i : -1))
      .filter((i) => i >= 0);

    let extraBackup = false;
    let extraSlot = 1;
    if (missingIndices.length > 0) {
      await Promise.all(
        missingIndices.slice(0, 14).map(async (i) => {
          try {
            const fill = await generateCustomIllustrationForScene({
              narration: scenes[i].narration,
              subjectHint: scenes[i].illustrationSubject,
              title: originalTitle,
            });
            scenes[i].illustrationSvg = fill.illustrationSvg;
            scenes[i].illustrationSubject = fill.illustrationSubject || scenes[i].illustrationSubject;
            if (fill.usedBackup) extraBackup = true;
            extraSlot = Math.max(extraSlot, fill.keySlotUsed);
          } catch (fillErr) {
            console.warn(`Fallback illustration failed for scene ${i}:`, fillErr);
          }
        })
      );
    }

    res.json({
      title: cleanNoEmDash(planCall.result?.title || originalTitle),
      scienceFactSummary: cleanNoEmDash(planCall.result?.scienceFactSummary || ''),
      transcript,
      scenes,
      keySlotUsed: Math.max(transcribeCall.keySlotUsed, planCall.keySlotUsed, extraSlot),
      usedBackup: transcribeCall.usedBackup || planCall.usedBackup || extraBackup,
    });
  } catch (err) {
    console.error('Error in /api/align-audio:', err);
    const { status, message, retryAfterSeconds } = extractApiError(err);
    res.status(status).json({ error: message, retryAfterSeconds });
  }
});

// Regenerate a bespoke cartoon illustration (and matching env/expression/pose) for ONE scene
app.post('/api/regenerate-scene-visual', async (req, res) => {
  try {
    const narration = cleanNoEmDash(req.body?.narration || '');
    const subjectHint = cleanNoEmDash(req.body?.subject || '');
    const title = cleanNoEmDash(req.body?.title || '');

    if (!narration && !subjectHint) {
      res.status(400).json({ error: 'Isi kalimat narasi atau deskripsi visual yang ingin digambar.' });
      return;
    }

    const generated = await generateCustomIllustrationForScene({
      narration: narration || subjectHint,
      subjectHint: subjectHint || undefined,
      title: title || undefined,
      variationSeed: String(Date.now()),
    });

    res.json(generated);
  } catch (err) {
    console.error('Error in /api/regenerate-scene-visual:', err);
    const { status, message, retryAfterSeconds } = extractApiError(err);
    res.status(status).json({ error: message, retryAfterSeconds });
  }
});

// Mount Vite in dev or static dist in production
async function startServer() {
  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    const count = getGeminiSlots().length;
    console.log(`StickSains server listening on http://localhost:${PORT} (${count} Gemini API key slot aktif)`);
  });
}

export default app;

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
