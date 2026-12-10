import { describe, expect, it } from 'vitest';
import { internshipsLine, loadExperience } from './experience';
import { loadProjects } from './projects';

// The shipped content always validates: the same loaders as the build, on the real folder.
describe('the content/ folder', () => {
  it('loads every Project, the Homelab first', async () => {
    const projects = await loadProjects('content/projects', { includeDrafts: true });
    expect(projects[0]).toMatchObject({ slug: 'homelab', featured: 1 });
    expect(projects[0].media[0]).toMatchObject({ kind: 'diagram' });
  });

  it('loads the Experience collection, from which the hero names the three internships', async () => {
    const { experience } = await loadExperience('content/experience.yaml');
    expect(internshipsLine(experience, 'fr')).toBe(
      'Paragon Faction · OODA Technologies (Défense nationale) · CH régional du Suroît',
    );
    expect(internshipsLine(experience, 'en')).toBe(
      'Paragon Faction · OODA Technologies (National Defence) · CH régional du Suroît',
    );
  });
});
