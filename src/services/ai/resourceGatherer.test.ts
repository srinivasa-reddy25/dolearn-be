/**
 * Test file for Resource Gatherer Agent
 * 
 * This file demonstrates how to use the resource gatherer independently
 * Run with: npx tsx src/services/ai/resourceGatherer.test.ts
 */

import { gatherResources, formatResourcesForSystemPrompt } from './resourceGatherer';

async function testResourceGatherer() {
    console.log('🧪 Testing Resource Gatherer Agent\n');
    console.log('='.repeat(60));

    try {
        console.log('\n📚 Test 1: Gathering resources for React Hooks\n');

        const reactResources = await gatherResources({
            topic: 'React Hooks',
            skillLevel: 'intermediate',
            learningDepth: 'comprehensive',
            resourcePreferences: ['videos', 'articles', 'documentation'],
            focusAreas: ['useState', 'useEffect', 'custom hooks'],
        });

        console.log('✅ Resources gathered successfully!\n');
        console.log('Raw output:');
        console.log('-'.repeat(60));
        console.log(reactResources);
        console.log('-'.repeat(60));

        console.log('\n📦 Formatted for system prompt:');
        console.log('-'.repeat(60));
        const formatted = formatResourcesForSystemPrompt(reactResources);
        console.log(formatted);
        console.log('-'.repeat(60));

    } catch (error) {
        console.error('❌ Error:', error);
    }

    console.log('\n' + '='.repeat(60));

    try {
        console.log('\n📚 Test 2: Gathering resources for Python Django\n');

        const djangoResources = await gatherResources({
            topic: 'Python Django Web Development',
            skillLevel: 'beginner',
            learningDepth: 'practical',
            resourcePreferences: ['tutorials', 'courses', 'documentation'],
            focusAreas: ['models', 'views', 'templates', 'REST API'],
            avoidTopics: ['deployment', 'advanced security'],
        });

        console.log('✅ Resources gathered successfully!\n');
        console.log('Raw output:');
        console.log('-'.repeat(60));
        console.log(djangoResources);
        console.log('-'.repeat(60));

    } catch (error) {
        console.error('❌ Error:', error);
    }

    console.log('\n✨ Testing complete!\n');
}

// Run the test if this file is executed directly
if (require.main === module) {
    testResourceGatherer();
}

export { testResourceGatherer };

