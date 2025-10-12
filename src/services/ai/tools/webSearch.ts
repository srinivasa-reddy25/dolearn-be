/**
 * Web Search Tools
 * 
 * Tools for searching the web:
 * - Google Custom Search: Web search using Google
 */

import dotenv from 'dotenv';
dotenv.config();

import { z } from 'zod';

/**
 * Google Custom Search Tool
 * Search the web using Google Custom Search API
 * API Docs: https://developers.google.com/custom-search/v1/overview
 */
export const googleSearchTool = {
    description: 'Search the web for current information, tutorials, articles, videos, and other learning resources using Google Custom Search',
    inputSchema: z.object({
        query: z.string().describe('The search query'),
        maxResults: z.number().int().min(1).max(20).default(10).describe('Maximum number of results (max 20)'),
        searchType: z.enum(['general', 'image']).optional().default('general').describe('Type of search'),
    }),
    execute: async ({ query, maxResults, searchType }: { query: string; maxResults: number; searchType?: string }) => {
        try {
            console.log(`[Google Search] Searching for: "${query}" (${maxResults} results)`);

            // Get credentials from environment variables
            const apiKey = process.env.GOOGLE_SEARCH_API_KEY;
            const searchEngineId = process.env.GOOGLE_SEARCH_ENGINE_ID;

            if (!apiKey || !searchEngineId) {
                console.error('[Google Search] Missing credentials');
                return {
                    source: 'Google Search',
                    query,
                    count: 0,
                    results: [],
                    error: 'Missing API credentials. Please set GOOGLE_SEARCH_API_KEY and GOOGLE_SEARCH_ENGINE_ID in .env file',
                };
            }

            // Build the API URL
            const params = new URLSearchParams({
                key: apiKey,
                cx: searchEngineId,
                q: query,
                num: Math.min(maxResults, 20).toString(), // Google max is 20 per request
            });

            if (searchType === 'image') {
                params.append('searchType', 'image');
            }

            const url = `https://www.googleapis.com/customsearch/v1?${params.toString()}`;

            const response = await fetch(url, {
                headers: {
                    'Accept': 'application/json',
                }
            });

            if (!response.ok) {
                const errorData: any = await response.json().catch(() => ({}));
                const errorMessage = errorData.error?.message || `API error: ${response.status}`;
                throw new Error(errorMessage);
            }

            const data: any = await response.json();

            // Check if we have results
            if (!data.items || data.items.length === 0) {
                console.log(`[Google Search] No results found for: "${query}"`);
                return {
                    source: 'Google Search',
                    query,
                    count: 0,
                    results: [],
                    searchInformation: data.searchInformation,
                };
            }

            // Map the results to our format
            const results = data.items.map((item: any) => ({
                title: item.title || 'Untitled',
                url: item.link || '',
                snippet: item.snippet || '',
                displayLink: item.displayLink || '',
                // Additional metadata
                pagemap: {
                    metatags: item.pagemap?.metatags?.[0],
                    cse_thumbnail: item.pagemap?.cse_thumbnail?.[0],
                },
                // For educational content, extract additional info
                kind: item.kind,
                htmlSnippet: item.htmlSnippet,
            }));

            console.log(`[Google Search] Found ${results.length} results`);

            return {
                source: 'Google Search',
                query,
                count: results.length,
                results,
                searchInformation: {
                    totalResults: data.searchInformation?.totalResults,
                    searchTime: data.searchInformation?.searchTime,
                },
            };
        } catch (error: any) {
            console.error('[Google Search] Error:', error.message);

            // Provide helpful error messages
            let errorMessage = error.message;

            if (error.message.includes('API key not valid')) {
                errorMessage = 'Invalid API key. Please check GOOGLE_SEARCH_API_KEY in .env file';
            } else if (error.message.includes('User Rate Limit Exceeded')) {
                errorMessage = 'Rate limit exceeded. Free tier allows 100 queries/day. Please wait or upgrade.';
            } else if (error.message.includes('Invalid Value')) {
                errorMessage = 'Invalid Search Engine ID. Please check GOOGLE_SEARCH_ENGINE_ID in .env file';
            }

            return {
                source: 'Google Search',
                query,
                count: 0,
                results: [],
                error: errorMessage,
            };
        }
    },
};

/**
 * Helper function to search for educational content
 * This is a specialized version that filters for learning resources
 */
export const searchEducationalContent = {
    description: 'Search for educational content like tutorials, courses, documentation, and learning resources',
    inputSchema: z.object({
        topic: z.string().describe('The topic to search for'),
        contentType: z.enum(['tutorial', 'documentation', 'course', 'video', 'book', 'article']).optional()
            .describe('Type of educational content'),
        maxResults: z.number().int().min(1).max(10).default(5).describe('Maximum number of results'),
    }),
    execute: async ({ topic, contentType, maxResults }: { topic: string; contentType?: string; maxResults: number }) => {
        try {
            // Build a more specific query for educational content
            let query = topic;

            // Add content type specific keywords
            if (contentType) {
                switch (contentType) {
                    case 'tutorial':
                        query += ' tutorial guide how to';
                        break;
                    case 'documentation':
                        query += ' documentation official docs';
                        break;
                    case 'course':
                        query += ' course online learning';
                        break;
                    case 'video':
                        query += ' video tutorial youtube';
                        break;
                    case 'book':
                        query += ' book pdf ebook';
                        break;
                    case 'article':
                        query += ' article blog post';
                        break;
                }
            }

            console.log(`[Educational Search] Searching for: "${query}"`);

            // Use the main Google search tool
            return await googleSearchTool.execute({ query, maxResults });
        } catch (error: any) {
            console.error('[Educational Search] Error:', error.message);
            return {
                source: 'Educational Search',
                query: topic,
                count: 0,
                results: [],
                error: error.message,
            };
        }
    },
};

