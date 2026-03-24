"""
西青政法平台数据可视化后端API服务

此模块提供了西青政法平台数据可视化所需的所有后端API接口。
主要功能包括：
1. 精神障碍患者相关数据统计和查询
2. 三失一偏人员数据统计和查询
3. 信访数据统计
4. 安帮台账数据统计

技术栈：
- Flask: Web框架
- PyMySQL: MySQL数据库连接
- CORS: 跨域资源共享支持
"""

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
import pymysql
import os
from dotenv import load_dotenv
from decimal import Decimal
import json

# 加载环境变量
load_dotenv()

class DecimalEncoder(json.JSONEncoder):
    """
    自定义JSON编码器，用于处理Decimal类型数据
    
    由于MySQL中的一些数值类型会被PyMySQL转换为Decimal，
    而Flask的jsonify不能直接序列化Decimal类型，
    因此需要这个自定义编码器将Decimal转换为float
    """
    def default(self, obj):
        if isinstance(obj, Decimal):
            return float(obj)
        return super(DecimalEncoder, self).default(obj)

# 初始化Flask应用
app = Flask(__name__, static_folder='.')
CORS(app)  # 启用跨域支持，允许前端页面访问API
app.json_encoder = DecimalEncoder  # 设置自定义JSON编码器

# 静态文件路由配置
@app.route('/')
def index():
    """提供网站首页"""
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    """
    处理所有静态文件请求
    
    Args:
        path: 请求的文件路径
    """
    return send_from_directory('.', path)

# 数据库配置信息
DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'user': os.getenv('DB_USER', 'root'),
    'password': os.getenv('DB_PASSWORD', ''),
    'database': os.getenv('DB_NAME', 'mydatabase'),
    'charset': os.getenv('DB_CHARSET', 'utf8mb4')
}

def get_db_connection():
    """
    创建数据库连接
    
    Returns:
        pymysql.Connection: 数据库连接对象
    """
    return pymysql.connect(**DB_CONFIG)

