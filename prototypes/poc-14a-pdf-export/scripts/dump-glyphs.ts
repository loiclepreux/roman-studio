/**
 * Diagnostic (temporaire) : glyphes extraits du PDF de la variante
 * UNI-018, tels que le validateur les voit. Affiche, pour chaque glyphe
 * de la ligne des émojis : points de code (∅ = sans correspondance),
 * abscisse, chasse, police. Aucun texte de manuscrit réel : variante fictive.
 */
import { single } from '../fixtures/generators/pdf.ts';
import { extractAll } from '../src/extract.ts';
import { installNative, produce, withBench } from '../tests/helpers.ts';

const TEXT = 'Famille 👩\u200D👩\u200D👧, drapeau 🏳️\u200D🌈, pouce 👍🏽, שלום et مرحبا.';

const codes = (text: string): string =>
  text === ''
    ? '∅'
    : [...text]
        .map((character) =>
          character === '\u0000'
            ? '∅'
            : `U+${(character.codePointAt(0) ?? 0).toString(16).toUpperCase()}`,
        )
        .join(' ');

await withBench(async (bench) => {
  const source = installNative(
    bench,
    single('UNI-018', (b) => void b.paragraph(TEXT)),
  );
  const result = await produce(bench, source);
  process.stdout.write(
    `Caractères déclarés sans glyphe Noto Serif : ${result.analysis.report.uncoveredCharacters.join(' ')}\n`,
  );
  process.stdout.write(`Validation : ${result.validation.valid ? 'conforme' : 'NON CONFORME'}\n`);
  for (const finding of result.validation.findings)
    process.stdout.write(`  ${finding.code} ${finding.message}\n`);
  const { doc, pages } = await extractAll(result.path);
  await doc.destroy();
  const glyphs = pages[0]?.glyphs ?? [];
  const start = glyphs.findIndex((glyph) => glyph.u === 'F');
  process.stdout.write('\n  n°   points de code                     x        chasse  police\n');
  glyphs.slice(Math.max(0, start), Math.max(0, start) + 45).forEach((glyph, index) => {
    process.stdout.write(
      `${String(index).padStart(4)}  ${codes(glyph.u).padEnd(34)} ${glyph.x.toFixed(2).padStart(8)} ${glyph.w.toFixed(2).padStart(7)}  ${glyph.font}\n`,
    );
  });
});
