/**
 * Tab Clustering Algorithm
 * Groups browser tabs by domain, keywords, and similarity
 * Uses Levenshtein distance for fuzzy matching
 */

import type { TabSnapshot } from '../storage/database';

export interface TabCluster {
  id: string;
  name: string;
  tabs: TabSnapshot[];
  pattern: string; // Domain or keyword pattern
  type: 'domain' | 'keyword' | 'similar';
}

/**
 * Calculate Levenshtein distance between two strings
 * Used for fuzzy matching of similar URLs/titles
 */
export function levenshteinDistance(str1: string, str2: string): number {
  const len1 = str1.length;
  const len2 = str2.length;
  const matrix: number[][] = [];

  // Initialize matrix
  for (let i = 0; i <= len1; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= len2; j++) {
    matrix[0][j] = j;
  }

  // Fill matrix
  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }

  return matrix[len1][len2];
}

/**
 * Calculate similarity percentage between two strings
 */
export function calculateSimilarity(str1: string, str2: string): number {
  const maxLen = Math.max(str1.length, str2.length);
  if (maxLen === 0) return 100;
  
  const distance = levenshteinDistance(str1, str2);
  return ((maxLen - distance) / maxLen) * 100;
}

/**
 * Extract domain from URL
 */
export function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace('www.', '');
  } catch {
    return 'unknown';
  }
}

/**
 * Extract URL path pattern (for grouping similar pages)
 */
export function extractPathPattern(url: string): string {
  try {
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split('/').filter(p => p);
    
    // Take first 2 path segments for pattern
    return pathParts.slice(0, 2).join('/');
  } catch {
    return '';
  }
}

/**
 * Cluster tabs by domain
 */
export function clusterByDomain(tabs: TabSnapshot[]): TabCluster[] {
  const domainMap = new Map<string, TabSnapshot[]>();

  tabs.forEach(tab => {
    const domain = extractDomain(tab.url);
    if (!domainMap.has(domain)) {
      domainMap.set(domain, []);
    }
    domainMap.get(domain)!.push(tab);
  });

  // Convert to clusters (only domains with 2+ tabs)
  const clusters: TabCluster[] = [];
  domainMap.forEach((tabList, domain) => {
    if (tabList.length >= 2) {
      clusters.push({
        id: `domain-${domain}`,
        name: domain,
        tabs: tabList,
        pattern: domain,
        type: 'domain',
      });
    }
  });

  return clusters.sort((a, b) => b.tabs.length - a.tabs.length);
}

/**
 * Cluster tabs by URL path patterns
 */
export function clusterByPathPattern(tabs: TabSnapshot[]): TabCluster[] {
  const patternMap = new Map<string, TabSnapshot[]>();

  tabs.forEach(tab => {
    const domain = extractDomain(tab.url);
    const pattern = extractPathPattern(tab.url);
    const key = `${domain}/${pattern}`;
    
    if (!patternMap.has(key)) {
      patternMap.set(key, []);
    }
    patternMap.get(key)!.push(tab);
  });

  const clusters: TabCluster[] = [];
  patternMap.forEach((tabList, pattern) => {
    if (tabList.length >= 2) {
      clusters.push({
        id: `pattern-${pattern}`,
        name: pattern,
        tabs: tabList,
        pattern,
        type: 'keyword',
      });
    }
  });

  return clusters.sort((a, b) => b.tabs.length - a.tabs.length);
}

/**
 * Cluster tabs by title similarity
 */
export function clusterBySimilarity(tabs: TabSnapshot[], threshold: number = 60): TabCluster[] {
  const clusters: TabCluster[] = [];
  const processed = new Set<number>();

  for (let i = 0; i < tabs.length; i++) {
    if (processed.has(i)) continue;

    const similarTabs: TabSnapshot[] = [tabs[i]];
    processed.add(i);

    // Find similar tabs
    for (let j = i + 1; j < tabs.length; j++) {
      if (processed.has(j)) continue;

      const similarity = calculateSimilarity(
        tabs[i].title.toLowerCase(),
        tabs[j].title.toLowerCase()
      );

      if (similarity >= threshold) {
        similarTabs.push(tabs[j]);
        processed.add(j);
      }
    }

    // Create cluster if 2+ similar tabs
    if (similarTabs.length >= 2) {
      // Use common prefix as cluster name
      const commonPrefix = findCommonPrefix(similarTabs.map(t => t.title));
      
      clusters.push({
        id: `similar-${i}`,
        name: commonPrefix || 'Similar Pages',
        tabs: similarTabs,
        pattern: commonPrefix,
        type: 'similar',
      });
    }
  }

  return clusters.sort((a, b) => b.tabs.length - a.tabs.length);
}

/**
 * Find common prefix among strings
 */
