import os
import pymysql

# 数据库配置
DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'user': os.getenv('DB_USER', 'root'),
    'password': os.getenv('DB_PASSWORD', ''),
    'database': os.getenv('DB_NAME', 'mydatabase'),
    'charset': os.getenv('DB_CHARSET', 'utf8mb4')
}

def classify_text_length(text):
    """
    根据文本长度分类并打分
    
    Args:
        text (str): 输入文本
    
    Returns:
        tuple: (文本类型, 分数)
               文本类型: 1-短篇, 2-中篇, 3-长篇
               分数: 短篇0.9, 中篇0.6, 长篇0.3
    """
    length = len(text)
    if length < 100:  # 短篇：少于100字
        return 1, 0.9
    elif length < 500:  # 中篇：100-500字
        return 2, 0.6
    else:  # 长篇：500字以上
        return 3, 0.3

def add_length_score_column():
    """
    在xinfang_copy1表中添加length_score字段（如果不存在）
    """
    try:
        # 建立数据库连接
        connection = pymysql.connect(**DB_CONFIG)
        
        try:
            # 创建游标
            with connection.cursor() as cursor:
                # 检查字段是否存在的SQL
                check_column_sql = """
                SELECT COUNT(*) 
                FROM information_schema.columns 
                WHERE table_schema = %s 
                AND table_name = 'xinfang_copy1' 
                AND column_name = 'length_score'
                """
                cursor.execute(check_column_sql, (DB_CONFIG['database']))
                column_exists = cursor.fetchone()[0] > 0
                
                # 如果字段不存在，则添加
                if not column_exists:
                    add_column_sql = """
                    ALTER TABLE xinfang_copy1 
                    ADD COLUMN length_score FLOAT DEFAULT NULL
                    """
                    cursor.execute(add_column_sql)
                    connection.commit()
                    print("成功添加length_score字段")
                else:
                    print("length_score字段已存在")
        
        finally:
            # 关闭数据库连接
            connection.close()
    
    except pymysql.Error as e:
        print(f"数据库操作出错: {e}")

def query_and_update_length_score():
    """
    查询xinfang_copy1表的text字段，计算并更新length_score
    
    Returns:
        list: 包含text字段内容的列表
    """
    try:
        # 建立数据库连接
        connection = pymysql.connect(**DB_CONFIG)
        
        try:
            # 创建游标
            with connection.cursor() as cursor:
                # 执行查询
                sql = "SELECT id, text FROM xinfang_copy1"
                cursor.execute(sql)
                
                # 获取所有结果
                results = cursor.fetchall()
                
                # 存储更新分数的结果
                updated_texts = []
                
                # 对每条记录计算并更新分数
                for row in results:
                    text_id, text = row
                    # 计算分类和分数
                    _, score = classify_text_length(text)
                    
                    # 更新分数
                    update_sql = "UPDATE xinfang_copy1 SET length_score = %s WHERE id = %s"
                    cursor.execute(update_sql, (score, text_id))
                    
                    updated_texts.append(text)
                
                # 提交事务
                connection.commit()
                
                return updated_texts
        
        finally:
            # 关闭数据库连接
            connection.close()
    
    except pymysql.Error as e:
        print(f"数据库连接或查询出错: {e}")
        return []

def main():
    """
    主函数：添加length_score字段并更新分数
    """
    # 添加length_score字段（如果不存在）
    add_length_score_column()
    
    # 查询并更新分数
    texts = query_and_update_length_score()
    
    # 写入文件记录更新情况
    output_file = 'length_score_update.txt'
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write("文本长度分数更新报告:\n")
        f.write(f"共更新 {len(texts)} 条记录的长度分数\n")
    
    print(f"结果已写入 {output_file} 文件")
    print(f"共更新 {len(texts)} 条记录的长度分数")

if __name__ == "__main__":
    main() 