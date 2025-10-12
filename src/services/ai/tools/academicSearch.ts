/**
 * Academic Search Tools
 * 
 * Tools for searching academic resources:
 * - OpenAlex: Academic papers and research
 * - arXiv: Preprint papers
 * - Crossref: Academic citations
 * - Open Library: Book metadata
 */

import { z } from 'zod';

/**
 * OpenAlex Tool
 * Search for academic papers and research
 * API Docs: https://docs.openalex.org/
 */
export const openAlexSearchTool = {
    description: 'Search OpenAlex for academic papers, research, and scholarly articles on a topic',
    inputSchema: z.object({
        query: z.string().describe('The search query for academic papers'),
        maxResults: z.number().int().min(1).max(10).default(5).describe('Maximum number of results'),
    }),
    execute: async ({ query, maxResults }: { query: string; maxResults: number }) => {
        try {
            console.log(`[OpenAlex] Searching for: "${query}"`);

            // OpenAlex API endpoint
            const url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&per-page=${maxResults}&sort=cited_by_count:desc`;

            const response = await fetch(url, {
                headers: {
                    'User-Agent': 'LearningPathApp/1.0 (mailto:support@example.com)',
                    'Accept': 'application/json',
                }
            });

            if (!response.ok) {
                throw new Error(`OpenAlex API error: ${response.status}`);
            }

            const data: any = await response.json();

            const papers = data.results?.map((work: any) => ({
                title: work.title || 'Untitled',
                authors: work.authorships?.slice(0, 3).map((a: any) => a.author?.display_name).filter(Boolean).join(', ') || 'Unknown authors',
                url: work.doi ? `https://doi.org/${work.doi}` : work.id,
                openAccessUrl: work.open_access?.oa_url || null,
                year: work.publication_year,
                citationCount: work.cited_by_count || 0,
                abstract: work.abstract_inverted_index ? 'Abstract available' : 'No abstract',
                type: 'academic_paper',
            })) || [];

            console.log(`[OpenAlex] Found ${papers.length} papers`);

            return {
                source: 'OpenAlex',
                query,
                count: papers.length,
                papers,
            };
        } catch (error: any) {
            console.error('[OpenAlex] Error:', error.message);
            return {
                source: 'OpenAlex',
                query,
                count: 0,
                papers: [],
                error: error.message,
            };
        }
    },
};

/**
 * arXiv Tool
 * Search for preprint research papers
 * API Docs: https://arxiv.org/help/api/
 */
export const arXivSearchTool = {
    description: 'Search arXiv for preprint research papers and scientific articles',
    inputSchema: z.object({
        query: z.string().describe('The search query for arXiv papers'),
        maxResults: z.number().int().min(1).max(10).default(5).describe('Maximum number of results'),
        category: z.string().optional().describe('arXiv category (e.g., cs.AI, math.CO)'),
    }),
    execute: async ({ query, maxResults, category }: { query: string; maxResults: number; category?: string }) => {
        try {
            console.log(`[arXiv] Searching for: "${query}"${category ? ` in ${category}` : ''}`);

            // Build search query
            let searchQuery = `search_query=all:${encodeURIComponent(query)}`;
            if (category) {
                searchQuery += `+AND+cat:${encodeURIComponent(category)}`;
            }

            const url = `http://export.arxiv.org/api/query?${searchQuery}&start=0&max_results=${maxResults}&sortBy=relevance&sortOrder=descending`;

            const response = await fetch(url, {
                headers: {
                    'User-Agent': 'LearningPathApp/1.0',
                }
            });

            if (!response.ok) {
                throw new Error(`arXiv API error: ${response.status}`);
            }

            const xmlText = await response.text();

            // Parse XML response (simple parsing)
            const papers = parseArXivXML(xmlText);

            console.log(`[arXiv] Found ${papers.length} papers`);

            return {
                source: 'arXiv',
                query,
                category,
                count: papers.length,
                papers,
            };
        } catch (error: any) {
            console.error('[arXiv] Error:', error.message);
            return {
                source: 'arXiv',
                query,
                count: 0,
                papers: [],
                error: error.message,
            };
        }
    },
};

/**
 * Crossref Tool
 * Search for academic citations and publications
 * API Docs: https://api.crossref.org/
 */
