/**
 * Tool Testing Script
 * 
 * Test individual tools to make sure they're working
 * Run with: npx ts-node src/services/ai/tools/testTools.ts
 */

// Load environment variables first
import dotenv from 'dotenv';
dotenv.config();

import {
    openAlexSearchTool,
    arXivSearchTool,
    crossrefSearchTool,
    openLibrarySearchTool,
} from './academicSearch';
import {
    googleSearchTool,
    searchEducationalContent,
} from './webSearch';

async function testOpenAlex() {
    console.log('\n' + '='.repeat(60));
    console.log('Testing OpenAlex Search Tool');
    console.log('='.repeat(60) + '\n');

    try {
        // @ts-ignore - Direct tool testing
        const result = await openAlexSearchTool.execute({
            query: 'machine learning',
            maxResults: 3,
        });

        console.log('✅ OpenAlex Search Result:');
        console.log(JSON.stringify(result, null, 2));
    } catch (error: any) {
        console.error('❌ OpenAlex Error:', error.message);
    }
}

async function testArXiv() {
    console.log('\n' + '='.repeat(60));
    console.log('Testing arXiv Search Tool');
    console.log('='.repeat(60) + '\n');

    try {
        // @ts-ignore - Direct tool testing
        const result = await arXivSearchTool.execute({
            query: 'neural networks',
            maxResults: 3,
        });

        console.log('✅ arXiv Search Result:');
        console.log(JSON.stringify(result, null, 2));
    } catch (error: any) {
        console.error('❌ arXiv Error:', error.message);
    }
}

async function testCrossref() {
    console.log('\n' + '='.repeat(60));
    console.log('Testing Crossref Search Tool');
    console.log('='.repeat(60) + '\n');

    try {
        // @ts-ignore - Direct tool testing
        const result = await crossrefSearchTool.execute({
            query: 'deep learning',
            maxResults: 3,
        });

        console.log('✅ Crossref Search Result:');
        console.log(JSON.stringify(result, null, 2));
    } catch (error: any) {
        console.error('❌ Crossref Error:', error.message);
    }
}

async function testOpenLibrary() {
    console.log('\n' + '='.repeat(60));
    console.log('Testing Open Library Search Tool');
    console.log('='.repeat(60) + '\n');

    try {
        // @ts-ignore - Direct tool testing
        const result = await openLibrarySearchTool.execute({
            query: 'python programming',
            maxResults: 3,
        });

        console.log('✅ Open Library Search Result:');
        console.log(JSON.stringify(result, null, 2));
    } catch (error: any) {
        console.error('❌ Open Library Error:', error.message);
    }
}

async function testGoogleSearch() {
    console.log('\n' + '='.repeat(60));
    console.log('Testing Google Search Tool');
    console.log('='.repeat(60) + '\n');

    try {
        // @ts-ignore - Direct tool testing
        const result = await googleSearchTool.execute({
            query: 'React hooks tutorial',
            maxResults: 3,
        });

        console.log('✅ Google Search Result:');
        console.log(JSON.stringify(result, null, 2));
    } catch (error: any) {
        console.error('❌ Google Search Error:', error.message);
    }
}

async function testEducationalSearch() {
    console.log('\n' + '='.repeat(60));
    console.log('Testing Educational Search Tool');
    console.log('='.repeat(60) + '\n');

    try {
        // @ts-ignore - Direct tool testing
        const result = await searchEducationalContent.execute({
            topic: 'Python programming',
            contentType: 'tutorial',
            maxResults: 3,
        });

        console.log('✅ Educational Search Result:');
        console.log(JSON.stringify(result, null, 2));
    } catch (error: any) {
        console.error('❌ Educational Search Error:', error.message);
    }
}

async function runAllTests() {
    console.log('\n🧪 TESTING ALL SEARCH TOOLS\n');

    // Test web search first (most commonly needed)
    await testGoogleSearch();
    await testEducationalSearch();

    // Test academic tools
    await testOpenAlex();
    await testArXiv();
    await testCrossref();
    await testOpenLibrary();

    console.log('\n' + '='.repeat(60));
    console.log('✨ All tests completed!');
    console.log('='.repeat(60) + '\n');
}

// Run all tests if this file is executed directly
if (require.main === module) {
    runAllTests().catch(error => {
        console.error('Fatal error:', error);
        process.exit(1);
    });
}

export {
    testGoogleSearch,
    testEducationalSearch,
    testOpenAlex,
    testArXiv,
    testCrossref,
    testOpenLibrary,
    runAllTests
};

