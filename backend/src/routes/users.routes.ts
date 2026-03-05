import express, { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { optionalAuth } from "../middleware/authMiddleware";

const router = express.Router();
const prisma = new PrismaClient();

/**
 * @route GET /api/users
 * @description 获取所有已注册用户的资料
 * @access Public (可选认证)
 */
router.get("/", optionalAuth, async (req: Request, res: Response) => {
  try {
    console.log("🔍 API: 正在查询所有用户数据...");

    const users = await prisma.user.findMany({
      select: {
        userId: true,
        username: true,
        email: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            messages: true, // 留言数量
            bookmarks: true, // 收藏数量
          },
        },
      },
      orderBy: {
        createdAt: "desc", // 按创建时间倒序
      },
    });

    const totalUsers = users.length;

    // 计算统计信息
    const totalMessages = users.reduce(
      (sum, user) => sum + user._count.messages,
      0,
    );
    const totalBookmarks = users.reduce(
      (sum, user) => sum + user._count.bookmarks,
      0,
    );

    const response = {
      success: true,
      message: `找到 ${totalUsers} 个已注册用户`,
      data: {
        users: users,
        statistics: {
          totalUsers,
          totalMessages,
          totalBookmarks,
          averageMessagesPerUser:
            totalUsers > 0 ? (totalMessages / totalUsers).toFixed(2) : "0",
          averageBookmarksPerUser:
            totalUsers > 0 ? (totalBookmarks / totalUsers).toFixed(2) : "0",
        },
      },
    };

    console.log(`📊 API返回: ${totalUsers} 个用户数据`);
    res.status(200).json(response);
  } catch (error) {
    console.error("❌ 获取用户列表失败:", error);
    res.status(500).json({
      success: false,
      message: "获取用户列表失败",
      error: process.env.NODE_ENV === "development" ? error : "内部服务器错误",
    });
  }
});

/**
 * @route GET /api/users/:userId
 * @description 获取特定用户的详细资料
 * @access Public (可选认证)
 */
router.get("/:userId", optionalAuth, async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    console.log(`🔍 API: 正在查询用户 ${userId} 的详细资料...`);

    const user = await prisma.user.findUnique({
      where: { userId },
      select: {
        userId: true,
        username: true,
        email: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            messages: true,
            bookmarks: true,
          },
        },
        // 包含最近的留言（仅公开留言）
        messages: {
          select: {
            messageId: true,
            content: true,
            nickname: true,
            createdAt: true,
            isPrivate: true,
            isAnonymous: true,
          },
          where: {
            isPrivate: false, // 只显示公开留言
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 5, // 最近5条留言
        },
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "用户不存在",
      });
    }

    const response = {
      success: true,
      message: `获取用户 ${user.username} 的资料成功`,
      data: {
        user,
        recentMessages: user.messages,
      },
    };

    console.log(`📊 API返回: 用户 ${user.username} 的详细资料`);
    res.status(200).json(response);
  } catch (error) {
    console.error("❌ 获取用户详细资料失败:", error);
    res.status(500).json({
      success: false,
      message: "获取用户详细资料失败",
      error: process.env.NODE_ENV === "development" ? error : "内部服务器错误",
    });
  }
});

export default router;
