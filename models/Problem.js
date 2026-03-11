// models/Problem.js
const db = require('../utils/database');

class Problem {
  // 获取所有题目
  static async getAll() {
    const [rows] = await db.execute(
      'SELECT id, title, description, difficulty, category, created_at FROM problems ORDER BY created_at DESC'
    );
    return rows;
  }

  // 通过ID获取题目
  static async findById(id) {
    const [rows] = await db.execute(
      'SELECT * FROM problems WHERE id = ?',
      [id]
    );
    return rows[0];
  }

  // 创建题目
  static async create(problemData) {
    const { title, description, difficulty, category } = problemData;
    
    const [result] = await db.execute(
      'INSERT INTO problems (title, description, difficulty, category) VALUES (?, ?, ?, ?)',
      [title, description, difficulty || 'easy', category || '未分类']
    );
    
    return {
      id: result.insertId,
      ...problemData
    };
  }

  // 搜索题目
  static async search(filters = {}) {
    let query = 'SELECT id, title, description, difficulty, category FROM problems WHERE 1=1';
    const params = [];
    
    if (filters.difficulty) {
      query += ' AND difficulty = ?';
      params.push(filters.difficulty);
    }
    
    if (filters.category) {
      query += ' AND category = ?';
      params.push(filters.category);
    }
    
    if (filters.search) {
      query += ' AND (title LIKE ? OR description LIKE ?)';
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const [rows] = await db.execute(query, params);
    return rows;
  }
}

module.exports = Problem;