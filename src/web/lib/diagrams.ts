/**
 * The three diagrams the site shows with clickable regions. Each `src` is the light variant that
 * `npm run render` copies into public/assets/diagrams/ from its master in docs/; the dark variant
 * sits beside it with a `-dark` suffix (darkSource). A region is a rectangle in the master's own
 * coordinates (its viewBox), so it scales with the image.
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
    [342, 130, 116, 70, 'Report done', 'A simulated task owner or department agent can report evidence. The report waits for human review.'],
    [460, 120, 280, 120, 'Reported', 'Reported: someone says the task is done. The workflow shows "review" until the task is verified.'],
    [742, 130, 116, 90, 'Verify with a reference', 'HR can verify a reported task with a synthetic evidence reference of 1 to 120 characters once any prerequisite tasks are verified. A reference can come from the simulated owner or a local agent.'],
    [860, 120, 280, 120, 'Verified', 'Verified: the reference is stored with the task. When every required task is verified, the workflow is complete.'],
    [190, 244, 820, 66, 'Reopen', 'Reopen: from reported or verified, the task goes back to pending, its active reference is cleared, and the superseded reference and dispute initiator are preserved in Case activity and evidence packets.'],
    [60, 344, 700, 186, 'Workflow status', 'Workflow status is worked out from the required tasks, never set by hand: complete, review, pending, or blocked when a workflow has no required task at all.'],
    [800, 344, 340, 186, 'Boundaries', 'Boundaries: the reference is not checked against any real system, and saved browser state that does not match the seed is discarded rather than trusted.'],
  ],
};

export const SYSTEM: Diagram = {
  id: 'system',
  src: './assets/diagrams/system.svg',
  width: 1200,
  height: 682,
  alt: 'HuR has a static browser mode and an optional local database mode. In local mode, Next.js routes A2A requests to department agents, records outcomes in PostgreSQL and leaves verification to HR.',
  regions: [
    [72, 149, 228, 103, 'Next.js build', 'Next.js exports the React application. The build packages its bootstrap hashes and Content Security Policy with the static files.'],
    [348, 149, 290, 103, 'React workspace', 'The static app stores synthetic case progress in the browser. The keyword search runs locally.'],
    [688, 149, 202, 103, 'Embedding worker', 'Opt-in retrieval uses the bundled ONNX runtime to compare passages by similarity.'],
    [934, 149, 194, 103, 'Hugging Face', 'Hugging Face serves model files and tokenizer metadata at the same pinned revision.'],
    [72, 382, 246, 124, 'Simulated HR reviewer', 'The reviewer can request a simulated agent report. Verification is a separate HR action.'],
    [372, 382, 282, 124, 'Next.js workspace', 'The local server matches the receipt to the case, task and attempt. A valid receipt reports the task for HR review.'],
    [661, 394, 206, 93, 'A2A 1.0', 'The local server sends a JSON-RPC request to the assigned department agent and checks its reply against the request.'],
    [874, 382, 254, 124, 'Department agents', 'IT, Payroll, Operations, Security and Finance run as separate loopback A2A 1.0 processes alongside an Orchestrator agent and return synthetic evidence using fixed rules. An optional briefing agent drafts an AI case summary that is not evidence.'],
    [372, 551, 282, 58, 'PostgreSQL and event log', 'The workspace updates normalized per-case tables and the append-only event log in one transaction. An invalid reply leaves task progress unchanged.'],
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
    [400, 380, 220, 64, 'Close the demo workflow', 'The workflow closes when HR has verified every required task with a synthetic reference.'],
  ],
};

/** Problems with a diagram's regions: each must lie inside the image and have a name and a meaning. */
/** The dark variant of a diagram's site copy. */
export const darkSource = (diagram: Diagram): string => diagram.src.replace(/\.svg$/, '-dark.svg');

export function regionProblems(diagram: Diagram): string[] {
  return diagram.regions.flatMap(([x, y, w, h, label, detail]) => {
    const inside = x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= diagram.width && y + h <= diagram.height;
    return [
      ...(inside ? [] : [`${diagram.id}: region "${label}" lies outside the ${diagram.width}×${diagram.height} image`]),
      ...(label.trim() && detail.trim() ? [] : [`${diagram.id}: a region has no label or no detail`]),
    ];
  });
}
