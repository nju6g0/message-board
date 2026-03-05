const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

// 获取所有用户数据
async function getAllUsers() {
  try {
    console.log("🔍 正在查询数据库中的用户数据...");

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

    if (users.length === 0) {
      console.log("❌ 数据库中暂无用户数据");
      return [];
    }

    console.log(`📊 找到 ${users.length} 个用户:\n`);

    // 格式化输出
    users.forEach((user, index) => {
      console.log(`👤 用户 ${index + 1}:`);
      console.log(`   ID: ${user.userId}`);
      console.log(`   用户名: ${user.username}`);
      console.log(`   邮箱: ${user.email}`);
      console.log(`   注册时间: ${user.createdAt.toLocaleString("zh-CN")}`);
      console.log(`   最后更新: ${user.updatedAt.toLocaleString("zh-CN")}`);
      console.log(`   发布留言数: ${user._count.messages}`);
      console.log(`   收藏数: ${user._count.bookmarks}`);
      console.log("   " + "-".repeat(50));
    });

    return users;
  } catch (error) {
    console.error("❌ 查询用户数据失败:", error.message);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// 获取用户统计信息
async function getUserStats() {
  try {
    const totalUsers = await prisma.user.count();
    const totalMessages = await prisma.message.count();
    const totalBookmarks = await prisma.bookmark.count();

    // 获取最活跃的用户
    const activeUsers = await prisma.user.findMany({
      select: {
        username: true,
        _count: {
          select: {
            messages: true,
          },
        },
      },
      orderBy: {
        messages: {
          _count: "desc",
        },
      },
      take: 3, // 取前3名
    });

    console.log("\n📈 数据库统计信息:");
    console.log(`   总用户数: ${totalUsers}`);
    console.log(`   总留言数: ${totalMessages}`);
    console.log(`   总收藏数: ${totalBookmarks}`);

    if (activeUsers.length > 0) {
      console.log("\n🏆 最活跃用户排行:");
      activeUsers.forEach((user, index) => {
        console.log(
          `   ${index + 1}. ${user.username} - ${user._count.messages} 条留言`,
        );
      });
    }
  } catch (error) {
    console.error("❌ 获取统计信息失败:", error.message);
  }
}

// 主函数
async function main() {
  console.log("🚀 开始查询用户数据...");

  try {
    await getAllUsers();
    await getUserStats();
  } catch (error) {
    console.error("💥 执行失败:", error.message);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  main();
}

module.exports = { getAllUsers, getUserStats };
