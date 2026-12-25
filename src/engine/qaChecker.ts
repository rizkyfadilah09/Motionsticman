import type { QaIssue, ReelProject } from '../types/reel';
import { computeTimelineSpans } from './captionEngine';

/**
 * Port of the stick-figure skill's QA rules (tools/qa.py).
 */
export function runReelQa(project: ReelProject): QaIssue[] {
  const issues: QaIssue[] = [];
  const { totalDuration } = computeTimelineSpans(project.scenes);

  // Rule 1: Numbers intact & no em dashes in narration/tags
  const hasEmDash = project.scenes.some(
    (s) => /[—–]/.test(s.narration) || /[—–]/.test(s.kineticTag) || /[—–]/.test(s.title)
  );
  issues.push({
    id: 'em_dash',
    level: hasEmDash ? 'warn' : 'pass',
    rule: 'Teks layar bebas tanda pisah panjang',
    detail: hasEmDash
      ? 'Ada tanda "—" pada teks atau label. Sebaiknya ganti dengan koma agar ramah anak.'
      : 'Seluruh narasi dan label sudah rapi tanpa tanda em dash.',
  });

  // Rule 2: Audio voiceover check (uploaded ElevenLabs aligned audio or per-scene audio)
  const voicedCount = project.scenes.filter((s) => Boolean(s.audioBase64)).length;
  const isAlignedUpload = Boolean(project.isAudioAligned && project.uploadedAudioName);
  issues.push({
    id: 'voiceover_ready',
    level: isAlignedUpload || (voicedCount === project.scenes.length && voicedCount > 0) ? 'pass' : 'warn',
    rule: 'Audio narasi selaras dengan adegan',
    detail: isAlignedUpload
      ? `Audio "${project.uploadedAudioName}" (${(project.uploadedAudioDuration || totalDuration).toFixed(1)}s) sudah ditranskrip dan diselaraskan ke ${project.scenes.length} adegan.`
      : voicedCount === project.scenes.length && voicedCount > 0
        ? `Semua ${voicedCount} adegan sudah memiliki audio suara tersinkronisasi.`
        : 'Unggah audio ElevenLabs di Langkah 2 agar visual dan narasi menyatu otomatis.',
  });

  // Rule 3: Every scene declares spoken keywords (says[]) matching narration
  let missingSaysCount = 0;
  project.scenes.forEach((scene, idx) => {
    const nar = scene.narration.toLowerCase();
    const matched = scene.says.some((kw) => kw.trim() && nar.includes(kw.trim().toLowerCase()));
    if (!matched) {
      missingSaysCount++;
      issues.push({
        id: `says_${scene.id}`,
        level: 'fail',
        rule: `Adegan ${idx + 1}: kata kunci visual`,
        detail: `Belum ada kata kunci di "says" yang muncul dalam narasi adegan "${scene.title}".`,
        sceneIndex: idx,
      });
    }
  });
  if (missingSaysCount === 0 && project.scenes.length > 0) {
    issues.push({
      id: 'says_all_ok',
      level: 'pass',
      rule: 'Sinkronisasi visual & narasi',
      detail: 'Setiap adegan terhubung dengan kata kunci yang benar-benar diucapkan.',
    });
  }

  // Rule 4: Kinetic tags should not repeat spoken caption words verbatim
  let repeatedTags = 0;
  project.scenes.forEach((scene, idx) => {
    if (!scene.kineticTag.trim()) return;
    const tagWords = scene.kineticTag.toLowerCase().split(/\s+/).filter((w) => w.length >= 4);
    const narLower = scene.narration.toLowerCase();
    const repeats = tagWords.filter((w) => narLower.includes(w));
    if (repeats.length > 0) {
      repeatedTags++;
      issues.push({
        id: `tag_repeat_${scene.id}`,
        level: 'warn',
        rule: `Adegan ${idx + 1}: label sains mengulang narasi`,
        detail: `Label "${scene.kineticTag}" mengulang kata "${repeats.join(', ')}". Gunakan simbol formal (mis. H₂O, 100°C).`,
        sceneIndex: idx,
      });
    }
  });
  if (repeatedTags === 0) {
    issues.push({
      id: 'tags_clean',
      level: 'pass',
      rule: 'Label sains tidak duplikatif',
      detail: 'Semua label angka/simbol tidak menumpuk kata yang sama dengan takarir.',
    });
  }

  // Rule 5: Every scene moves (camera move + animated character or prop)
  const staticScenes = project.scenes.filter(
    (s) => s.characters.length === 0 && s.props.length === 0 && (!s.diagram || s.diagram === 'none')
  );
  issues.push({
    id: 'motion_check',
    level: staticScenes.length === 0 ? 'pass' : 'fail',
    rule: 'Setiap adegan memiliki gerak aktif',
    detail:
      staticScenes.length === 0
        ? 'Semua adegan menggabungkan gerak kamera dengan animasi karakter, diagram, atau properti.'
        : `Ada ${staticScenes.length} adegan tanpa karakter maupun properti bergerak.`,
  });

  // Rule 6: Duration target (30s - 180s)
  if (totalDuration >= 28 && totalDuration <= 180) {
    issues.push({
      id: 'duration_ok',
      level: 'pass',
      rule: 'Durasi video ideal',
      detail: `Durasi total ${totalDuration.toFixed(1)} detik berada dalam rentang ideal video pendek (30 detik - 3 menit).`,
    });
  } else if (totalDuration < 28) {
    issues.push({
      id: 'duration_short',
      level: 'warn',
      rule: 'Durasi klip pendek',
      detail: `Durasi saat ini ${totalDuration.toFixed(1)} detik. Gunakan target 30 sampai 90 detik di Langkah 1.`,
    });
  } else {
    issues.push({
      id: 'duration_long',
      level: 'warn',
      rule: 'Durasi terlalu panjang',
      detail: `Durasi ${totalDuration.toFixed(1)} detik melebihi batas 3 menit untuk format reels.`,
    });
  }

  // Rule 7: Automatic SFX presence
  const sfxTotal = project.scenes.reduce((acc, s) => acc + s.sfx.length, 0);
  issues.push({
    id: 'sfx_check',
    level: sfxTotal > 0 ? 'pass' : 'warn',
    rule: 'Efek suara kartun aktif',
    detail:
      sfxTotal > 0
        ? `Terdapat ${sfxTotal} efek suara kartun terjadwal di momen penting cerita.`
        : 'Belum ada efek suara ditambahkan ke adegan.',
  });

  return issues;
}
