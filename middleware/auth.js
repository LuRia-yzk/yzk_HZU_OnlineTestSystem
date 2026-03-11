// middleware/auth.js
const jwt = require('jsonwebtoken');

// 验证 token 中间件
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
        return res.status(401).json({ message: '未提供认证令牌' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ message: '无效或过期的令牌' });
        }
        req.user = user; // { userId, studentId, role }
        next();
    });
};

// 角色授权中间件
const authorizeRole = (allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ message: '未认证' });
        }
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ message: '权限不足' });
        }
        next();
    };
};

module.exports = { authenticateToken, authorizeRole };