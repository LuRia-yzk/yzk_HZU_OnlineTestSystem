const express = require('express');
const router = express.Router();
const db = require('../utils/database'); 

/**
 * GET /api/units
 * 获取所有单元列表，按 sort_order 排序
 * 返回: { code, message, data: [ { id, name, question_count } ] }
 */
router.get('/units', async (req, res) => {
  try {
    // 从数据库查询单元，假设表名为 units，包含 id, name, question_count, sort_order
    const [rows] = await db.query(`
      SELECT id, name, question_count
      FROM units
      ORDER BY sort_order ASC
    `);

    res.json({
      code: 200,
      message: 'success',
      data: rows
    });
  } catch (error) {
    console.error('获取单元列表失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
});

/**
 * GET /api/units/:id
 * 根据 ID 获取单个单元信息
 * 返回: { code, message, data: { id, name, question_count } | null }
 */
router.get('/units/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await db.query(
      'SELECT id, name, question_count FROM units WHERE id = ?',
      [id]
    );

    // 如果未找到，返回 data: null，仍视为成功（code 200）
    res.json({
      code: 200,
      message: 'success',
      data: rows.length ? rows[0] : null
    });
  } catch (error) {
    console.error('获取单元失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
});

module.exports = router;