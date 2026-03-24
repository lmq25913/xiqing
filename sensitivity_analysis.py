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

def load_sensitive_keywords(file_path='Keyword Blacklist.txt'):
    """
    从敏感词黑名单文件中加载敏感词列表
    
    Args:
        file_path (str): 敏感词黑名单文件路径
    
    Returns:
        list: 敏感词列表
    """
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            # 过滤掉注释和空行
            keywords = [line.strip() for line in f if line.strip() and not line.startswith('#')]
        return keywords
    except FileNotFoundError:
        print(f"敏感词文件 {file_path} 未找到")
        return []
    except Exception as e:
        print(f"读取敏感词文件时发生错误: {e}")
        return []

def analyze_text_sensitivity(text, sensitive_keywords):
    """
    分析文本的敏感程度
    
    Args:
        text (str): 待分析的文本
        sensitive_keywords (list): 敏感词列表
    
    Returns:
        dict: 包含敏感程度、分数和匹配的敏感词
    """
    # 找出文本中出现的敏感词
    matched_keywords = [keyword for keyword in sensitive_keywords if keyword in text]
    
    # 根据匹配的敏感词数量判断敏感程度和分数
    keyword_count = len(matched_keywords)
    
    if keyword_count == 0:
        sensitivity_level = '无敏感'
        sensitivity_score = 0.9
    elif 1 <= keyword_count <= 3:
        sensitivity_level = '低敏感'
        sensitivity_score = 0.6
    elif 4 <= keyword_count <= 8:
        sensitivity_level = '中度敏感'
        sensitivity_score = 0.3
    else:  # 9个及以上
        sensitivity_level = '高度敏感'
        sensitivity_score = 0.1
    
    return {
        'sensitivity_level': sensitivity_level,
        'sensitivity_score': sensitivity_score,
        'keyword_count': keyword_count,
        'matched_keywords': matched_keywords
    }

def ensure_sensitivity_score_column():
    """
    确保xinfang_copy1表中存在sensitivity_score字段
    
    Returns:
        bool: 是否成功添加或确认字段存在
    """
    try:
        # 建立数据库连接
        connection = mysql.connector.connect(**DB_CONFIG)
        cursor = connection.cursor()
        
        # 尝试添加sensitivity_score字段
        try:
            alter_query = """
            ALTER TABLE xinfang_copy1 
            ADD COLUMN sensitivity_score FLOAT DEFAULT NULL 
            COMMENT '文本敏感性分数'
            """
            cursor.execute(alter_query)
            connection.commit()
            print("成功添加sensitivity_score字段")
        except mysql.connector.Error as alter_error:
            # 如果字段已存在（错误代码1060），忽略错误
            if alter_error.errno == 1060:
                print("sensitivity_score字段已存在")
            else:
                print(f"添加字段时发生错误: {alter_error}")
                return False
        
        return True
    
    except mysql.connector.Error as error:
        print(f"数据库连接错误: {error}")
        return False
    
    finally:
        # 关闭游标和连接
        if 'cursor' in locals():
            cursor.close()
        if 'connection' in locals() and connection.is_connected():
            connection.close()

def get_xinfang_text_data():
    """
    从xinfang_copy1表中读取text字段数据
    
    Returns:
        list: 包含(id, text)数据的列表
    """
    try:
        # 建立数据库连接
        connection = mysql.connector.connect(**DB_CONFIG)
        
        # 创建游标
        cursor = connection.cursor()
        
        # 执行查询
        query = "SELECT id, text FROM xinfang_copy1"
        cursor.execute(query)
        
        # 获取所有text数据
        text_data = [(row[0], row[1]) for row in cursor.fetchall()]
        
        return text_data
    
    except mysql.connector.Error as error:
        print(f"数据库连接或查询错误: {error}")
        return []
    
    finally:
        # 关闭游标和连接
        if 'cursor' in locals():
            cursor.close()
        if 'connection' in locals() and connection.is_connected():
            connection.close()

def update_sensitivity_score(id, sensitivity_score):
    """
    更新单条记录的敏感性分数
    
    Args:
        id (int): 记录的ID
        sensitivity_score (float): 敏感性分数
    
    Returns:
        bool: 是否成功更新
    """
    try:
        # 建立数据库连接
        connection = mysql.connector.connect(**DB_CONFIG)
        cursor = connection.cursor()
        
        # 更新敏感性分数
        update_query = """
        UPDATE xinfang_copy1 
        SET sensitivity_score = %s 
        WHERE id = %s
        """
        cursor.execute(update_query, (sensitivity_score, id))
        connection.commit()
        
        return True
    
    except mysql.connector.Error as error:
        print(f"更新敏感性分数时发生错误: {error}")
        return False
    
    finally:
        # 关闭游标和连接
        if 'cursor' in locals():
            cursor.close()
        if 'connection' in locals() and connection.is_connected():
            connection.close()

def main():
    """
    主函数：读取数据库文本并进行敏感性分析，并将分数存入数据库
    """
    # 确保sensitivity_score字段存在
    if not ensure_sensitivity_score_column():
        print("无法添加敏感性分数字段，程序终止")
        return
    
    # 加载敏感词列表
    sensitive_keywords = load_sensitive_keywords()
    
    # 获取数据库中的文本数据（包含ID）
    texts = get_xinfang_text_data()
    
    # 存储分析结果
    sensitivity_results = []
    
    # 分析每个文本的敏感程度并更新数据库
    for text_id, text in texts:
        # 分析敏感性
        result = analyze_text_sensitivity(text, sensitive_keywords)
        
        # 更新数据库中的敏感性分数
        update_success = update_sensitivity_score(text_id, result['sensitivity_score'])
        
        # 存储结果
        sensitivity_results.append({
            'id': text_id,
            'text': text,
            **result,
            'update_success': update_success
        })
    
    # 统计敏感程度分布
    sensitivity_distribution = {}
    sensitivity_score_summary = {
        '无敏感': [],
        '低敏感': [],
        '中度敏感': [],
        '高度敏感': []
    }
    
    for result in sensitivity_results:
        level = result['sensitivity_level']
        sensitivity_distribution[level] = sensitivity_distribution.get(level, 0) + 1
        sensitivity_score_summary[level].append(result['sensitivity_score'])
    
    # 打印分析结果
    print("敏感性分析结果:")
    
    # 打印敏感程度分数统计
    print("\n敏感程度分数统计:")
    for level, scores in sensitivity_score_summary.items():
        if scores:
            avg_score = sum(scores) / len(scores)
            print(f"{level}总数: {len(scores)},平均分数: {avg_score:.2f}")

# 示例使用
if __name__ == "__main__":
    main()
