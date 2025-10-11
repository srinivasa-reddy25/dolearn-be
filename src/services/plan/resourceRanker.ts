export interface ResourceItem {
  id?: string;
  title: string;
  description?: string;
  url?: string;
  resourceType: 'video' | 'article' | 'tutorial' | 'documentation' | 'course' | 'book' | 'podcast' | 'interactive' | 'other';

  // Metadata for ranking
  language?: string;
  level?: 'beginner' | 'intermediate' | 'advanced';
  durationMinutes?: number;
  source?: string;
  freshnessScore?: number; // 0-1, higher = more recent
  qualityScore?: number; // 0-1, based on ratings/reviews
  popularity?: number; // View count, stars, etc.
  tags?: string[];
  author?: string;
  publishedDate?: string;
}

export interface RankingCriteria {
  targetLanguage: string;
  targetLevel: 'beginner' | 'intermediate' | 'advanced';
  availableMinutes: number;
  preferredTypes?: string[];
  preferredSources?: string[];
  weights?: {
    languageMatch?: number;
    levelFit?: number;
    durationFit?: number;
    freshness?: number;
    quality?: number;
    typeMatch?: number;
  };
}

export interface RankedResource extends ResourceItem {
  score: number;
  rankingBreakdown: {
    languageMatch: number;
    levelFit: number;
    durationFit: number;
    freshness: number;
    quality: number;
    typeMatch: number;
  };
}

/**
 * Default ranking weights
 */
const DEFAULT_WEIGHTS = {
  languageMatch: 0.25,
  levelFit: 0.25,
  durationFit: 0.20,
  freshness: 0.10,
  quality: 0.15,
  typeMatch: 0.05,
};

/**
 * Rank and select top resources for a learning day
 * Returns 2-4 items maximizing the ranking criteria
 */
export function rankAndSelectResources(
  candidates: ResourceItem[],
  criteria: RankingCriteria,
  options?: {
    minItems?: number;
    maxItems?: number;
    ensureVariety?: boolean;
  }
): RankedResource[] {
  const { minItems = 2, maxItems = 4, ensureVariety = true } = options || {};

  // Rank all candidates
  const rankedResources = rankResources(candidates, criteria);

  // Select top resources with variety
  const selected: RankedResource[] = [];
  const usedTypes = new Set<string>();

  // First pass: select highest scoring resources
  for (const resource of rankedResources) {
    if (selected.length >= maxItems) break;

    // Ensure variety in resource types if requested
    if (ensureVariety && usedTypes.has(resource.resourceType) && selected.length >= minItems) {
      continue;
    }

    selected.push(resource);
    usedTypes.add(resource.resourceType);
  }

  // Second pass: fill remaining slots if needed
  if (selected.length < minItems) {
    for (const resource of rankedResources) {
      if (selected.length >= minItems) break;
      if (!selected.includes(resource)) {
        selected.push(resource);
      }
    }
  }

  return selected;
}

/**
 * Rank all resources based on criteria
 */
export function rankResources(
  candidates: ResourceItem[],
  criteria: RankingCriteria
): RankedResource[] {
  const weights = { ...DEFAULT_WEIGHTS, ...criteria.weights };

  const ranked = candidates.map((resource) => {
    const breakdown = calculateScoreBreakdown(resource, criteria);
    const score = calculateWeightedScore(breakdown, weights);

    return {
      ...resource,
      score,
      rankingBreakdown: breakdown,
    };
  });

  // Sort by score descending
  return ranked.sort((a, b) => b.score - a.score);
}

/**
 * Calculate individual scoring components
 */
function calculateScoreBreakdown(
  resource: ResourceItem,
  criteria: RankingCriteria
): RankedResource['rankingBreakdown'] {
  return {
    languageMatch: calculateLanguageMatch(resource.language, criteria.targetLanguage),
    levelFit: calculateLevelFit(resource.level, criteria.targetLevel),
    durationFit: calculateDurationFit(resource.durationMinutes, criteria.availableMinutes),
    freshness: resource.freshnessScore || 0.5,
    quality: resource.qualityScore || 0.5,
    typeMatch: calculateTypeMatch(resource.resourceType, criteria.preferredTypes),
  };
}

/**
 * Calculate language match score
 */
function calculateLanguageMatch(resourceLang?: string, targetLang?: string): number {
  if (!resourceLang || !targetLang) return 0.5; // Neutral if not specified
  if (resourceLang.toLowerCase() === targetLang.toLowerCase()) return 1.0;
  if (resourceLang.toLowerCase() === 'en' || targetLang.toLowerCase() === 'en') return 0.8; // English fallback
  return 0.3;
}

/**
 * Calculate level fit score
 */
function calculateLevelFit(resourceLevel?: string, targetLevel?: string): number {
  if (!resourceLevel || !targetLevel) return 0.5;

  const levelMap: Record<string, number> = {
    beginner: 1,
    intermediate: 2,
    advanced: 3,
  };

  const resourceLevelNum = levelMap[resourceLevel] || 2;
  const targetLevelNum = levelMap[targetLevel] || 2;

  // Perfect match
  if (resourceLevelNum === targetLevelNum) return 1.0;

  // One level off
  if (Math.abs(resourceLevelNum - targetLevelNum) === 1) return 0.7;

  // Two levels off
  return 0.3;
}

/**
 * Calculate duration fit score
 */
