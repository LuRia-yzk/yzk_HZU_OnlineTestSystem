const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');


const db = require('../utils/database'); // 根据你的项目结构调整路径

const JWT_SECRET = process.env.JWT_SECRET;

// 注册接口
router.post('/register', async (req, res) => {
    const { student_id, student_name, email, password, class_name, major } = req.body;

    // 1. 必填字段检查
    if (!student_id || !student_name || !password) {
        return res.status(400).json({
            code: 400,
            message: '学号、姓名和密码不能为空'
        });
    }

    // 2. 学号格式验证（6-20位数字，可根据实际情况调整）
    if (!/^\d{6,20}$/.test(student_id)) {
        return res.status(402).json({
            code: 402,
            message: '学号、姓名等信息存在错误'
        });
    }

    try {
        // 3. 检查学号是否已注册
        const [existing] = await db.query(
            'SELECT id FROM users WHERE student_id = ?',
            [student_id]
        );
        if (existing.length > 0) {
            return res.status(401).json({
                code: 401,
                message: '学生已注册'
            });
        }

        // 4. 加密密码
        const hashedPassword = await bcrypt.hash(password, 10);

        // 5. 插入新用户
        const [result] = await db.query(
            `INSERT INTO users 
             (student_id, student_name, email, password, class_name, major, role) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                student_id,
                student_name,
                email || null,
                hashedPassword,
                class_name || null,
                major || null,
                'student' // 默认角色为学生
            ]
        );

        // 6. 查询刚插入的用户完整信息（包含 created_at）
        const [newUserRows] = await db.query(
            `SELECT id, student_id, student_name, email, class_name, major, role, created_at 
             FROM users WHERE id = ?`,
            [result.insertId]
        );
        const user = newUserRows[0];

        // 7. 返回成功响应
        res.status(201).json({
            code: 201,
            message: '注册成功',
            data: {
                user
            }
        });
    } catch (err) {
        console.error('注册失败:', err);
        // 可根据错误类型细化，此处统一返回服务器错误
        res.status(500).json({
            code: 500,
            message: '服务器错误'
        });
    }
});

// 登录接口
router.post('/login', async (req, res) => {
    const { student_id, password } = req.body;

    if (!student_id || !password) {
        return res.status(400).json({ code: 400, message: '学号和密码不能为空' });
    }

    try {
        const [users] = await db.query('SELECT * FROM users WHERE student_id = ?', [student_id]);
        if (users.length === 0) {
            return res.status(401).json({ code: 401, message: '学号或密码错误' });
        }

        const user = users[0];

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ code: 401, message: '学号或密码错误' });
        }

        const token = jwt.sign(
            { userId: user.id, studentId: user.student_id, role: user.role },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        const { password: _, ...userWithoutPassword } = user;
        res.status(200).json({
            code: 200,
            message: '登录成功',
            token,
            user: userWithoutPassword
        });
    } catch (err) {
        console.error('登录失败:', err);
        res.status(500).json({ code: 500, message: '服务器错误' });
    }
});


// 获取当前登录用户信息
router.get('/me', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: '未提供认证令牌' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const [users] = await db.query(
            'SELECT id, student_id, student_name, email, class_name, major, role, created_at FROM users WHERE id = ?',
            [decoded.userId]
        );
        if (users.length === 0) {
            return res.status(404).json({ message: '用户不存在' });
        }
        res.json(users[0]);
    } catch (err) {
        if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
            return res.status(401).json({ message: '无效或已过期的令牌' });
        }
        console.error(err);
        res.status(500).json({ message: '服务器错误' });
    }
});

module.exports = router;