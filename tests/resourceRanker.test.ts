import {
  rankAndSelectResources,
  rankResources,
  filterResources,
  allocateResourcesAcrossDays,
  ResourceItem,
} from '../src/services/plan/resourceRanker';

describe('Resource Ranker Service', () => {
  const sampleResources: ResourceItem[] = [
    {
      id: '1',
      title: 'TypeScript Basics Video',
      resourceType: 'video',
      language: 'en',
      level: 'beginner',
      durationMinutes: 30,
      source: 'youtube',
      freshnessScore: 0.9,
      qualityScore: 0.85,
      tags: ['typescript', 'basics'],
    },
    {
      id: '2',
      title: 'Advanced TypeScript Tutorial',
      resourceType: 'tutorial',
      language: 'en',
      level: 'advanced',
      durationMinutes: 60,
      source: 'official-docs',
      freshnessScore: 0.95,
      qualityScore: 0.95,
      tags: ['typescript', 'advanced'],
    },
    {
      id: '3',
      title: 'TypeScript Documentation',
      resourceType: 'documentation',
      language: 'en',
      level: 'intermediate',
      durationMinutes: 20,
      source: 'official-docs',
      freshnessScore: 1.0,
      qualityScore: 1.0,
      tags: ['typescript', 'reference'],
    },
    {
      id: '4',
      title: 'TypeScript in Spanish',
      resourceType: 'article',
      language: 'es',
      level: 'beginner',
      durationMinutes: 25,
      source: 'blog',
      freshnessScore: 0.6,
      qualityScore: 0.7,
      tags: ['typescript'],
    },
    {
      id: '5',
      title: 'Interactive TypeScript Course',
      resourceType: 'interactive',
      language: 'en',
      level: 'intermediate',
      durationMinutes: 45,
      source: 'codecademy',
      freshnessScore: 0.85,
      qualityScore: 0.90,
      tags: ['typescript', 'interactive'],
    },
  ];

  describe('rankResources', () => {
    it('should rank resources by score', () => {
      const ranked = rankResources(sampleResources, {
        targetLanguage: 'en',
        targetLevel: 'intermediate',
        availableMinutes: 40,
      });

      expect(ranked).toHaveLength(5);
      expect(ranked[0].score).toBeGreaterThan(0);

      // Scores should be in descending order
      for (let i = 0; i < ranked.length - 1; i++) {
        expect(ranked[i].score).toBeGreaterThanOrEqual(ranked[i + 1].score);
      }
    });

    it('should favor exact level matches', () => {
      const ranked = rankResources(sampleResources, {
        targetLanguage: 'en',
        targetLevel: 'intermediate',
        availableMinutes: 40,
      });

      const intermediateResource = ranked.find((r) => r.level === 'intermediate');
      expect(intermediateResource).toBeDefined();
      expect(intermediateResource!.rankingBreakdown.levelFit).toBe(1.0);
    });

    it('should favor target language', () => {
      const ranked = rankResources(sampleResources, {
        targetLanguage: 'en',
        targetLevel: 'beginner',
        availableMinutes: 30,
      });

      const englishResources = ranked.filter((r) => r.language === 'en');
      const spanishResource = ranked.find((r) => r.language === 'es');

      expect(englishResources[0].rankingBreakdown.languageMatch).toBeGreaterThan(
        spanishResource!.rankingBreakdown.languageMatch
      );
    });

    it('should consider duration fit', () => {
      const ranked = rankResources(sampleResources, {
        targetLanguage: 'en',
        targetLevel: 'intermediate',
        availableMinutes: 40,
      });

      // 45-minute resource should have good duration fit for 40 minutes
      const interactiveResource = ranked.find((r) => r.id === '5');
      expect(interactiveResource!.rankingBreakdown.durationFit).toBeGreaterThan(0.5);
    });

    it('should use custom weights', () => {
      const ranked = rankResources(sampleResources, {
        targetLanguage: 'en',
        targetLevel: 'beginner',
        availableMinutes: 30,
        weights: {
          languageMatch: 0.5, // High weight on language
          levelFit: 0.3,
          durationFit: 0.1,
          freshness: 0.05,
          quality: 0.05,
          typeMatch: 0,
        },
      });

      // English resources should rank higher due to high language weight
      expect(ranked[0].language).toBe('en');
    });
  });

  describe('rankAndSelectResources', () => {
    it('should select top 2-4 resources', () => {
      const selected = rankAndSelectResources(sampleResources, {
        targetLanguage: 'en',
        targetLevel: 'intermediate',
        availableMinutes: 40,
      });

      expect(selected.length).toBeGreaterThanOrEqual(2);
      expect(selected.length).toBeLessThanOrEqual(4);
    });

    it('should ensure variety in resource types', () => {
      const selected = rankAndSelectResources(
        sampleResources,
        {
          targetLanguage: 'en',
          targetLevel: 'intermediate',
          availableMinutes: 40,
        },
        { ensureVariety: true, maxItems: 4 }
      );

      const types = selected.map((r) => r.resourceType);
      const uniqueTypes = new Set(types);
      expect(uniqueTypes.size).toBeGreaterThan(1);
    });

    it('should respect min/max items', () => {
      const selected = rankAndSelectResources(
        sampleResources,
        {
          targetLanguage: 'en',
          targetLevel: 'intermediate',
          availableMinutes: 40,
        },
        { minItems: 3, maxItems: 3 }
      );

      expect(selected).toHaveLength(3);
    });

    it('should be deterministic with same input', () => {
      const selected1 = rankAndSelectResources(sampleResources, {
        targetLanguage: 'en',
        targetLevel: 'intermediate',
        availableMinutes: 40,
      });

      const selected2 = rankAndSelectResources(sampleResources, {
        targetLanguage: 'en',
        targetLevel: 'intermediate',
        availableMinutes: 40,
      });

      expect(selected1.map((r) => r.id)).toEqual(selected2.map((r) => r.id));
    });
  });

  describe('filterResources', () => {
    it('should filter by max duration', () => {
      const filtered = filterResources(sampleResources, {
        maxDuration: 30,
      });

      expect(filtered.every((r) => !r.durationMinutes || r.durationMinutes <= 30)).toBe(true);
    });

    it('should filter by min quality', () => {
      const filtered = filterResources(sampleResources, {
        minQuality: 0.9,
      });

      expect(filtered.every((r) => !r.qualityScore || r.qualityScore >= 0.9)).toBe(true);
    });

    it('should filter by required tags', () => {
      const filtered = filterResources(sampleResources, {
        requiredTags: ['advanced'],
      });

      expect(filtered.every((r) => r.tags?.includes('advanced'))).toBe(true);
    });

    it('should exclude sources', () => {
      const filtered = filterResources(sampleResources, {
        excludeSources: ['blog'],
      });

      expect(filtered.every((r) => r.source !== 'blog')).toBe(true);
    });

    it('should filter by language', () => {
      const filtered = filterResources(sampleResources, {
        languages: ['en'],
      });

      expect(filtered.every((r) => r.language === 'en')).toBe(true);
    });
  });

  describe('allocateResourcesAcrossDays', () => {
    it('should distribute resources across days', () => {
      const allocation = allocateResourcesAcrossDays(
        sampleResources,
        3,
        {
          targetLanguage: 'en',
          targetLevel: 'intermediate',
          availableMinutes: 40,
        },
        { itemsPerDay: 2 }
      );

      expect(allocation).toHaveLength(3);
      allocation.forEach((day) => {
        expect(day.length).toBeLessThanOrEqual(2);
      });
    });

    it('should ensure variety across days', () => {
      const allocation = allocateResourcesAcrossDays(
        sampleResources,
        2,
        {
          targetLanguage: 'en',
          targetLevel: 'intermediate',
          availableMinutes: 40,
        },
        { itemsPerDay: 3, ensureVariety: true }
      );

      allocation.forEach((day) => {
        const types = day.map((r) => r.resourceType);
        const uniqueTypes = new Set(types);
        expect(uniqueTypes.size).toBe(types.length);
      });
    });

    it('should prioritize high-scoring resources', () => {
      const allocation = allocateResourcesAcrossDays(
        sampleResources,
        2,
        {
          targetLanguage: 'en',
          targetLevel: 'intermediate',
          availableMinutes: 40,
        },
        { itemsPerDay: 2 }
      );

      // First day should have highest scoring resources
      const firstDayIds = allocation[0].map((r) => r.id);
      expect(firstDayIds).toContain('3'); // Documentation has high quality
    });

    it('should be deterministic', () => {
      const allocation1 = allocateResourcesAcrossDays(
        sampleResources,
        3,
        {
          targetLanguage: 'en',
          targetLevel: 'intermediate',
          availableMinutes: 40,
        },
        { itemsPerDay: 2 }
      );

      const allocation2 = allocateResourcesAcrossDays(
        sampleResources,
        3,
        {
          targetLanguage: 'en',
          targetLevel: 'intermediate',
          availableMinutes: 40,
        },
        { itemsPerDay: 2 }
      );

      expect(allocation1.map((day) => day.map((r) => r.id))).toEqual(
        allocation2.map((day) => day.map((r) => r.id))
      );
    });
  });
});

