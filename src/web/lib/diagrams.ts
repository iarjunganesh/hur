/**
 * The three diagrams the site shows with clickable regions. Each image is the light variant that
 * `npm run render` copies into public/assets/diagrams/ from its master in docs/. A region is a
 * rectangle in the master's own coordinates (its viewBox), so it scales with the image.
 */

/** x, y, width and height in viewBox units, the region's name, and what it means. */
export type Region = readonly [x: number, y: number, width: number, height: number, label: string, detail: string];

export type Diagram = {
  readonly id: string;
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
  readonly regions: readonly Region[];
};

export const EVIDENCE_GATE: Diagram = {
  id: 'evidence-gate',
  src: './assets/diagrams/evidence-gate.svg',
  width: 1200,
  height: 560,
  alt: 'The evidence gate: a task moves from pending to reported to verified, and the workflow completes only when every required task is verified with a reference.',
  regions: [
    [60, 120, 280, 120, 'Pending', 'Pending: nothing is reported yet. Every task starts here, and a reopened task comes back here.'],
    [342, 130, 116, 70, 'Report done', 'Report done: anyone can report a task as done. A report alone never completes a workflow.'],
    [460, 120, 280, 120, 'Reported', 'Reported: someone says the task is done. The workflow shows "review" until the task is verified.'],
    [742, 130, 116, 90, 'Verify with a reference', 'Verify: the gate opens only for a reported task, and only with an evidence reference of 1 to 120 characters. A person types the reference, so it is simulated, not independent evidence.'],
    [860, 120, 280, 120, 'Verified', 'Verified: the reference is stored with the task. When every required task is verified, the workflow is complete.'],
    [190, 244, 820, 66, 'Reopen', 'Reopen: from reported or verified, the task goes back to pending and its reference is cleared.'],
    [60, 344, 700, 186, 'Workflow status', 'Workflow status is worked out from the required tasks, never set by hand: complete, review, pending, or blocked when a workflow has no required task at all.'],
    [800, 344, 340, 186, 'Boundaries', 'Boundaries: the reference is not checked against any real system, and saved browser state that does not match the seed is discarded rather than trusted.'],
  ],
};

export const SYSTEM: Diagram = {
  id: 'system',
  src: './assets/diagrams/system.svg',
  width: 1200,
  height: 600,
  alt: 'How the site runs today: a build step compiles TypeScript to static files, and the UI, the domain rules, browser storage, the synthetic seed and the opt-in embedding adapter all run in the browser.',
  regions: [
    [60, 104, 1080, 68, 'Build', 'Build: tsc compiles src/web/*.ts into public/app.js and public/lib/*.js. Vercel runs the same build on deploy; the site ships no npm code.'],
    [88, 250, 220, 296, 'UI, app.ts', 'UI: five hash-routed views. Every value is escaped before it is rendered, and there are no inline styles or scripts, so the strict Content-Security-Policy holds.'],
    [380, 250, 412, 62, 'Domain rules, domain.ts', 'Domain rules: pure functions for workflow state, saved-state validation, metrics and the keyword baseline. Tests cover every line and branch.'],
    [380, 326, 412, 62, 'localStorage', 'Browser storage: the demo state lives in this browser only. It is checked against the seed on load and can be reset.'],
    [380, 402, 412, 62, 'Synthetic seed', 'Synthetic seed: eight fictional people, two workflows and eight fictional policies in data/seed.json. The names are common in Sweden and drawn at random; no real person is described.'],
    [380, 478, 412, 62, 'Embedding adapter, ai.ts', 'Embedding adapter: opt-in semantic search. It returns the three nearest passages by similarity, which is not confidence.'],
    [870, 402, 270, 62, 'jsDelivr CDN', 'jsDelivr: serves Transformers.js at an exact version, only after you opt in to semantic search.'],
    [870, 478, 270, 62, 'Hugging Face', 'Hugging Face: serves the embedding model files at a pinned revision, only after you opt in.'],
    [870, 196, 270, 190, 'Checks', 'Checks, run by Node.js: unit tests, the retrieval smoke set, site and data scans, colour contrast and strict type checking.'],
  ],
};

export const OFFBOARDING: Diagram = {
  id: 'offboarding',
  src: './assets/diagrams/offboarding-process.svg',
  width: 1200,
  height: 540,
  alt: 'Offboarding as-is and to-be: in the as-is hypothesis a report closes the case; in the to-be proposal each required task needs a reviewed evidence reference before the workflow closes.',
  regions: [
    [160, 118, 980, 104, 'As-is hypothesis', 'As-is, a hypothesis for the analyst to test: HR closes the case on reports alone, so a report is taken as proof that the work happened.'],
    [160, 264, 200, 64, 'Start offboarding', 'Start offboarding: the case opens with its required tasks, one per department.'],
    [400, 264, 220, 64, 'Assign required tasks', 'Assign required tasks: each task has an owner, such as IT, payroll or operations.'],
    [660, 264, 240, 64, 'Department reports done', 'Department reports done: the task becomes reported. That is not enough to close it.'],
    [940, 200, 200, 128, 'Evidence reference reviewed?', 'Evidence reviewed? If not, the task stays open and evidence is requested. If so, it can be verified.'],
    [940, 380, 200, 64, 'Verify the task', 'Verify the task: the reference is recorded with the task.'],
    [660, 356, 240, 88, 'All required tasks verified?', 'All required tasks verified? If not, the workflow stays open. If so, it can close.'],
    [400, 380, 220, 64, 'Close the demo workflow', 'Close the workflow: only once every required task is verified. In the demo, a person types the reference.'],
  ],
};

/** Problems with a diagram's regions: each must lie inside the image and have a name and a meaning. */
export function regionProblems(diagram: Diagram): string[] {
  return diagram.regions.flatMap(([x, y, w, h, label, detail]) => {
    const inside = x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= diagram.width && y + h <= diagram.height;
    return [
      ...(inside ? [] : [`${diagram.id}: region "${label}" lies outside the ${diagram.width}×${diagram.height} image`]),
      ...(label.trim() && detail.trim() ? [] : [`${diagram.id}: a region has no label or no detail`]),
    ];
  });
}
