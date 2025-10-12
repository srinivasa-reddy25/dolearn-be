/**
 * Migration Script: Add isLocked field to existing LearningPath documents
 * 
 * This script adds the isLocked field to all existing DayPlan documents
 * and sets the appropriate values:
 * - Day 1 of Week 1: isLocked = false (unlocked)
 * - All other days: isLocked = true (locked)
 * 
 * It also updates the status based on the isLocked state:
 * - If Day 1 Week 1 and status is "not-started", change to "in-progress"
 * 
 * Usage:
 * ts-node src/scripts/migrate-add-isLocked.ts
 */

import mongoose from 'mongoose';
import { LearningPath } from '../db/models/LearningPath';
import { connectDB } from '../db/connect';

async function migrateIsLockedField() {
    try {
        console.log('🔄 Starting migration: Adding isLocked field to LearningPath documents...');

        // Connect to database
        await connectDB();
        console.log('✅ Connected to database');

        // Find all learning paths that don't have the isLocked field
        const learningPaths = await LearningPath.find({});

        if (learningPaths.length === 0) {
            console.log('ℹ️  No learning paths found in the database');
            return;
        }

        console.log(`📊 Found ${learningPaths.length} learning path(s) to migrate`);

        let updatedCount = 0;

        for (const learningPath of learningPaths) {
            // Update each day in each week
            for (const week of learningPath.plan) {
                for (const day of week.daysPlan) {
                    // Check if this is Day 1 of Week 1
                    const isFirstDay = week.number === 1 && day.day === 1;

                    // Set isLocked based on whether it's the first day
                    day.isLocked = !isFirstDay;

                    // If it's the first day and status is "not-started", change to "in-progress"
                    if (isFirstDay && day.status === 'not-started') {
                        day.status = 'in-progress';
                    }
                }
            }

            // Save the updated learning path
            await learningPath.save();
            updatedCount++;
            console.log(`✅ Updated learning path ${learningPath._id} (${learningPath.title})`);
        }

        console.log('\n📈 Migration Summary:');
        console.log(`   Total documents processed: ${learningPaths.length}`);
        console.log(`   Documents updated: ${updatedCount}`);
        console.log('\n✨ Migration completed successfully!');

    } catch (error) {
        console.error('❌ Migration failed:', error);
        throw error;
    } finally {
        // Close database connection
        await mongoose.connection.close();
        console.log('🔌 Database connection closed');
    }
}

// Run the migration
migrateIsLockedField()
    .then(() => {
        console.log('👋 Exiting...');
        process.exit(0);
    })
    .catch((error) => {
        console.error('💥 Fatal error:', error);
        process.exit(1);
    });

