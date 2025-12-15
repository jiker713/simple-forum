// server.js
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 获取所有帖子（含评论）
app.get('/api/posts', (req, res) => {
  const query = `
    SELECT p.id, p.title, p.content, p.created_at,
           c.id as comment_id, c.content as comment_content, c.created_at as comment_time
    FROM posts p
    LEFT JOIN comments c ON p.id = c.post_id
    ORDER BY p.created_at DESC, c.created_at ASC
  `;

  db.all(query, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });

    const postsMap = {};
    rows.forEach(row => {
      if (!postsMap[row.id]) {
        postsMap[row.id] = {
          id: row.id,
          title: row.title || '无标题',
          content: row.content,
          created_at: row.created_at,
          comments: []
        };
      }
      if (row.comment_id) {
        postsMap[row.id].comments.push({
          id: row.comment_id,
          content: row.comment_content,
          created_at: row.comment_time
        });
      }
    });

    const posts = Object.values(postsMap);
    res.json(posts);
  });
});

// 创建新帖子
app.post('/api/posts', (req, res) => {
  const { title, content } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: '内容不能为空' });

  db.run(
    'INSERT INTO posts (title, content) VALUES (?, ?)',
    [title || '无标题', content.trim()],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ id: this.lastID });
    }
  );
});

// 添加评论
app.post('/api/comments', (req, res) => {
  const { post_id, content } = req.body;
  if (!content?.trim() || !post_id) return res.status(400).json({ error: '内容或帖子ID缺失' });

  db.run(
    'INSERT INTO comments (post_id, content) VALUES (?, ?)',
    [post_id, content.trim()],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ id: this.lastID });
    }
  );
});

app.listen(PORT, () => {
  console.log(`论坛服务运行在 http://localhost:${PORT}`);
});