function findCommonPrefix(strings: string[]): string {
  if (strings.length === 0) return '';
  if (strings.length === 1) return strings[0];

  let prefix = strings[0];
  
  for (let i = 1; i < strings.length; i++) {
    while (strings[i].indexOf(prefix) !== 0) {
      prefix = prefix.substring(0, prefix.length - 1);
      if (prefix === '') return '';
    }
  }

  return prefix.trim();
}

/**
 * Detect distraction tabs based on patterns
 */
export function detectDistractions(tabs: TabSnapshot[]): TabSnapshot[] {
  const distractionPatterns = [
    // Social media
    'facebook.com', 'twitter.com', 'instagram.com', 'reddit.com', 'linkedin.com',
    'tiktok.com', 'snapchat.com', 'pinterest.com',
    
    // Entertainment
    'youtube.com', 'netflix.com', 'hulu.com', 'twitch.tv', 'spotify.com',
    
    // News
    'cnn.com', 'bbc.com', 'nytimes.com', 'theguardian.com',
    
    // Shopping
    'amazon.com', 'ebay.com', 'aliexpress.com', 'etsy.com',
    
    // Games
    'steam', 'game', 'play',
  ];

  return tabs.filter(tab => {
    const url = tab.url.toLowerCase();
    const title = tab.title.toLowerCase();
    
    return distractionPatterns.some(pattern => 
      url.includes(pattern) || title.includes(pattern)
    );
  });
}

/**
 * Main clustering function - combines all strategies
 */
export function clusterTabs(tabs: TabSnapshot[]): {
  clusters: TabCluster[];
  distractions: TabSnapshot[];
  unclustered: TabSnapshot[];
} {
  if (tabs.length === 0) {
    return { clusters: [], distractions: [], unclustered: [] };
  }

  // Detect distractions first
  const distractions = detectDistractions(tabs);
  const distractionUrls = new Set(distractions.map(t => t.url));
  
  // Remove distractions from clustering
  const nonDistractionTabs = tabs.filter(t => !distractionUrls.has(t.url));

  // Apply clustering strategies
  const domainClusters = clusterByDomain(nonDistractionTabs);
  const pathClusters = clusterByPathPattern(nonDistractionTabs);
  const similarityClusters = clusterBySimilarity(nonDistractionTabs);

  // Combine clusters (prefer domain > path > similarity)
  const allClusters = [...domainClusters, ...pathClusters, ...similarityClusters];
  
  // Deduplicate tabs across clusters
  const clusteredUrls = new Set<string>();
  const finalClusters: TabCluster[] = [];

  for (const cluster of allClusters) {
    const uniqueTabs = cluster.tabs.filter(tab => {
      if (clusteredUrls.has(tab.url)) {
        return false;
      }
      clusteredUrls.add(tab.url);
      return true;
    });

    if (uniqueTabs.length >= 2) {
      finalClusters.push({
        ...cluster,
        tabs: uniqueTabs,
      });
    }
  }

  // Find unclustered tabs
  const unclustered = nonDistractionTabs.filter(tab => !clusteredUrls.has(tab.url));

  return {
    clusters: finalClusters,
    distractions,
    unclustered,
  };
}

/**
 * Generate hash for duplicate detection
 */
export function generateTabHash(tab: TabSnapshot): string {
  // Use URL as primary identifier
  return tab.url;
}

/**
 * Find duplicate tabs
 */
export function findDuplicates(tabs: TabSnapshot[]): Map<string, TabSnapshot[]> {
  const hashMap = new Map<string, TabSnapshot[]>();

  tabs.forEach(tab => {
    const hash = generateTabHash(tab);
    if (!hashMap.has(hash)) {
      hashMap.set(hash, []);
    }
    hashMap.get(hash)!.push(tab);
  });

  // Return only duplicates (2+ tabs with same hash)
  const duplicates = new Map<string, TabSnapshot[]>();
  hashMap.forEach((tabList, hash) => {
    if (tabList.length > 1) {
      duplicates.set(hash, tabList);
    }
  });

  return duplicates;
}

/**
 * Smart tab suggestions for session restoration
 */
export function suggestTabsForRestoration(
  currentTabs: TabSnapshot[],
  savedTabs: TabSnapshot[]
): {
  toOpen: TabSnapshot[];
  toClose: TabSnapshot[];
  unchanged: TabSnapshot[];
} {
  const currentUrls = new Set(currentTabs.map(t => t.url));
  const savedUrls = new Set(savedTabs.map(t => t.url));

  const toOpen = savedTabs.filter(t => !currentUrls.has(t.url));
  const toClose = currentTabs.filter(t => !savedUrls.has(t.url));
  const unchanged = currentTabs.filter(t => savedUrls.has(t.url));

  return { toOpen, toClose, unchanged };
}
