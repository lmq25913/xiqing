import os
import pymysql
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np

# 数据库配置
DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'user': os.getenv('DB_USER', 'root'),
    'password': os.getenv('DB_PASSWORD', ''),
    'database': os.getenv('DB_NAME', 'mydatabase'),
    'charset': os.getenv('DB_CHARSET', 'utf8mb4')
}

def read_xinfang_text_data():
    """
    读取 xinfang_copy1 表中的 text 字段数据
    
    Returns:
        list: 包含 text 字段数据的列表
    """
    try:
        # 建立数据库连接
        connection = pymysql.connect(**DB_CONFIG)
        
        try:
            # 创建游标
            with connection.cursor() as cursor:
                # 执行查询
                sql = "SELECT text FROM xinfang_copy1"
                cursor.execute(sql)
                
                # 获取所有结果
                results = cursor.fetchall()
                
                # 提取 text 字段数据
                text_data = [row[0] for row in results]
                
                return text_data
        
        finally:
            # 关闭数据库连接
            connection.close()
    
    except pymysql.Error as e:
        print(f"数据库错误: {e}")
        return []

def classify_public_demands(similarity_threshold=0.7):
    """
    使用余弦相似度算法对公众诉求进行分类

    Args:
        similarity_threshold (float, optional): 判断相似文本的阈值. 默认为 0.7.

    Returns:
        dict: 分类结果，包含低、中、高三类诉求及其权重分数
    """
    # 读取文本数据
    texts = read_xinfang_text_data()
    
    if not texts:
        print("未读取到文本数据")
        return {}
    
    # 使用TF-IDF向量化文本
    vectorizer = TfidfVectorizer()
    tfidf_matrix = vectorizer.fit_transform(texts)
    
    # 计算相似度矩阵
    similarity_matrix = cosine_similarity(tfidf_matrix)
    
    # 存储相似文本组
    similar_text_groups = []
    processed_indices = set()
    
    # 聚类相似文本
    for i in range(len(texts)):
        if i in processed_indices:
            continue
        
        # 找出与当前文本相似的文本
        similar_group = [i]
        processed_indices.add(i)
        
        for j in range(i + 1, len(texts)):
            if j in processed_indices:
                continue
            
            # 检查相似度
            if similarity_matrix[i, j] >= similarity_threshold:
                similar_group.append(j)
                processed_indices.add(j)
        
        similar_text_groups.append(similar_group)
    
    # 分类结果（包含权重分数）
    classification_result = {
        '低': {'texts': [], 'score': 0.9},  # 仅被提到1次
        '中': {'texts': [], 'score': 0.6},  # 被提到2-3次
        '高': {'texts': [], 'score': 0.3}   # 被提到4次及以上
    }
    
    # 根据组的大小进行分类
    for group in similar_text_groups:
        group_size = len(group)
        representative_text = texts[group[0]]
        
        if group_size == 1:
            classification_result['低']['texts'].append(representative_text)
        elif 2 <= group_size <= 3:
            classification_result['中']['texts'].append(representative_text)
        else:  # 4次及以上
            classification_result['高']['texts'].append(representative_text)
    
    return classification_result

def update_aggregation_score():
    """
    更新 xinfang_copy1 表中的 aggregation_score 字段
    根据文本相似度和出现频率计算聚合分数
    """
    try:
        # 执行分类
        classification_result = classify_public_demands()
        
        # 建立数据库连接
        connection = pymysql.connect(**DB_CONFIG)
        
        try:
            with connection.cursor() as cursor:
                # 检查字段是否存在，不存在则添加
                check_column_sql = """
                SELECT COUNT(*) 
                FROM information_schema.columns 
                WHERE table_name = 'xinfang_copy1' 
                AND column_name = 'aggregation_score'
                """
                cursor.execute(check_column_sql)
                column_exists = cursor.fetchone()[0] > 0
                
                # 如果字段不存在，则添加
                if not column_exists:
                    alter_table_sql = """
                    ALTER TABLE xinfang_copy1 
                    ADD COLUMN aggregation_score FLOAT DEFAULT NULL
                    """
                    cursor.execute(alter_table_sql)
                
                # 重置所有记录的 aggregation_score
                reset_sql = "UPDATE xinfang_copy1 SET aggregation_score = NULL"
                cursor.execute(reset_sql)
                
                # 获取所有文本
                get_all_texts_sql = "SELECT text FROM xinfang_copy1"
                cursor.execute(get_all_texts_sql)
                all_texts = [row[0] for row in cursor.fetchall()]
                
                # 记录未分类的文本
                unclassified_texts = set(all_texts)
                
                # 更新分数
                for category, data in classification_result.items():
                    score = data['score']
                    texts = data['texts']
                    
                    # 为每个分类中的文本更新分数
                    for text in texts:
                        update_sql = """
                        UPDATE xinfang_copy1 
                        SET aggregation_score = %s 
                        WHERE text = %s
                        """
                        cursor.execute(update_sql, (score, text))
                        
                        # 从未分类文本中移除
                        if text in unclassified_texts:
                            unclassified_texts.remove(text)
                
                # 处理未分类的文本（默认为低频）
                if unclassified_texts:
                    print(f"发现 {len(unclassified_texts)} 条未分类文本，将默认为低频")
                    for text in unclassified_texts:
                        update_sql = """
                        UPDATE xinfang_copy1 
                        SET aggregation_score = %s 
                        WHERE text = %s
                        """
                        cursor.execute(update_sql, (0.9, text))
                
                # 提交更改
                connection.commit()
                
                print("成功更新 aggregation_score 字段")
                
                # 验证更新结果
                verify_sql = """
                SELECT 
                    COUNT(*) as total_records,
                    COUNT(aggregation_score) as scored_records,
                    MIN(aggregation_score) as min_score,
                    MAX(aggregation_score) as max_score
                FROM xinfang_copy1
                """
                cursor.execute(verify_sql)
                result = cursor.fetchone()
                
                print(f"总记录数: {result[0]}")
                print(f"已打分记录数: {result[1]}")
                print(f"最低分: {result[2]}")
                print(f"最高分: {result[3]}")
        
        finally:
            # 关闭数据库连接
            connection.close()
    
    except pymysql.Error as e:
        print(f"数据库错误: {e}")
    except Exception as e:
        print(f"处理错误: {e}")

# 如果直接运行此脚本，可以测试更新函数
if __name__ == "__main__":
    # 可以选择运行分类或更新分数
    # result = classify_public_demands()
    update_aggregation_score()