function calculateDurationFit(resourceDuration?: number, availableMinutes?: number): number {
  if (!resourceDuration || !availableMinutes) return 0.5;

  const ratio = resourceDuration / availableMinutes;

  // Perfect fit: resource takes 30-70% of available time
  if (ratio >= 0.3 && ratio <= 0.7) return 1.0;

  // Good fit: resource takes 20-80% of available time
  if (ratio >= 0.2 && ratio <= 0.8) return 0.8;

  // Acceptable fit: resource takes 10-90% of available time
  if (ratio >= 0.1 && ratio <= 0.9) return 0.6;

  // Too short or too long
  if (ratio < 0.1) return 0.4;
  if (ratio <= 1.0) return 0.5;

  // Significantly too long
  return Math.max(0.1, 1.0 / ratio);
}

/**
 * Calculate type match score
 */
function calculateTypeMatch(resourceType: string, preferredTypes?: string[]): number {
  if (!preferredTypes || preferredTypes.length === 0) return 0.5;

  if (preferredTypes.includes(resourceType)) return 1.0;

  // Partial matches
  const typeCategories: Record<string, string[]> = {
    visual: ['video', 'interactive'],
    text: ['article', 'documentation', 'book'],
    practical: ['tutorial', 'interactive', 'course'],
  };

  for (const [_category, types] of Object.entries(typeCategories)) {
    if (types.includes(resourceType)) {
      const matchCount = types.filter((t) => preferredTypes.includes(t)).length;
      if (matchCount > 0) return 0.6;
    }
  }

  return 0.3;
}

/**
 * Calculate weighted final score
 */
function calculateWeightedScore(
  breakdown: RankedResource['rankingBreakdown'],
  weights: Record<string, number>
): number {
  return (
    breakdown.languageMatch * (weights.languageMatch || 0) +
    breakdown.levelFit * (weights.levelFit || 0) +
    breakdown.durationFit * (weights.durationFit || 0) +
    breakdown.freshness * (weights.freshness || 0) +
    breakdown.quality * (weights.quality || 0) +
    breakdown.typeMatch * (weights.typeMatch || 0)
  );
}

/**
 * Filter resources by constraints
 */
export function filterResources(
  resources: ResourceItem[],
  constraints: {
    maxDuration?: number;
    minQuality?: number;
    requiredTags?: string[];
    excludeSources?: string[];
    languages?: string[];
  }
): ResourceItem[] {
  return resources.filter((resource) => {
    // Duration constraint
    if (constraints.maxDuration && resource.durationMinutes && resource.durationMinutes > constraints.maxDuration) {
      return false;
    }

    // Quality constraint
    if (constraints.minQuality && resource.qualityScore && resource.qualityScore < constraints.minQuality) {
      return false;
    }

    // Required tags
    if (constraints.requiredTags && constraints.requiredTags.length > 0) {
      const hasTags = constraints.requiredTags.some((tag) => resource.tags?.includes(tag));
      if (!hasTags) return false;
    }

    // Exclude sources
    if (constraints.excludeSources && resource.source && constraints.excludeSources.includes(resource.source)) {
      return false;
    }

    // Language constraint
    if (constraints.languages && constraints.languages.length > 0 && resource.language) {
      if (!constraints.languages.includes(resource.language)) return false;
    }

    return true;
  });
}

/**
 * Allocate resources across multiple days
 * Ensures even distribution and variety
 */
export function allocateResourcesAcrossDays(
  resources: ResourceItem[],
  numDays: number,
  criteria: RankingCriteria,
  options?: {
    itemsPerDay?: number;
    ensureVariety?: boolean;
  }
): ResourceItem[][] {
  const { itemsPerDay = 3, ensureVariety = true } = options || {};

  const ranked = rankResources(resources, criteria);
  const allocation: ResourceItem[][] = Array.from({ length: numDays }, () => []);

  let dayIndex = 0;
  const usedPerDay: Set<string>[] = Array.from({ length: numDays }, () => new Set());

  for (const resource of ranked) {
    let placed = false;

    // Try to place in current day if not full and variety is maintained
    for (let attempt = 0; attempt < numDays && !placed; attempt++) {
      const currentDay = (dayIndex + attempt) % numDays;

      if (allocation[currentDay].length >= itemsPerDay) continue;

      if (ensureVariety && usedPerDay[currentDay].has(resource.resourceType)) {
        continue;
      }

      allocation[currentDay].push(resource);
      usedPerDay[currentDay].add(resource.resourceType);
      placed = true;

      if (allocation[currentDay].length >= itemsPerDay) {
        dayIndex = (currentDay + 1) % numDays;
      }
    }

    // If couldn't place with variety constraint, try without it
    if (!placed) {
      for (let currentDay = 0; currentDay < numDays && !placed; currentDay++) {
        if (allocation[currentDay].length < itemsPerDay) {
          allocation[currentDay].push(resource);
          placed = true;
        }
      }
    }
  }

  return allocation;
}

/**
 * Provider hooks (to be implemented later)
 */
export interface ExternalProvider {
  name: string;
  search: (query: string, filters?: any) => Promise<ResourceItem[]>;
  getRatings: (resourceId: string) => Promise<number>;
}

// Placeholder for YouTube provider
export const YouTubeProvider: ExternalProvider = {
  name: 'youtube',
  search: async (_query: string) => {
    // TODO: Implement YouTube API integration
    return [];
  },
  getRatings: async (_resourceId: string) => {
    // TODO: Implement ratings fetch
    return 0.5;
  },
};

// Placeholder for Documentation provider
export const DocsProvider: ExternalProvider = {
  name: 'documentation',
  search: async (_query: string) => {
    // TODO: Implement docs aggregation
    return [];
  },
  getRatings: async (_resourceId: string) => {
    return 0.5;
  },
};

// Placeholder for LeetCode provider
export const LeetCodeProvider: ExternalProvider = {
  name: 'leetcode',
  search: async (_query: string) => {
    // TODO: Implement LeetCode API integration
    return [];
  },
  getRatings: async (_resourceId: string) => {
    return 0.5;
  },
};
