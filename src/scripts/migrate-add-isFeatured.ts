/**
 * Migration Script: Add isFeatured field to existing Learning Paths
 * 
 * This script adds the isFeatured field (default: false) to all existing learning paths
 * that don't have it yet.
 * 
 * Usage:
 *   npx ts-node src/scripts/migrate-add-isFeatured.ts
 */

import mongoose from 'mongoose';
import { LearningPath } from '../db/models/LearningPath';
import { env } from '../configs/env';

const MONGODB_URI = env.MONGO_URI;

async function migrateAddIsFeatured() {
    try {
        // Connect to MongoDB
        console.log('🔌 Connecting to MongoDB...');
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connected to MongoDB\n');

        // Find all learning paths that don't have the isFeatured field
        console.log('🔍 Finding learning paths without isFeatured field...');
        const pathsWithoutField = await LearningPath.find({
            isFeatured: { $exists: false }
        });

        console.log(`📊 Found ${pathsWithoutField.length} learning paths without isFeatured field\n`);

        if (pathsWithoutField.length === 0) {
            console.log('✨ All learning paths already have the isFeatured field. Nothing to migrate.');
            return;
        }

        // Update all paths without the field
        console.log('🔄 Adding isFeatured field to learning paths...');
        const result = await LearningPath.updateMany(
            { isFeatured: { $exists: false } },
            {
                $set: {
                    isFeatured: false,
                    // Don't set originalPathId unless explicitly needed
                }
            }
        );

        console.log(`✅ Successfully updated ${result.modifiedCount} learning paths\n`);

        // Verify the migration
        console.log('🔍 Verifying migration...');
        const pathsStillWithoutField = await LearningPath.countDocuments({
            isFeatured: { $exists: false }
        });

        if (pathsStillWithoutField === 0) {
            console.log('✅ Migration verified successfully!');
            console.log('📊 All learning paths now have the isFeatured field\n');
        } else {
            console.log(`⚠️  Warning: ${pathsStillWithoutField} paths still don't have the field`);
        }

        // Summary
        console.log('📋 Migration Summary:');
        console.log(`   - Total paths updated: ${result.modifiedCount}`);
        console.log(`   - Paths without field before: ${pathsWithoutField.length}`);
        console.log(`   - Paths without field after: ${pathsStillWithoutField}`);
        console.log('\n✨ Migration completed successfully!');

    } catch (error) {
        console.error('❌ Migration failed:', error);
        throw error;
    } finally {
        // Close MongoDB connection
        await mongoose.disconnect();
        console.log('🔌 Disconnected from MongoDB');
    }
}

// Run the migration
if (require.main === module) {
    migrateAddIsFeatured()
        .then(() => {
            console.log('\n✅ Migration script completed');
            process.exit(0);
        })
        .catch((error) => {
            console.error('\n❌ Migration script failed:', error);
            process.exit(1);
        });
}

export { migrateAddIsFeatured };

