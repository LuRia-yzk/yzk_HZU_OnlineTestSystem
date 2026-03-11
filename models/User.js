// models/User.js
const db = require('../utils/database');

class User {
  // 创建用户（使用学号）
  static async create(userData) {
    const { 
      student_id,      // 学号（必需）
      student_name,    // 学生姓名（必需）
      password,        // 密码（必需）
      email = null,    // 邮箱（可选）
      class_name = null, // 班级（可选）
      major = null,    // 专业（可选）
      role = 'student' // 角色（默认student）
    } = userData;
    
    const [result] = await db.execute(
      `INSERT INTO users 
       (student_id, student_name, email, password, class_name, major, role) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [student_id, student_name, email, password, class_name, major, role]
    );
    
    return {
      id: result.insertId,
      student_id,
      student_name,
      email,
      class_name,
      major,
      role
    };
  }

  // 通过学号查找用户
  static async findByStudentId(student_id) {
    const [rows] = await db.execute(
      'SELECT * FROM users WHERE student_id = ?',
      [student_id]
    );
    return rows[0];
  }

  // 通过邮箱查找用户
  static async findByEmail(email) {
    const [rows] = await db.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    return rows[0];
  }

  // 通过ID查找用户（不返回密码）
  static async findById(id) {
    const [rows] = await db.execute(
      `SELECT id, student_id, student_name, email, 
              class_name, major, role, created_at 
       FROM users WHERE id = ?`,
      [id]
    );
    return rows[0];
  }

  // 获取所有用户
  static async getAll() {
    const [rows] = await db.execute(
      `SELECT id, student_id, student_name, email, 
              class_name, major, role, created_at 
       FROM users ORDER BY created_at DESC`
    );
    return rows;
  }

  // 验证学号是否已存在
  static async studentIdExists(student_id) {
    const user = await this.findByStudentId(student_id);
    return !!user;
  }

  // 验证学号格式
  static validateStudentId(student_id) {
    return student_id && student_id.length >= 6 && student_id.length <= 20;
  }
}

module.exports = User;