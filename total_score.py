import os
import mysql.connector

# 数据库配置
DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'user': os.getenv('DB_USER', 'root'),
    'password': os.getenv('DB_PASSWORD', ''),
    'database': os.getenv('DB_NAME', 'mydatabase'),
    'charset': os.getenv('DB_CHARSET', 'utf8mb4')
}

def calculate_and_update_total_score():
    """
    从xinfang_copy1表读取数据，根据指定公式计算total_score并更新到数据库
    
    公式：type_score*0.4941 + length_score*0.4941 + 
          sensitivity_score*0.36989 + sentiment_score*0.24075 + 
          aggregation_score*0.29054
    """
    try:
        # 建立数据库连接
        connection = mysql.connector.connect(**DB_CONFIG)
        cursor = connection.cursor(dictionary=True)
        
        # 检查并添加total_score字段
        check_column_query = """
        SELECT COUNT(*) as column_exists 
        FROM information_schema.columns 
        WHERE table_name = 'xinfang_copy1' 
        AND column_name = 'total_score'
        """
        cursor.execute(check_column_query)
        column_exists = cursor.fetchone()['column_exists']
        
        # 如果字段不存在，则添加
        if column_exists == 0:
            add_column_query = """
            ALTER TABLE xinfang_copy1 
            ADD COLUMN total_score DECIMAL(10, 4)
            """
            cursor.execute(add_column_query)
        
        # 查询所有记录
        query = """
        SELECT id, type_score, length_score, sensitivity_score, 
               sentiment_score, aggregation_score 
        FROM xinfang_copy1
        """
        cursor.execute(query)
        records = cursor.fetchall()
        
        # 计算并更新total_score
        update_query = """
        UPDATE xinfang_copy1 
        SET total_score = %s 
        WHERE id = %s
        """
        
        for record in records:
            total_score = (
                float(record['type_score']) * 0.4941 + 
                float(record['length_score']) * 0.4941 + 
                float(record['sensitivity_score']) * 0.36989 + 
                float(record['sentiment_score']) * 0.24075 + 
                float(record['aggregation_score']) * 0.29054
            )
            
            # 执行更新
            cursor.execute(update_query, (total_score, record['id']))
        
        # 提交更改
        connection.commit()
        print(f"成功更新 {len(records)} 条记录的total_score")
    
    except mysql.connector.Error as err:
        print(f"数据库操作错误: {err}")
    
    finally:
        # 关闭游标和连接
        if connection.is_connected():
            cursor.close()
            connection.close()

# 如果直接运行此脚本，则执行计算
if __name__ == '__main__':
    calculate_and_update_total_score()