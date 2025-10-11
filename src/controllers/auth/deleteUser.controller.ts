import { Request, Response } from 'express';
import { User } from '../../db/models/User';
import { HttpResponse } from '../../utils/http';
import { FirebaseAuthUtil } from '../../utils/firebase';
import { asyncHandler } from '../../middlewares/error';
import { createLogger } from '../../configs/logger';

const logger = createLogger('auth-controller');

/**
 * Delete User - Delete user account
 * DELETE /auth/user
 */
export const deleteUser = asyncHandler(async (req: Request, res: Response) => {
    const user = await User.findById(req.userId);
    if (!user) {
        return HttpResponse.notFound(res, 'User not found');
    }

    // Delete from Firebase if Firebase user
    if (user.firebaseUid) {
        try {
            await FirebaseAuthUtil.deleteUser(user.firebaseUid);
            logger.info({ userId: user._id }, 'User deleted from Firebase');
        } catch (error) {
            logger.error({ error, userId: user._id }, 'Failed to delete user from Firebase');
            // Continue with MongoDB deletion even if Firebase deletion fails
        }
    }

    // Delete from MongoDB
    await User.findByIdAndDelete(req.userId);

    logger.info({ userId: user._id, email: user.email }, 'User account deleted successfully');

    return HttpResponse.success(res, {
        message: 'User account deleted successfully',
    });
});