export const crossrefSearchTool = {
    description: 'Search Crossref for academic publications, journals, and citations',
    inputSchema: z.object({
        query: z.string().describe('The search query for academic publications'),
        maxResults: z.number().int().min(1).max(10).default(5).describe('Maximum number of results'),
    }),
    execute: async ({ query, maxResults }: { query: string; maxResults: number }) => {
        try {
            console.log(`[Crossref] Searching for: "${query}"`);

            const url = `https://api.crossref.org/works?query=${encodeURIComponent(query)}&rows=${maxResults}&sort=relevance&order=desc`;

            const response = await fetch(url, {
                headers: {
                    'User-Agent': 'LearningPathApp/1.0 (mailto:support@example.com)',
                }
            });

            if (!response.ok) {
                throw new Error(`Crossref API error: ${response.status}`);
            }

            const data: any = await response.json();

            const publications = data.message?.items?.map((item: any) => ({
                title: item.title?.[0] || 'Untitled',
                authors: item.author?.slice(0, 3).map((a: any) => `${a.given || ''} ${a.family || ''}`).join(', ') || 'Unknown authors',
                url: item.DOI ? `https://doi.org/${item.DOI}` : item.URL,
                doi: item.DOI,
                year: item.published?.['date-parts']?.[0]?.[0] || item.created?.['date-parts']?.[0]?.[0],
                publisher: item.publisher,
                journal: item['container-title']?.[0],
                type: item.type || 'publication',
            })) || [];

            console.log(`[Crossref] Found ${publications.length} publications`);

            return {
                source: 'Crossref',
                query,
                count: publications.length,
                publications,
            };
        } catch (error: any) {
            console.error('[Crossref] Error:', error.message);
            return {
                source: 'Crossref',
                query,
                count: 0,
                publications: [],
                error: error.message,
            };
        }
    },
};

/**
 * Open Library Tool
 * Search for books and book metadata
 * API Docs: https://openlibrary.org/dev/docs/api/search
 */
export const openLibrarySearchTool = {
    description: 'Search Open Library for books, textbooks, and educational materials',
    inputSchema: z.object({
        query: z.string().describe('The search query for books'),
        maxResults: z.number().int().min(1).max(10).default(5).describe('Maximum number of results'),
    }),
    execute: async ({ query, maxResults }: { query: string; maxResults: number }) => {
        try {
            console.log(`[Open Library] Searching for: "${query}"`);

            const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=${maxResults}&fields=key,title,author_name,first_publish_year,isbn,subject,publisher,language,number_of_pages_median`;

            const response = await fetch(url, {
                headers: {
                    'User-Agent': 'LearningPathApp/1.0',
                }
            });

            if (!response.ok) {
                throw new Error(`Open Library API error: ${response.status}`);
            }

            const data: any = await response.json();

            const books = data.docs?.map((book: any) => ({
                title: book.title || 'Untitled',
                authors: book.author_name?.slice(0, 3).join(', ') || 'Unknown author',
                url: `https://openlibrary.org${book.key}`,
                year: book.first_publish_year,
                isbn: book.isbn?.[0],
                subjects: book.subject?.slice(0, 5).join(', '),
                publisher: book.publisher?.[0],
                pages: book.number_of_pages_median,
                language: book.language?.[0] || 'en',
                type: 'book',
            })) || [];

            console.log(`[Open Library] Found ${books.length} books`);

            return {
                source: 'Open Library',
                query,
                count: books.length,
                books,
            };
        } catch (error: any) {
            console.error('[Open Library] Error:', error.message);
            return {
                source: 'Open Library',
                query,
                count: 0,
                books: [],
                error: error.message,
            };
        }
    },
};

/**
 * Helper function to parse arXiv XML response
 */
function parseArXivXML(xmlText: string): any[] {
    const papers: any[] = [];

    try {
        // Simple regex-based XML parsing (good enough for arXiv's consistent format)
        const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
        const entries = xmlText.match(entryRegex) || [];

        for (const entry of entries) {
            const title = entry.match(/<title>(.*?)<\/title>/)?.[1]?.trim().replace(/\s+/g, ' ');
            const summary = entry.match(/<summary>(.*?)<\/summary>/)?.[1]?.trim().replace(/\s+/g, ' ');
            const published = entry.match(/<published>(.*?)<\/published>/)?.[1]?.split('T')[0];
            const link = entry.match(/<id>(.*?)<\/id>/)?.[1];
            const pdfLink = entry.match(/<link.*?title="pdf".*?href="(.*?)".*?\/>/)?.[1];

            // Extract authors
            const authorMatches = entry.match(/<author>[\s\S]*?<name>(.*?)<\/name>[\s\S]*?<\/author>/g) || [];
            const authors = authorMatches
                .map(a => a.match(/<name>(.*?)<\/name>/)?.[1])
                .filter(Boolean)
                .slice(0, 3)
                .join(', ');

            if (title && link) {
                papers.push({
                    title,
                    authors: authors || 'Unknown authors',
                    abstract: summary ? summary.substring(0, 200) + '...' : 'No abstract',
                    url: link,
                    pdfUrl: pdfLink || link.replace('/abs/', '/pdf/'),
                    publishedDate: published,
                    type: 'preprint',
                });
            }
        }
    } catch (error) {
        console.error('[arXiv] XML parsing error:', error);
    }

    return papers;
}
