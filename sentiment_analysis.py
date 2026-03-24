import os
import math
import pymysql
from cemotion import Cemotion

# 数据库配置信息
DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'user': os.getenv('DB_USER', 'root'),
    'password': os.getenv('DB_PASSWORD', ''),
    'database': os.getenv('DB_NAME', 'mydatabase'),
    'charset': os.getenv('DB_CHARSET', 'utf8mb4')
}

def transform_emotion_score(original_score):
    """
    对情感分数进行非线性变换，创建更均匀的分布
    
    Args:
        original_score (float): 原始情感分数（0-1之间）
    
    Returns:
        float: 变换后的情感分数（0-1之间）
    """
    # 使用 sigmoid 函数进行非线性变换
    # 参数 k 控制曲线的陡峭程度
    k = 2.3  # 可调整的参数，增大 k 会使分布更集中
    transformed_score = 1 / (1 + math.exp(-k * (original_score - 0.5)))
    
    # 可选：添加一些随机性，防止完全相同的值
    import random
    noise = random.uniform(-0.05, 0.05)
    
    # 确保结果在 0-1 范围内
    return max(0, min(1, transformed_score + noise))

def analyze_xinfang_emotions():
    """
    从 xinfang_copy1 表读取 text 字段并进行情感分析，
    将结果存储到 xinfang_copy1 表的 sentiment_score 字段
    """
    # 创建数据库连接
    connection = pymysql.connect(**DB_CONFIG)
    
    try:
        with connection.cursor() as cursor:
            # 检查 xinfang_copy1 表是否存在 sentiment_score 字段，如果不存在则添加
            add_column_sql = """
            ALTER TABLE xinfang_copy1 
            ADD COLUMN sentiment_score FLOAT
            """
            try:
                cursor.execute(add_column_sql)
            except pymysql.Error as e:
                # 如果字段已存在，忽略错误
                if e.args[0] != 1060:  # MySQL 错误码：字段已存在
                    raise
            
            # 查询 xinfang_copy1 表的 text 字段
            sql = "SELECT id, text FROM xinfang_copy1"
            cursor.execute(sql)
            
            # 初始化 Cemotion 分析器
            c = Cemotion()
            
            # 准备更新 sentiment_score 的 SQL 语句
            update_sql = "UPDATE xinfang_copy1 SET sentiment_score = %s WHERE id = %s"
            
            # 遍历并分析每条文本
            for (id, text) in cursor.fetchall():
                # 跳过空文本
                if not text:
                    continue
                
                # 进行情感分析
                original_emotion_score = c.predict(text)
                
                # 对情感分数进行非线性变换
                transformed_emotion_score = transform_emotion_score(original_emotion_score)
                
                # 将结果更新到 xinfang_copy1 表
                cursor.execute(update_sql, (transformed_emotion_score, id))
            
            # 提交所有更新操作
            connection.commit()
            print("成功将情感分析结果存储到 xinfang_copy1 表的 sentiment_score 字段")
    
    except pymysql.Error as e:
        print(f"数据库错误: {e}")
        connection.rollback()
    
    finally:
        connection.close()

def main():
    """
    主函数，执行情感分析并将结果存储到数据库
    """
    analyze_xinfang_emotions()

if __name__ == "__main__":
    main() 