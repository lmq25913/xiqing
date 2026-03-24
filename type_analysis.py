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

def parse_scoring_rules():
    """
    解析as.txt中的打分规则
    
    Returns:
        dict: 包含各类型编码对应分数的字典
    """
    scoring_rules = {}
    
    # 定义四个大类的分数区间
    category_ranges = {
        '1': (0.3, 0.5),  # 热线
        '2': (0.5, 0.7),  # 咨询
        '3': (0.7, 0.9),  # 建议
        '4': (0.1, 0.3)   # 投诉
    }
    
    # 手动解析文件内容
    categories = {
        '1': ['安置补偿', '房屋拆迁', '城管执法', '患者权益', '校园安全', '立案侦查', 
               '城镇危房改造', '卫生服务管理', '规范性法律文件执行', '民事诉讼', '行政诉讼',
               '拖欠农民工工资', '噪音污染', '医疗事故争议', '施工安全', '案件侦破', 
               '水事纠纷', '宅基地纠纷', '打击报复', '临时救助', '参战退役人员身份待遇', 
               '警务执法', '大气污染', '征收征用', '工资发放', '协议解除劳动关系', 
               '福利待遇', '劳动仲裁', '法律援助', '行政不作为', '司法鉴定', '其他'],
        '2': [
            '村务公开', '集体财务公开',
            '城乡居民养老保险', '职工养老保险', '退休人员待遇', 
            '审批手续', '登记注册', '社会组织登记', 
            '价格与收费监管', '产权交易', '集体资产管理', 
            '税收征管', '其他补贴',
            '职业培训', '招生录取', '教育救助', '教育资源配置',
            '耕地保护', '新农村建设', '林权改革及林业经营者权益维护', 
            '征收手续', '农村“八大员”问题',
            '保障性住房', '国土空间规划', '小城镇建设',
            '人口政策', '人才工作', 
            '殡葬管理', '儿童收养',
            '民商事仲裁'
        ],
        '3': ['市场交易', '设施维护', '中小企业管理', '承诺兑现', '中介机构管理', 
               '体育市场', '互联网运营管理', '网络商品交易及服务', 
               '城市公共设施', '居民服务设施', '园林绿化环卫', '规划建设', 
               '农村社会事业', '服务管理', '政务服务'],
        '4': ['物业服务', '教学管理', '商务管理', '消费投诉', '广告监管', 
               '劳动合同纠纷', '快递行业管理', '房屋租赁管理', '运营商监管', 
               '广播影视管理', '校外培训', '内容不清', '收费标准', '企业资质和执业资格', 
               '规费征稽', '人力市场管理', '不动产登记事务',
               '包庇违法违纪人员', '以权谋私', '违法建设', '房地产开发管理', 
               '制售假冒伪劣商品', '玩忽职守', '乱收费', '药品和医疗器械管理', 
               '不正当竞争', '贪污', '行贿受贿索贿', '违法直销和传销', 
               '互联网信息监管', '医疗机构管理', '食品经营', '集资融资', 
               '工程质量', '勘察设计和施工监管', '资产流失', '基金管理', 
               '集体经济组织成员资格认定', '新业态劳动用工纠纷', '审计管理体制', 
               '回迁房', '劳务派遣纠纷', '土地承包', '参战退役人员身份待遇', 
               '立案侦查', '打击报复', '工作人员职务犯罪监督', '拖欠工程款']
    }
    
    # 手动设置每个类别的具体分数
    for category, type_codes in categories.items():
        for type_code in type_codes:
            # 使用类别的基准分区间
            min_score, max_score = category_ranges[category]
            
            # 简单地取中间值作为默认分数
            scoring_rules[type_code] = round((min_score + max_score) / 2, 2)
    
    return scoring_rules

def score_type_codes():
    """
    根据打分规则为数据库中的type_code打分，并更新到数据库
    
    Returns:
        dict: 包含打分结果的字典
    """
    try:
        # 解析打分规则
        scoring_rules = parse_scoring_rules()
        
        # 建立数据库连接
        connection = mysql.connector.connect(**DB_CONFIG)
        
        # 创建游标
        cursor = connection.cursor()
        
        # 先检查type_score字段是否存在，不存在则创建
        cursor.execute("""
        SELECT COUNT(*) 
        FROM information_schema.COLUMNS 
        WHERE TABLE_SCHEMA = %s 
        AND TABLE_NAME = 'xinfang_copy1' 
        AND COLUMN_NAME = 'type_score'
        """, (DB_CONFIG['database'],))
        
        # 获取查询结果
        column_exists = cursor.fetchone()[0]
        
        # 如果字段不存在，则添加
        if column_exists == 0:
            cursor.execute("""
            ALTER TABLE xinfang_copy1 
            ADD COLUMN type_score DECIMAL(5,2)
            """)
        
        # 执行查询获取所有type_code
        query = "SELECT id, type_code FROM xinfang_copy1"
        cursor.execute(query)
        
        # 获取所有结果
        type_codes_data = cursor.fetchall()
        
        # 初始化结果字典
        scoring_results = {
            '总记录数': len(type_codes_data),
            '已打分记录数': 0,
            '未匹配记录数': 0,
            '分数统计': {},
            '详细打分': {},
            '未匹配type_code': []
        }
        
        # 准备更新语句
        update_query = "UPDATE xinfang_copy1 SET type_score = %s WHERE id = %s"
        
        # 为每个type_code打分并更新
        for record_id, type_code in type_codes_data:
            if type_code in scoring_rules:
                score = scoring_rules[type_code]
                scoring_results['详细打分'][type_code] = score
                
                # 统计分数分布
                if score not in scoring_results['分数统计']:
                    scoring_results['分数统计'][score] = 0
                scoring_results['分数统计'][score] += 1
                
                # 更新数据库记录
                cursor.execute(update_query, (score, record_id))
                
                scoring_results['已打分记录数'] += 1
            else:
                scoring_results['未匹配记录数'] += 1
                scoring_results['未匹配type_code'].append(type_code)
        
        # 提交更改
        connection.commit()
        
        return scoring_results
    
    except mysql.connector.Error as error:
        print(f"数据库查询错误: {error}")
        # 如果出错，回滚事务
        if 'connection' in locals():
            connection.rollback()
        return {}
    
    finally:
        # 关闭游标和连接
        if 'cursor' in locals():
            cursor.close()
        if 'connection' in locals() and connection.is_connected():
            connection.close()

# 示例使用
if __name__ == "__main__":
    # 添加打分分析
    type_code_scoring = score_type_codes()
    
    # 美化输出
    print("Type Code 打分分析结果:")
    print(f"总记录数: {type_code_scoring['总记录数']}")
    print(f"已打分记录数: {type_code_scoring['已打分记录数']}")
    print(f"未匹配记录数: {type_code_scoring['未匹配记录数']}")
    
    print("\n分数分布:")
    for score, count in sorted(type_code_scoring['分数统计'].items()):
        percentage = round(count / type_code_scoring['总记录数'] * 100, 2)
        print(f"分数 {score}: {count} 次 (占 {percentage}%)")
    
    # 输出未匹配的type_code
    print("\n未匹配的type_code:")
    unique_unmatched = set(type_code_scoring['未匹配type_code'])
    for type_code in sorted(unique_unmatched):
        print(type_code)
