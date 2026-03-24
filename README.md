# 西青政法平台数据可视化系统

## 项目说明
本项目是一个基于 Flask 的数据可视化平台，用于展示西青政法相关的各类数据统计信息。

## 系统要求
- Python 3.7 或更高版本
- MySQL 5.7 或更高版本
- 现代浏览器（Chrome、Firefox、Edge等）

## 部署步骤

### 1. 克隆项目
```bash
git clone [项目地址]
cd [项目目录]
```

### 2. 创建并激活虚拟环境
Windows:
```bash
python -m venv venv
venv\Scripts\activate
```

Linux/Mac:
```bash
python3 -m venv venv
source venv/bin/activate
```

### 3. 安装依赖
```bash
pip install -r requirements.txt
```

### 4. 配置数据库
1. 创建数据库：
```sql
CREATE DATABASE mydatabase CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. 导入数据库结构：
```bash
mysql -u root -p mydatabase < database/init.sql
```

3. 修改数据库配置：
创建 `.env` 文件，添加以下内容：
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=你的密码
DB_NAME=mydatabase
DB_CHARSET=utf8mb4
```

### 5. 启动应用
```bash
python app.py
```

应用将在 http://localhost:5000 启动

## 项目结构
```
项目根目录/
├── app.py              # 主应用文件
├── requirements.txt    # 项目依赖
├── README.md          # 项目说明
├── .env               # 环境配置
├── database/          # 数据库相关文件
│   └── init.sql      # 数据库初始化脚本
├── static/           # 静态资源
│   ├── css/         # 样式文件
│   ├── js/          # JavaScript文件
│   └── img/         # 图片资源
└── templates/        # 模板文件
    └── index.html   # 主页模板
```

## 常见问题

### 1. 数据库连接失败
- 检查数据库服务是否启动
- 验证数据库用户名和密码是否正确
- 确认数据库名称是否正确

### 2. 端口被占用
如果5000端口被占用，可以修改 `app.py` 中的端口号：
```python
app.run(debug=True, port=5001)  # 修改为其他端口
```

### 3. 静态资源无法加载
- 检查文件路径是否正确
- 确认文件权限是否正确
- 查看浏览器控制台是否有404错误

## 技术支持
如有问题，请联系技术支持团队。

## 许可证
[添加许可证信息] 