// scripts/init-db.js - 针对 hzu_onlinetestsystem
const mysql = require('mysql2');
require('dotenv').config();

const DB_NAME = 'hzu_onlinetestsystem';  // 定义常量

// 创建连接
const connection = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD
});

// 删除并重新创建数据库
const initDatabase = () => {
  return new Promise((resolve, reject) => {
    console.log(`开始初始化数据库 ${DB_NAME}...`);
    
    // 删除现有数据库
    connection.query(
      `DROP DATABASE IF EXISTS ${DB_NAME}`,
      (err) => {
        if (err) {
          console.error('删除数据库失败:', err.message);
          return reject(err);
        }
        console.log('✅ 删除旧数据库成功');
        
        // 创建新数据库
        connection.query(
          `CREATE DATABASE ${DB_NAME} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
          (err) => {
            if (err) reject(err);
            else {
              console.log(`✅ 创建数据库 ${DB_NAME} 成功`);
              resolve();
            }
          }
        );
      }
    );
  });
};

// 创建表结构
const createTables = () => {
  return new Promise((resolve, reject) => {
    connection.query(`USE ${DB_NAME}`, (err) => {
      if (err) {
        console.error('使用数据库失败:', err.message);
        return reject(err);
      }
    });

    // 创建 users 表
    const usersTable = `
      CREATE TABLE IF NOT EXISTS users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        student_id VARCHAR(20) UNIQUE NOT NULL COMMENT '学号',
        student_name VARCHAR(50) NOT NULL COMMENT '学生姓名',
        email VARCHAR(100) COMMENT '邮箱（可选）',
        password VARCHAR(255) NOT NULL,
        class_name VARCHAR(50) COMMENT '班级',
        major VARCHAR(100) COMMENT '专业',
        role ENUM('student', 'teacher', 'admin') DEFAULT 'student',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // 创建 problems 表
    const problemsTable = `
      CREATE TABLE IF NOT EXISTS problems (
        id INT PRIMARY KEY AUTO_INCREMENT,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        difficulty ENUM('easy', 'medium', 'hard') DEFAULT 'easy',
        category VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // 创建 users 表
    connection.query(usersTable, (err) => {
      if (err) {
        console.error('创建 users 表失败:', err.message);
        return reject(err);
      }
      console.log('✅ users 表创建成功');
      
      // 创建 problems 表
      connection.query(problemsTable, (err) => {
        if (err) {
          console.error('创建 problems 表失败:', err.message);
          return reject(err);
        }
        console.log('✅ problems 表创建成功');
        resolve();
      });
    });
  });
};

// 插入示例数据
const insertSampleData = () => {
  return new Promise((resolve, reject) => {
    // 插入题目数据
    const insertProblems = `
      INSERT INTO problems (title, description, difficulty, category) VALUES
      ('题目1', '题目1描述', 'easy', '分类1'),
      ('题目2', '题目2描述', 'medium', '分类2'),
      ('题目3', '题目3描述', 'easy', '分类3'),
      ('题目4', '题目4描述', 'easy', '分类4'),
      ('题目5', '题目5描述', 'medium', '分类5')
    `;

    connection.query(insertProblems, (err) => {
      if (err) {
        console.error('插入示例题目失败:', err.message);
        return reject(err);
      }
      console.log('✅ 示例题目数据插入成功');
      resolve();
    });
  });
};

// 执行初始化
const init = async () => {
  try {
    await initDatabase();
    await createTables();
    await insertSampleData();
    
    console.log('\n🎉 数据库初始化完成！');
    console.log(`📊 数据库名: ${DB_NAME}`);
    console.log('👥 创建的表: users, problems');
    console.log('📝 插入数据: 5个示例题目');
    console.log('\n现在可以运行服务器了:');
    console.log('1. npm run dev');
    console.log('2. 访问 http://localhost:3000');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ 初始化失败:', error.message);
    process.exit(1);
  }
};

init();