/**
 * Validate a release tag against package.json and extract its CHANGELOG.md section.
 *
 *   node scripts/release-notes.ts vX.Y.Z
 *
 * Writes the section to .tmp/release-notes.md, which release.yml publishes as the GitHub Release
 * notes. Fails unless the tag is vX.Y.Z or vX.Y.Z-(alpha|beta|rc).N, matches the package version,
 * and CHANGELOG.md has exactly one nonempty section for that version.
 */
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {ROOT, errorMessage, isMain} from './lib/repo.ts';

export const TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(?:alpha|beta|rc)\.[1-9]\d*)?$/;

export function extract(tag: string, pkg: {version?: string}, changelog: string): string {
  if (!TAG.test(tag)) throw new Error('Expected vX.Y.Z or vX.Y.Z-(alpha|beta|rc).N');
  const version = tag.slice(1);
  if (pkg.version !== version) throw new Error(`Tag ${tag} disagrees with package version ${pkg.version}`);
  const parts = changelog.split(/^## \[([^\]]+)\][^\n]*\n/m);
  const sections: string[] = [];
  for (let i = 1; i < parts.length; i += 2) if (parts[i] === version) sections.push((parts[i + 1] ?? '').trim());
  if (sections.length !== 1 || !sections[0]) throw new Error(`Expected one nonempty CHANGELOG.md section for [${version}]`);
  return sections[0] + '\n';
}

if (isMain(import.meta.url)) {
  const tag = process.argv[2] ?? '';
  try {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {version?: string};
    const notes = extract(tag, pkg, readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8'));
    mkdirSync(join(ROOT, '.tmp'), {recursive: true});
    writeFileSync(join(ROOT, '.tmp', 'release-notes.md'), notes);
    console.log(`Release notes for ${tag} written to .tmp/release-notes.md`);
  } catch (error) {
    console.error(errorMessage(error));
    process.exitCode = 1;
  }
}
