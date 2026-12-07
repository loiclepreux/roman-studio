import { useEffect, useState } from 'react';

import { performanceProbe, type ProbeSnapshot } from '../diagnostics/performanceProbe';

interface PerformancePanelProps {
  onLoadTestChapter: () => void;
}

function format(value: number): string {
  return `${value.toFixed(1)} ms`;
}

function verdict(value: number, threshold: number): string {
  return value <= threshold ? 'Conforme' : 'Non conforme';
}

/**
 * Panneau de mesures POC-02 (bouton « Mesures » ou Ctrl+Maj+M).
 * Seuils : saisie < 50 ms (CRIT-026), changement de chapitre < 500 ms
 * (CRIT-027), chargement du chapitre de 20 000 mots < 1 000 ms (CRIT-025).
 */
export default function PerformancePanel({ onLoadTestChapter }: PerformancePanelProps) {
  const [open, setOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<ProbeSnapshot>(() => performanceProbe.snapshot());

  useEffect(() => {
    performanceProbe.install();
    const unsubscribe = performanceProbe.subscribe(setSnapshot);

    // Ctrl+Maj+M : fonctionne en AZERTY comme en QWERTY (Ctrl+Alt
    // correspond à AltGr sous Windows et n'est pas fiable).
    function handleKeyDown(event: KeyboardEvent): void {
      const isM =
        event.key.toLowerCase() === 'm' || event.code === 'KeyM' || event.code === 'Semicolon';

      if (event.ctrlKey && event.shiftKey && !event.altKey && isM) {
        event.preventDefault();
        setOpen((previous) => !previous);
      }
    }

    window.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      unsubscribe();
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, []);

  if (!open) {
    return (
      <button
        type="button"
        className="performance-toggle"
        title="Mesures de performance (Ctrl+Maj+M)"
        onClick={() => setOpen(true)}
      >
        Mesures
      </button>
    );
  }

  const { input, lastSwitchMs, lastSwitchLabel } = snapshot;
  const isTestLoad = lastSwitchLabel === 'test-20000';

  return (
    <aside className="performance-panel" aria-label="Mesures de performance">
      <header>
        <strong>Mesures POC-02</strong>
        <button type="button" onClick={() => setOpen(false)} aria-label="Fermer">
          ×
        </button>
      </header>

      <table>
        <tbody>
          <tr>
            <th scope="row">Saisie (CRIT-026, &lt; 50 ms)</th>
            <td>
              {input.count === 0
                ? 'Tapez du texte…'
                : `${String(input.count)} frappes — médiane ${format(input.median)}, p95 ${format(input.p95)}, max ${format(input.max)} — ${verdict(input.p95, 50)}`}
            </td>
          </tr>
          <tr>
            <th scope="row">
              {isTestLoad
                ? 'Chargement 20 000 mots (CRIT-025, < 1 000 ms)'
                : 'Changement de chapitre (CRIT-027, < 500 ms)'}
            </th>
            <td>
              {lastSwitchMs === null
                ? 'Changez de chapitre…'
                : `${format(lastSwitchMs)} — ${verdict(lastSwitchMs, isTestLoad ? 1000 : 500)}`}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="performance-actions">
        <button type="button" onClick={onLoadTestChapter}>
          Charger le chapitre de test (20 000 mots)
        </button>
        <button type="button" onClick={() => performanceProbe.reset()}>
          Réinitialiser
        </button>
      </div>
    </aside>
  );
}