@app.route('/api/mental/diagnosis/stats', methods=['GET'])
def get_mental_diagnosis_stats():
    """
    获取精神障碍患者诊断统计数据
    
    Returns:
        JSON: {
            'success': bool,
            'data': {
                'categories': [str],  # 诊断类别列表
                'counts': [int]       # 对应的患者数量
            }
        }
    """
    try:
        conn = get_db_connection()
        with conn.cursor(pymysql.cursors.DictCursor) as cursor:
            # 查询各类诊断的患者数量，排除空值
            cursor.execute("""
                SELECT `诊断` as diagnosis, COUNT(*) as count 
                FROM `30精神障碍患者` 
                WHERE `诊断` IS NOT NULL 
                  AND TRIM(`诊断`) != ''
                GROUP BY `诊断` 
                ORDER BY count DESC
            """)
            diagnosis_stats = cursor.fetchall()
            
            # 处理数据格式，分离类别和数量
            result = {
                'categories': [],  # 诊断类别
                'counts': []      # 对应的数量
            }
            
            for item in diagnosis_stats:
                if item['diagnosis'] and str(item['diagnosis']).strip():
                    result['categories'].append(str(item['diagnosis']))
                    result['counts'].append(item['count'])
            
            print("API返回数据:", result)  # 调试输出
            return jsonify({'success': True, 'data': result})
    except Exception as e:
        import traceback
        print('Error:', str(e))
        print('Traceback:', traceback.format_exc())
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/sanshi/people', methods=['GET'])
def get_sanshi_people():
    """
    获取三失一偏人员基本信息列表
    
    Returns:
        JSON: {
            'success': bool,
            'data': [{
                '姓名': str,
                '性别': str,
                '年龄': int,
                '联系电话': str
            }]
        }
    """
    try:
        conn = get_db_connection()
        with conn.cursor(pymysql.cursors.DictCursor) as cursor:
            # 查询三失一偏人员基本信息，限制12条
            cursor.execute("""
                SELECT 姓名, 性别, 年龄, 联系电话
                FROM `30三失一偏人员`
                WHERE 姓名 IS NOT NULL 
                LIMIT 12                           
            """)
            people_data = cursor.fetchall()
            
            return jsonify({'success': True, 'data': people_data})
    except Exception as e:
        import traceback
        print('Error:', str(e))
        print('Traceback:', traceback.format_exc())
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/mental/missing', methods=['GET'])
def get_mental_missing_patients():
    """
    获取精神障碍患者失访人员信息
    
    Returns:
        JSON: {
            'success': bool,
            'data': [{
                '姓名': str,
                '监护人姓名': str,
                '与患者关系': str,
                '监护人电话': str
            }]
        }
    """
    try:
        conn = get_db_connection()
        with conn.cursor(pymysql.cursors.DictCursor) as cursor:
            # 查询失访人员信息，处理多电话号码情况（只取第一个）
            cursor.execute("""
                SELECT 
                    姓名,
                    监护人姓名,
                    与患者关系,
                    SUBSTRING_INDEX(监护人电话, '/', 1) as 监护人电话
                FROM `20精神障碍患者失访人员`
                WHERE 姓名 IS NOT NULL 
                LIMIT 12
            """)
            patients_data = cursor.fetchall()
            
            return jsonify({'success': True, 'data': patients_data})
    except Exception as e:
        import traceback
        print('Error:', str(e))
        print('Traceback:', traceback.format_exc())
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/conflict/latest', methods=['GET'])
def get_latest_conflicts():
    """
    获取最新的非警矛盾信息数据
    
    Returns:
        JSON: {
            'success': bool,
            'data': [{
                '报警时间': str,  # 格式：HH:mm:ss
                '报警电话': str,
                '报警类别': str
            }]
        }
    """
    try:
        conn = get_db_connection()
        with conn.cursor(pymysql.cursors.DictCursor) as cursor:
            # 获取最新的5条非警矛盾信息，只返回时分秒
            cursor.execute("""
                SELECT 
                    DATE_FORMAT(报警时间, '%H:%i:%s') as 报警时间,
                    报警电话,
                    报警类别
                FROM `20非警矛盾信息`
                WHERE 报警时间 IS NOT NULL 
                ORDER BY 报警时间 DESC
                LIMIT 5
            """)
            conflicts_data = cursor.fetchall()
            
            return jsonify({'success': True, 'data': conflicts_data})
    except Exception as e:
        import traceback
        print('Error:', str(e))
        print('Traceback:', traceback.format_exc())
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/mental/relationship/stats', methods=['GET'])
def get_mental_relationship_stats():
    """
    获取精神障碍患者与监护人关系统计数据
    
    Returns:
        JSON: {
            'success': bool,
            'data': [{
                'relationship': str,  # 关系类型
                'count': int         # 数量
            }]
        }
    """
    try:
        conn = get_db_connection()
        with conn.cursor(pymysql.cursors.DictCursor) as cursor:
            # 统计不同关系类型的数量，未填写关系的记为"未知"
            cursor.execute("""
                SELECT 
                    COALESCE(与患者关系, '未知') as relationship,
                    COUNT(*) as count
                FROM `30精神障碍患者`
                GROUP BY 与患者关系
                ORDER BY count DESC
            """)
            relationship_stats = cursor.fetchall()
            
            return jsonify({'success': True, 'data': relationship_stats})
    except Exception as e:
        import traceback
        print('Error:', str(e))
        print('Traceback:', traceback.format_exc())
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/people/category/stats', methods=['GET'])
def get_people_category_stats():
    """
    获取各类人员统计数据
    
    统计以下几类人员的数量：
    1. 精神障碍患者
    2. 标红人员
    3. 失访人员
    4. 非在管人员
    5. 三失一偏人员
    
    Returns:
        JSON: {
            'success': bool,
            'data': [{
                'name': str,   # 类别名称
                'value': int   # 人数
            }]
        }
    """
    try:
        conn = get_db_connection()
        with conn.cursor(pymysql.cursors.DictCursor) as cursor:
            stats = []
            
            # 查询各类人员数量并添加到结果列表
            
            # 1. 精神障碍患者
            cursor.execute("SELECT COUNT(*) as count FROM `30精神障碍患者`")
            mental_count = cursor.fetchone()['count']
            stats.append({
                'name': '精神障碍\n患者',
                'value': mental_count
            })
            
            # 2. 标红人员
            cursor.execute("SELECT COUNT(*) as count FROM `30精神障碍患者标红人员`")
            red_count = cursor.fetchone()['count']
            stats.append({
                'name': '标红\n人员',
                'value': red_count
            })
            
            # 3. 失访人员
            cursor.execute("SELECT COUNT(*) as count FROM `20精神障碍患者失访人员`")
            missing_count = cursor.fetchone()['count']
            stats.append({
                'name': '失访\n人员',
                'value': missing_count
            })
            
            # 4. 非在管人员
            cursor.execute("SELECT COUNT(*) as count FROM `30精神障碍患者非在管人员`")
            unmanaged_count = cursor.fetchone()['count']
            stats.append({
                'name': '非在管\n人员',
                'value': unmanaged_count
            })
            
            # 5. 三失一偏人员
            cursor.execute("SELECT COUNT(*) as count FROM `30三失一偏人员`")
            sanshi_count = cursor.fetchone()['count']
            stats.append({
                'name': '三失一偏\n人员',
                'value': sanshi_count
            })
            
            return jsonify({'success': True, 'data': stats})
    except Exception as e:
        import traceback
        print('Error:', str(e))
        print('Traceback:', traceback.format_exc())
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/sanshi/total', methods=['GET'])
def get_sanshi_total():
    """
    获取三失一偏人员总数
    
    Returns:
        JSON: {
            'success': bool,
            'data': {
                'total': int  # 总人数
            }
        }
    """
    try:
        conn = get_db_connection()
        with conn.cursor(pymysql.cursors.DictCursor) as cursor:
            cursor.execute("SELECT COUNT(*) as total FROM `30三失一偏人员`")
            result = cursor.fetchone()
            return jsonify({'success': True, 'data': {'total': result['total']}})
    except Exception as e:
        import traceback
        print('Error:', str(e))
        print('Traceback:', traceback.format_exc())
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/sanshi/gender-ratio', methods=['GET'])
def get_sanshi_gender_ratio():
    """
    获取三失一偏人员性别比例
    
    Returns:
        JSON: {
            'success': bool,
            'data': {
                'male_ratio': float,   # 男性比例（百分比）
                'female_ratio': float  # 女性比例（百分比）
            }
        }
    """
    try:
        conn = get_db_connection()
        with conn.cursor(pymysql.cursors.DictCursor) as cursor:
            # 获取总人数
            cursor.execute("SELECT COUNT(*) as total FROM `30三失一偏人员`")
            total = cursor.fetchone()['total']
            
            # 处理总人数为0的情况
            if total == 0:
                return jsonify({'success': True, 'data': {'male_ratio': 0, 'female_ratio': 0}})
            
            # 获取男性人数
            cursor.execute("SELECT COUNT(*) as male_count FROM `30三失一偏人员` WHERE 性别 = '男'")
            male_count = cursor.fetchone()['male_count']
            
            # 获取女性人数
            cursor.execute("SELECT COUNT(*) as female_count FROM `30三失一偏人员` WHERE 性别 = '女'")
            female_count = cursor.fetchone()['female_count']
            
            # 计算性别比例（保留一位小数）
            male_ratio = round((male_count / total) * 100, 1)
            female_ratio = round((female_count / total) * 100, 1)
            
            return jsonify({
                'success': True, 
                'data': {
                    'male_ratio': male_ratio,
                    'female_ratio': female_ratio
                }
            })
    except Exception as e:
        import traceback
        print('Error:', str(e))
        print('Traceback:', traceback.format_exc())
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/sanshi/age-ratio', methods=['GET'])
def get_sanshi_age_ratio():
    """
    获取三失一偏人员年龄段比例
    
    年龄段划分：
    - 40岁以下
    - 40-60岁
    - 60岁以上
    
    Returns:
        JSON: {
            'success': bool,
            'data': {
                'under_40_ratio': float,      # 40岁以下比例
                'middle_40to60_ratio': float, # 40-60岁比例
                'above_60_ratio': float       # 60岁以上比例
            }
        }
    """
    try:
        conn = get_db_connection()
        with conn.cursor(pymysql.cursors.DictCursor) as cursor:
            # 获取有效年龄数据的总人数
            cursor.execute("SELECT COUNT(*) as total FROM `30三失一偏人员` WHERE 年龄 IS NOT NULL")
            total = cursor.fetchone()['total']
            
            # 处理总人数为0的情况
            if total == 0:
                return jsonify({
                    'success': True, 
                    'data': {
                        'under_40_ratio': 0,
                        'middle_40to60_ratio': 0,
                        'above_60_ratio': 0
                    }
                })
            
            # 统计各年龄段人数
            cursor.execute("SELECT COUNT(*) as count FROM `30三失一偏人员` WHERE 年龄 < 40")
            under_40_count = cursor.fetchone()['count']
            
            cursor.execute("SELECT COUNT(*) as count FROM `30三失一偏人员` WHERE 年龄 >= 40 AND 年龄 <= 60")
            middle_count = cursor.fetchone()['count']
            
            cursor.execute("SELECT COUNT(*) as count FROM `30三失一偏人员` WHERE 年龄 > 60")
            above_60_count = cursor.fetchone()['count']
            
            # 计算各年龄段比例（保留一位小数）
            under_40_ratio = round((under_40_count / total) * 100, 1)
            middle_ratio = round((middle_count / total) * 100, 1)
            above_60_ratio = round((above_60_count / total) * 100, 1)
            
            return jsonify({
                'success': True, 
                'data': {
                    'under_40_ratio': under_40_ratio,
                    'middle_40to60_ratio': middle_ratio,
                    'above_60_ratio': above_60_ratio
                }
            })
    except Exception as e:
        import traceback
        print('Error:', str(e))
        print('Traceback:', traceback.format_exc())
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/petition/stats/last7days', methods=['GET'])
def get_petition_stats_last7days():
    """
    获取最近7天的信访数据统计
    
    统计各种信访形式的数量：
    - 来信
    - 来访
    - 网上信访（包括网上投诉和网上建议）
    - 市长信箱
    
    Returns:
        JSON: {
            'success': bool,
            'data': {
                'dates': [str],           # 日期列表 YYYY-MM-DD
                'letter': [int],          # 来信数量
                'visit': [int],           # 来访数量
                'online': [int],          # 网信数量
                'mayor_mailbox': [int]    # 市长信箱数量
            }
        }
    """
    try:
        conn = get_db_connection()
        with conn.cursor(pymysql.cursors.DictCursor) as cursor:
            # 获取最新的信访日期
            cursor.execute("""
                SELECT DATE(MAX(信访日期)) as latest_date
                FROM `50信访台账`
                WHERE 信访日期 IS NOT NULL
            """)
            result = cursor.fetchone()
            
            # 处理无数据的情况
            if not result or not result['latest_date']:
                return jsonify({
                    'success': True,
                    'data': {
                        'dates': [],
                        'letter': [],
                        'visit': [],
                        'online': [],
                        'mayor_mailbox': []
                    }
                })
            
            latest_date = result['latest_date']
            
            # 获取最近7天各类信访形式的统计数据
            cursor.execute("""
                SELECT 
                    DATE(信访日期) as date,
                    SUM(CASE WHEN 信访形式 = '来信' THEN 1 ELSE 0 END) as letter_count,
                    SUM(CASE WHEN 信访形式 = '来访' THEN 1 ELSE 0 END) as visit_count,
                    SUM(CASE WHEN 信访形式 IN ('网上投诉', '网上建议') THEN 1 ELSE 0 END) as online_count,
                    SUM(CASE WHEN 信访形式 = '市长信箱' THEN 1 ELSE 0 END) as mayor_mailbox_count
                FROM `50信访台账`
                WHERE 信访日期 >= DATE_SUB(%s, INTERVAL 6 DAY)
                  AND 信访日期 <= %s
                GROUP BY DATE(信访日期)
                ORDER BY date ASC
            """, (latest_date, latest_date))
            stats = cursor.fetchall()
            
            # 准备返回数据结构
            result = {
                'dates': [],           # 日期列表
                'letter': [],          # 来信数量
                'visit': [],           # 来访数量
                'online': [],          # 网信数量（网上投诉+网上建议）
                'mayor_mailbox': []    # 市长信箱数量
            }
            
            # 生成最近7天的日期列表
            from datetime import datetime, timedelta
            date_list = [(latest_date - timedelta(days=x)) for x in range(6, -1, -1)]
            date_list_str = [d.strftime('%Y-%m-%d') for d in date_list]
            
            # 用字典存储查询结果，方便后续填充
            stats_dict = {stat['date'].strftime('%Y-%m-%d'): stat for stat in stats}
            
            # 填充数据，对于没有数据的日期填充0
            for date_str in date_list_str:
                result['dates'].append(date_str)
                if date_str in stats_dict:
                    stat = stats_dict[date_str]
                    result['letter'].append(int(stat['letter_count']))
                    result['visit'].append(int(stat['visit_count']))
                    result['online'].append(int(stat['online_count']))
                    result['mayor_mailbox'].append(int(stat['mayor_mailbox_count']))
                else:
                    result['letter'].append(0)
                    result['visit'].append(0)
                    result['online'].append(0)
                    result['mayor_mailbox'].append(0)
            
            return jsonify({'success': True, 'data': result})
    except Exception as e:
        import traceback
        print('Error:', str(e))
        print('Traceback:', traceback.format_exc())
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/petition/warning', methods=['GET'])
def get_petition_warning_info():
    """
    获取信访人员预警信息
    
    从xinfang_copy1表获取信访人员预警数据，按综合分分档
    
    档位划分：
    - 低档位：0.4969 ≤ 数值 ≤ 0.9504
    - 中档位：0.9504 < 数值 ≤ 1.1509
    - 高档位：1.1509 < 数值 ≤ 1.5302
    
    Returns:
        JSON: {
            'success': bool,
            'data': {
                'low_level': [{...}],    # 低档位前10条
                'middle_level': [{...}], # 中档位前10条
                'high_level': [{...}]    # 高档位前10条
            }
        }
    """
    try:
        conn = get_db_connection()
        with conn.cursor(pymysql.cursors.DictCursor) as cursor:
            # 查询低档位信访人员预警信息
            cursor.execute("""
                SELECT 
                    reporter as 姓名, 
                    reporter_phone as 电话, 
                    text as 信访内容, 
                    total_score as 综合分
                FROM `xinfang_copy1`
                WHERE reporter IS NOT NULL 
                  AND total_score BETWEEN 0.5119 AND 0.9504
                ORDER BY total_score ASC
                LIMIT 60
            """)
            low_level_data = cursor.fetchall()
            
            # 查询中档位信访人员预警信息
            cursor.execute("""
                SELECT 
                    reporter as 姓名, 
                    reporter_phone as 电话, 
                    text as 信访内容, 
                    total_score as 综合分
                FROM `xinfang_copy1`
                WHERE reporter IS NOT NULL 
                  AND total_score > 0.9504 AND total_score <= 1.1509
                ORDER BY total_score ASC
                LIMIT 60
            """)
            middle_level_data = cursor.fetchall()
            
            # 查询高档位信访人员预警信息
            cursor.execute("""
                SELECT 
                    reporter as 姓名, 
                    reporter_phone as 电话, 
                    text as 信访内容, 
                    total_score as 综合分
                FROM `xinfang_copy1`
                WHERE reporter IS NOT NULL 
                  AND total_score > 1.1509 AND total_score <= 1.5675
                ORDER BY total_score ASC
                LIMIT 60
            """)
            high_level_data = cursor.fetchall()
            
            return jsonify({
                'success': True, 
                'data': {
                    'low_level': low_level_data,
                    'middle_level': middle_level_data,
                    'high_level': high_level_data
                }
            })
    except Exception as e:
        import traceback
        print('Error:', str(e))
        print('Traceback:', traceback.format_exc())
        return jsonify({'success': False, 'error': str(e)})

if __name__ == '__main__':
    # 启动Flask应用
    # debug=True 启用调试模式，方便开发
    # port=5000 指定服务端口
    app.run(debug=True, port=5000) 