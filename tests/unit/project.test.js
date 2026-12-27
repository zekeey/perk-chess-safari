import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PERK_METADATA, PERK_UNLOCK_ORDERS, RANDOMIZER_LEVELS } from '../../src/content_scripts/perkConstants.js';

/** Paths are relative to the repository root, where Vitest runs. */
const read = (path) => readFileSync(path, 'utf8');
const xcodeProject = read('safari/Perk Chess.xcodeproj/project.pbxproj');

describe('versions', () => {
  it('Xcode project matches package.json', () => {
    const versions = [...xcodeProject.matchAll(/MARKETING_VERSION = "?([^";]+)"?;/g)].map((m) => m[1]);
    expect(new Set(versions)).toEqual(new Set([JSON.parse(read('package.json')).version]));
  });

  it('build target matches the oldest Safari the manifest allows', () => {
    const { strict_min_version: safari } = JSON.parse(read('src/manifest.json')).browser_specific_settings.safari;
    expect(read('scripts/build.mjs')).toContain(`target: 'safari${safari}'`);
  });
});

describe('Xcode project', () => {
  it('packages every file the manifest refers to', () => {
    const manifest = JSON.parse(read('src/manifest.json'));
    const files = [
      ...manifest.background.scripts,
      ...manifest.content_scripts.flatMap(({ js = [], css = [] }) => [...js, ...css]),
    ];
    for (const file of ['manifest.json', 'imgs', ...files]) {
      expect(xcodeProject).toContain(`/* ${file} in Resources */ = {isa = PBXBuildFile`);
    }
  });
});

describe('perk unlock orders', () => {
  it('unlock every perk exactly once, at the expected levels', () => {
    const ids = PERK_METADATA.map((perk) => perk.id).sort((a, b) => a - b);
    for (const order of PERK_UNLOCK_ORDERS) {
      expect(order.map((perk) => perk.id).sort((a, b) => a - b)).toEqual(ids);
      expect(order.map((perk) => perk.level)).toEqual(RANDOMIZER_LEVELS);
    }
  });
});
