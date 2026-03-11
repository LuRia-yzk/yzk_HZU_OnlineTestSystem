// utils/database.js
const mysql = require('mysql2');
const dbConfig = require('../config/database');

// 创建连接池
const pool = mysql.createPool(dbConfig);

// 使用Promise接口
const promisePool = pool.promise();

// 测试连接
promisePool.getConnection()
  .then(connection => {
    console.log('数据库连接成功');
    connection.release();
  })
  .catch(err => {
    console.error('数据库连接失败:', err.message);
  });

module.exports = promisePool;